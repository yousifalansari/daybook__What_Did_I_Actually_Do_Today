import 'dotenv/config'
import express, { type NextFunction, type Request, type Response } from 'express'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import { MongoClient, ObjectId } from 'mongodb'
import bcrypt from 'bcryptjs'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const port=Number(process.env.PORT??3000)
const mongoUri=process.env.MONGODB_URI
const sessionSecret=process.env.SESSION_SECRET
const isProduction=process.env.NODE_ENV==='production'
if(!mongoUri)throw new Error('MONGODB_URI is required. Copy .env.example to .env and set your MongoDB connection string.')
if(!sessionSecret||sessionSecret.length<32)throw new Error('SESSION_SECRET must be at least 32 characters long.')
const client=new MongoClient(mongoUri)
await client.connect()
const db=client.db(process.env.MONGODB_DATABASE||'daybook')
const users=db.collection<{name:string;email:string;passwordHash:string;createdAt:Date}>('users')
const activities=db.collection<{userId:ObjectId;title:string;category:string;day:string;startMinutes:number;endMinutes:number;note:string;createdAt:Date}>('activities')
await Promise.all([users.createIndex({email:1},{unique:true}),activities.createIndex({userId:1,day:1,startMinutes:1}),activities.createIndex({userId:1,day:1})])

const app=express()
app.disable('x-powered-by')
app.set('trust proxy',isProduction?1:false)
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'",'https://fonts.googleapis.com'],fontSrc:["'self'",'https://fonts.gstatic.com'],imgSrc:["'self'",'data:'],connectSrc:["'self'"],objectSrc:["'none'"],baseUri:["'self'"],frameAncestors:["'none'"]}}}))
app.use(express.json({limit:'16kb',type:'application/json'}))
app.use(session({name:'daybook.sid',secret:sessionSecret,resave:false,saveUninitialized:false,store:MongoStore.create({client,collectionName:'sessions',ttl:60*60*24*14}),cookie:{httpOnly:true,secure:isProduction,sameSite:'strict',maxAge:1000*60*60*24*14,path:'/'}}))

const categories=new Set(['work','coding','study','rest','fun','break'])
const emailSchema=z.string().trim().email().max(254).transform(s=>s.toLowerCase())
const authLimiter=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:'draft-8',legacyHeaders:false,message:{message:'Too many attempts. Please wait a while and try again.'}})
const requireSession=(req:Request,res:Response,next:NextFunction)=>{if(!req.session.userId||!ObjectId.isValid(req.session.userId)){res.status(401).json({message:'Please sign in to continue.'});return}next()}
const requireSameOrigin=(req:Request,res:Response,next:NextFunction)=>{const origin=req.get('origin');const expected=process.env.APP_ORIGIN;if(!origin||!expected||origin!==expected){res.status(403).json({message:'Request origin is not allowed.'});return}next()}
const userView=(id:ObjectId,name:string,email:string)=>({user:{id:id.toHexString(),name,email}})
const asyncRoute=(handler:(req:Request,res:Response)=>Promise<void>)=>(req:Request,res:Response,next:NextFunction)=>{void handler(req,res).catch(next)}

app.get('/api/health',(_req,res)=>res.json({ok:true}))
app.get('/api/auth/me',(req,res)=>{if(!req.session.userId){res.status(401).json({message:'No active session.'});return}res.json({user:{id:req.session.userId,name:req.session.userName??'',email:req.session.userEmail??''}})})
app.post('/api/auth/signup',requireSameOrigin,authLimiter,asyncRoute(async(req,res)=>{
  const schema=z.object({name:z.string().trim().min(1).max(80),email:emailSchema,password:z.string().min(12).max(128)})
  const parsed=schema.safeParse(req.body);if(!parsed.success){res.status(400).json({message:'Enter a name, a valid email, and a password of at least 12 characters.'});return}
  const {name,email,password}=parsed.data
  try{const doc={name,email,passwordHash:await bcrypt.hash(password,12),createdAt:new Date()};const result=await users.insertOne(doc);await new Promise<void>((resolve,reject)=>req.session.regenerate(error=>error?reject(error):resolve()));req.session.userId=result.insertedId.toHexString();req.session.userName=name;req.session.userEmail=email;res.status(201).json(userView(result.insertedId,name,email))}catch(e){if(typeof e==='object'&&e!==null&&'code'in e&&(e as {code?:number}).code===11000){res.status(409).json({message:'An account with this email already exists.'});return}throw e}
}))
app.post('/api/auth/signin',requireSameOrigin,authLimiter,asyncRoute(async(req,res)=>{
  const parsed=z.object({email:emailSchema,password:z.string().min(1).max(128)}).safeParse(req.body)
  if(!parsed.success){res.status(400).json({message:'Enter a valid email and password.'});return}
  const {email,password}=parsed.data;const user=await users.findOne({email})
  if(!user||!await bcrypt.compare(password,user.passwordHash)){res.status(401).json({message:'Email or password is incorrect.'});return}
  await new Promise<void>((resolve,reject)=>req.session.regenerate(error=>error?reject(error):resolve()))
  req.session.userId=user._id.toHexString();req.session.userName=user.name;req.session.userEmail=user.email
  res.json(userView(user._id,user.name,user.email))
}))
app.post('/api/auth/logout',requireSameOrigin,asyncRoute(async(req,res)=>{await new Promise<void>((resolve,reject)=>req.session.destroy(error=>error?reject(error):resolve()));res.clearCookie('daybook.sid',{httpOnly:true,secure:isProduction,sameSite:'strict',path:'/'});res.status(204).end()}))

const daySchema=z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const activitySchema=z.object({title:z.string().trim().min(1).max(120),category:z.string().refine(v=>categories.has(v)),day:daySchema,startMinutes:z.number().int().min(0).max(1439),endMinutes:z.number().int().min(1).max(1440),note:z.string().trim().max(500).default('')}).refine(v=>v.endMinutes>v.startMinutes,{message:'Finish time must be after the start time.'})
app.get('/api/activities',requireSession,asyncRoute(async(req,res)=>{
  const day=daySchema.safeParse(req.query.day);if(!day.success){res.status(400).json({message:'Choose a valid calendar day.'});return}
  const rows=await activities.find({userId:new ObjectId(req.session.userId),day:day.data}).sort({startMinutes:1}).toArray()
  res.json({activities:rows.map(({_id,title,category,startMinutes,endMinutes,note})=>({id:_id.toHexString(),title,category,startMinutes,endMinutes,note}))})
}))
app.post('/api/activities',requireSameOrigin,requireSession,asyncRoute(async(req,res)=>{
  const parsed=activitySchema.safeParse(req.body);if(!parsed.success){res.status(400).json({message:parsed.error.issues[0]?.message??'Activity details are not valid.'});return}
  const result=await activities.insertOne({...parsed.data,userId:new ObjectId(req.session.userId),createdAt:new Date()})
  res.status(201).json({activity:{id:result.insertedId.toHexString(),...parsed.data}})
}))
app.delete('/api/activities/:id',requireSameOrigin,requireSession,asyncRoute(async(req,res)=>{
  const activityId=req.params.id
  if(typeof activityId!=='string'||!ObjectId.isValid(activityId)){res.status(400).json({message:'Activity id is not valid.'});return}
  const result=await activities.deleteOne({_id:new ObjectId(activityId),userId:new ObjectId(req.session.userId)})
  if(result.deletedCount===0){res.status(404).json({message:'Activity not found.'});return}res.status(204).end()
}))

app.use('/api',( _req,res)=>res.status(404).json({message:'API route not found.'}))
app.use((error:unknown,_req:Request,res:Response,_next:NextFunction)=>{console.error('Request failed:',error);res.status(500).json({message:'The request could not be completed.'})})
if(isProduction){const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');app.use(express.static(root));app.use((_req,res)=>res.sendFile(path.join(root,'index.html')))}
const server=app.listen(port,()=>console.log(`Daybook server listening on port ${port}`))
const shutdown=()=>server.close(()=>void client.close())
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown)
