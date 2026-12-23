import {DatabaseSync,backup} from 'node:sqlite'
import {mkdirSync,statSync,statfsSync,readdirSync,renameSync,rmSync,existsSync,createReadStream,createWriteStream,chmodSync,chownSync,writeFileSync,readFileSync} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {createGzip,createGunzip} from 'node:zlib'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
process.umask(0o077)
const stamp=()=>new Date().toISOString().replace(/[-:.]/g,'')
const service=(action)=>execFileSync('systemctl',[action,'gandengyan','maxweng-studio'])
export function vault(base='/var/lib',control=service){
 const dir=join(base,'maxweng-backups')
 mkdirSync(dir,{recursive:true,mode:0o700})
 const files=[['rooms.sqlite','gandengyan','players'],['studio.db','maxweng-studio','versions']]
 const list=()=>readdirSync(dir).filter(k=>/^\d{8}T\d{9}Z$/.test(k)).sort().reverse()
 const check=(path,table)=>{
  const db=new DatabaseSync(path,{readOnly:true})
  try{
   if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('数据校验失败')
   db.prepare('select 1 from '+table+' limit 1').get()
  }finally{db.close()}
 }
 const hash=async file=>{
  const h=createHash('sha256')
  for await(const c of createReadStream(file))h.update(c)
  return h.digest('hex')
 }
 async function save(prune=true){
  const id=stamp(),work=join(dir,'.'+id),manifest={}
  const disk=statfsSync(dir),bytes=files.reduce((s,[f,d])=>s+statSync(join(base,d,f)).size,0)
  if(disk.bavail*disk.bsize<bytes*2+268435456)throw Error('磁盘空间不足，保留已有备份')
  mkdirSync(work)
  try{
   for(const [f,d,t] of files){
    const db=new DatabaseSync(join(base,d,f),{readOnly:true}),path=join(work,f)
    try{await backup(db,path)}finally{db.close()}
    check(path,t)
    await pipeline(createReadStream(path),createGzip(),createWriteStream(path+'.gz'))
    manifest[f]=await hash(path+'.gz');rmSync(path)
   }
   writeFileSync(join(work,'hash.json'),JSON.stringify(manifest))
   renameSync(work,join(dir,id))
  }catch(e){rmSync(work,{force:true,recursive:true});throw e}
  if(prune)for(const old of list().slice(7))rmSync(join(dir,old),{recursive:true})
  console.log('备份完成 UTC',id)
  return id
 }
 async function restore(id){
  if(!list().includes(id))throw Error('备份编号不存在')
  const from=join(dir,id),manifest=JSON.parse(readFileSync(join(from,'hash.json')))
  const swap=[]
  try{
   for(const [f,d,t] of files){
    const path=join(base,d,f),tmp=path+'.restore-'+stamp(),gz=join(from,f+'.gz')
    if(await hash(gz)!==manifest[f])throw Error('文件损坏，已取消恢复')
    const {uid,gid}=statSync(path)
    swap.push({path,tmp})
    await pipeline(createReadStream(gz),createGunzip(),createWriteStream(tmp,{flags:'wx'}))
    check(tmp,t)
    if(t==='players'){
     const db=new DatabaseSync(tmp)
     try{db.exec('DELETE FROM sessions; DELETE FROM rooms; PRAGMA wal_checkpoint(TRUNCATE)')}finally{db.close()}
    }
    chmodSync(tmp,0o600);chownSync(tmp,uid,gid)
   }
   const moved=[],installed=[]
   try{
    control('stop')
    await save(false)
    for(const {path,tmp} of swap){
     for(const suffix of ['','-wal','-shm','-journal']){
      const src=path+suffix,dest=tmp+'.old'+suffix
      if(existsSync(src)){renameSync(src,dest);moved.push([src,dest])}
     }
     renameSync(tmp,path);installed.push(path)
    }
    control('start')
   }catch(e){
    if(installed.length)control('stop')
    for(const path of installed)for(const suffix of ['','-wal','-shm','-journal'])rmSync(path+suffix,{force:true})
    for(const [src,dest] of moved.reverse())renameSync(dest,src)
    control('start');throw e
   }
   for(const [,dest] of moved)rmSync(dest,{force:true})
  }finally{for(const {tmp} of swap)rmSync(tmp,{force:true})}
 }
 return {list,save,restore}
}
if(import.meta.main){
 const v=vault(),[cmd,id,ok]=process.argv.slice(2)
 if(cmd==='save')await v.save()
 else if(cmd==='list')console.log(v.list().join('\n'))
 else if(cmd==='restore'&&ok==='--confirm')await v.restore(id)
 else throw Error('使用 list、save 或 restore 备份编号 --confirm。恢复会清空活动房间，并要求重新登录。')
}
