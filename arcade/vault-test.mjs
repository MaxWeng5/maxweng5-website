import {vault} from './vault.mjs'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,mkdirSync,appendFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/max-vault-'),calls=[]
try{
 for(const [folder,file,name] of [['gandengyan','rooms.sqlite','players'],['maxweng-studio','studio.db','versions']]){
  mkdirSync(dir+'/'+folder)
  const db=new DatabaseSync(dir+'/'+folder+'/'+file)
  db.exec('create table '+name+'(id);create table rooms(id);create table sessions(id);insert into sessions values(1);insert into '+name+' values(7)');db.close()
 }
 const v=vault(dir,x=>calls.push(x)),id=await v.save()
 let db=new DatabaseSync(dir+'/gandengyan/rooms.sqlite')
 db.exec('delete from players');db.close()
 await v.restore(id)
 db=new DatabaseSync(dir+'/gandengyan/rooms.sqlite')
 assert.equal(db.prepare('select id from players').get().id,7)
 assert.equal(db.prepare('select id from sessions').get(),undefined);db.close()
 appendFileSync(dir+'/maxweng-backups/'+id+'/studio.db.gz','bad')
 await assert.rejects(v.restore(id));assert.deepEqual(calls,['stop','start'])
 console.log('Backup, recovery and corruption checks PASS')
}finally{rmSync(dir,{recursive:true,force:true})}
