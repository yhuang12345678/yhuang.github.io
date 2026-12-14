'use strict'
const $=id=>document.getElementById(id),page=$('page'),frame=$('canvas'),panel=$('panel')
const repo='yhuang12345678/yhuang.github.io'
const pages={index:'个人主页',projects:'项目总览','converter-and-gui-design':'Converter & GUI','app-development':'App Development',iot:'IoT',publication:'论文',activities:'学术活动',awards:'奖项'}
for(const [file,title] of Object.entries(pages))page.add(new Option(title,file+'.html'))
if(location.hash==='#iot')page.value='iot.html'
let name='',base='',doc,chosen,preview=false,historyStack=[],ready=false,dirty=false
const say=s=>$('hint').textContent=s
function html(){
 const root=doc.documentElement.cloneNode(true)
 root.querySelectorAll('video').forEach(v=>{
  const file=uploads.get(v.getAttribute('src'))
  if(file)v.setAttribute('src',file.path)
 })
 root.querySelectorAll('[data-tool]').forEach(e=>e.remove())
 root.querySelectorAll('[contenteditable],[data-pick]').forEach(e=>{e.removeAttribute('contenteditable');e.removeAttribute('data-pick')})
 return '<!doctype html>\n'+root.outerHTML
}
function controls(enable){
 ready=enable
 document.querySelectorAll('header button,nav button').forEach(b=>b.disabled=!enable)
 $('job').hidden=name!=='index.html'
}
function show(source,y=0){
 controls(false);chosen=null
 frame.onload=()=>{
  doc=frame.contentDocument
  if(!doc.querySelector('main'))return say('页面加载失败，请刷新')
  controls(true)
  doc.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(a)e.preventDefault()
   if(preview)return
   const el=e.target.closest('img,[contenteditable],article,figure,.WIdY2d')
   if(el){pick(el);if(el.tagName==='IMG')upload(el);else if(el.matches('.WIdY2d,figure')&&el.querySelector('iframe,video'))chooseMovie(el)}
  })
  doc.addEventListener('drop',e=>e.preventDefault())
  doc.addEventListener('paste',e=>{e.preventDefault();if(pastePhoto(e))return;doc.execCommand('insertText',false,e.clipboardData.getData('text/plain'))})
  doc.addEventListener('beforeinput',()=>{if(!preview)checkpoint()})
  doc.addEventListener('input',()=>{if(!preview)changed()})
  mode();frame.contentWindow.scrollTo(0,y)
 }
 for(const [url,file] of uploads)source=source.replaceAll('src="'+file.path+'"','src="'+url+'"')
 frame.srcdoc=source
}
function pick(el){
 doc.querySelectorAll('[data-pick]').forEach(x=>x.removeAttribute('data-pick'))
 chosen=el;el?.setAttribute('data-pick','')
}
function mode(){
 pick(null)
 doc.querySelectorAll('[data-tool]').forEach(e=>e.remove())
 doc.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'))
 $('preview').textContent=preview?'继续编辑':'预览'
 $('tools').hidden=preview
 if(!preview){
  const st=doc.createElement('style');st.setAttribute('data-tool','')
  st.textContent='[contenteditable]:hover,main img:hover{outline:1px dashed #03819a} [data-pick], [contenteditable]:focus{outline:2px solid #03819a;outline-offset:3px} main img{cursor:pointer}main iframe,main video{pointer-events:none} .WIdY2d:after,figure:is(:has(iframe),:has(video)):after{content:"点击上传视频替换";position:absolute;inset:0;display:grid;place-items:center;background:#eaf4fbd9;color:#185168;z-index:5;cursor:pointer;cursor:pointer}figure:is(:has(iframe),:has(video)){position:relative}'
  doc.head.append(st)
  doc.querySelectorAll('main :is(h1,h2,h3,h4,p,li,article>span,article>strong,header strong,nav a,.list a,figcaption)').forEach(e=>{
   if(!e.querySelector('p,li'))e.contentEditable='true'
  })
 }
 say(preview?'预览中 · 链接已暂停，本地视频可直接播放':dirty?'尚未发布 · 仅当前标签页保留修改':'点击文字编辑，点图片替换。选中段落后可在下方插入内容。')
}
async function load(){
 const next=page.value
 if(dirty&&!confirm('切换页面将放弃未发布的修改，继续吗？')){page.value=name;return}
 controls(false);page.disabled=true
 try{
  const r=await fetch(next+'?edit='+Date.now(),{cache:'no-store'})
  if(!r.ok)throw Error()
  base=await r.text();for(const url of uploads.keys())URL.revokeObjectURL(url);uploads.clear();name=next;dirty=preview=false;historyStack=[]
  $('live').href=name+'?v='+Date.now()
  show(base)
 }catch{say('加载失败，请刷新后重试');page.value=name}
 finally{page.disabled=false}
}
page.onchange=load
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
function changed(){dirty=true;say('尚未发布 · 离开前请保存')}
function checkpoint(){historyStack.push([html(),frame.contentWindow.scrollY]);if(historyStack.length>12)historyStack.shift()}
$('undo').onclick=()=>{
 if(historyStack.length){show(...historyStack.pop());changed()}
 else say('没有可撤销的操作')
}
$('reset').onclick=load
$('preview').onclick=()=>{preview=!preview;mode()}
$('tools').onmousedown=e=>e.preventDefault()
for(const b of document.querySelectorAll('[data-c]'))b.onclick=()=>doc.execCommand(b.dataset.c)
$('link').onclick=()=>{
 const a=chosen?.closest('a')||doc.getSelection()?.anchorNode?.parentElement?.closest('a')
 if(!a&&!doc.getSelection().toString())return say('请先选中文字')
 const url=prompt('输入 https:// 或 mailto: 链接',a?.href||'https://')
 if(!url||!/^(https?:\/\/|mailto:)/i.test(url))return
 checkpoint();if(a)a.href=url;else doc.execCommand('createLink',false,url);changed()
}
function insert(el){
 checkpoint()
 const anchor=chosen?.closest('li,article,p,h1,h2,h3,figure')
 if(anchor?.matches('li')&&el.tagName==='P'){
  const item=doc.createElement('li');item.textContent=el.textContent;el=item;anchor.after(el)
 }else if(anchor) (anchor.closest('ul,ol')||anchor).after(el)
 else doc.querySelector('main').append(el)
 mode();pick(el);el.scrollIntoView({block:'center'});el.focus();changed()
}
$('add').onclick=()=>{const p=doc.createElement('p');p.textContent='New paragraph';insert(p)}
$('job').onclick=()=>{
 checkpoint();const a=doc.createElement('article')
 a.innerHTML='<span>Dates</span><h3>Company | Position</h3><ul><li>Responsibilities and achievements</li></ul>'
 doc.querySelector('#experience h2').after(a);mode();pick(a);a.scrollIntoView({block:'center'});changed()
}
$('remove').onclick=()=>{
 let el=chosen?.closest('figure,.WIdY2d,li,article,p,h1,h2,h3,img,nav a')
 if(!el)return say('先点击要删除的内容。点击经历标题可删除整段经历。')
 if(el.matches('h3')&&el.closest('article'))el=el.closest('article')
 if(!confirm('删除 '+(el.textContent.trim().slice(0,65)||'所选媒体')+'？'))return
 checkpoint();el.remove();pick(null);changed()
}
async function photoData(file){
 const current=doc
  if(!file.size)return say('文件为空，请先下载原图再选择。')
  say('正在载入图片…')
  let data
  try{
   data=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=reader.onabort=()=>reject(reader.error)
    reader.readAsDataURL(file)
   })
  }catch{return say('无法打开文件。若图片在 OneDrive，请先下载到本机，或直接粘贴截图。')}
  const picture=new Image()
  try{
   await new Promise((resolve,reject)=>{
    picture.onload=resolve;picture.onerror=reject;picture.src=data
   })
  }catch{return say('浏览器无法显示这张图片。可用 Win + Shift + S 截图后在这里按 Ctrl + V。')}
  if(current!==doc||preview||panel.open)return say('请在编辑模式重新选择图片。')
  try{
   const c=document.createElement('canvas')
   const scale=Math.min(1,1600/Math.max(picture.naturalWidth,picture.naturalHeight))
   c.width=Math.max(1,Math.round(picture.naturalWidth*scale));c.height=Math.max(1,Math.round(picture.naturalHeight*scale))
   c.getContext('2d').drawImage(picture,0,0,c.width,c.height)
   const encoded=c.toDataURL('image/webp',.92)
   if(encoded.startsWith('data:image/'))data=encoded
  }catch{
   if(!/^data:image\/(png|jpeg|webp);base64,/i.test(data))return say('图片转换失败，请复制图片后粘贴。')
  }
  if(data.length>4400000)return say('图片过大，请缩小尺寸再试。')
 return data
}
function stackPhotos(first,second){
 const stack=doc.createElement('div')
 stack.style.cssText='flex:1.7 1 380px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:16px'
 first.replaceWith(stack)
 for(const image of [first,second])image.style.cssText='display:block;width:100%;height:auto'
 stack.append(first,second)
}
$('second').onclick=()=>{
 const box=chosen?.closest('figure')||doc.querySelector('main > figure:last-child')
 if(!box?.querySelector('figcaption')||box.querySelectorAll('img').length!==1)return say('请先添加一张底部图文，或点击已有单图旁的配文。')
 upload(null,true,null,box)
}
function upload(old,pair=false,pasted=null,target=null){
 const f=$('file');f.value='';f.multiple=pair&&!target
 const current=doc
 f.onchange=async()=>{
  const files=pasted?[pasted]:Array.from(f.files)
  if(!files.length)return
  if(files.length>2)return say('每组最多选两张照片。')
  const sources=[]
  for(const file of files){
   const result=await photoData(file)
   if(!result)return
   sources.push(result)
  }
  if(current!==doc||preview||panel.open)return say('请在原页面编辑模式下重新添加。')
  if(sources.join('').length+html().length-(old?.getAttribute('src')?.length||0)>4450000)return say('页面图片总量过大，请缩小图片后再试。')
  const data=sources[0]

  try{
   const img=old||doc.createElement('img')
   if(old)checkpoint()
   img.src=data;img.style.height='auto'
   if(target){
    if(!target.isConnected||target.querySelectorAll('img').length!==1)return
    checkpoint()
    stackPhotos(target.querySelector('img'),img)
    pick(target.querySelector('figcaption'));target.scrollIntoView({block:'center'})
   }else if(pair){
    const heading=name==='iot.html'?'4G/RS485 I/O module wiring':'Photo'
    const note=name==='iot.html'?'The diagram shows the 12 V power connection and the six-pin cable linking the equipment to a 4G/RS485 module with eight digital inputs and eight digital outputs. A USB-to-RS485 adapter connects the module to a computer.':'Click to edit this caption.'
    const fig=figure(),cap=doc.createElement('figcaption'),label=doc.createElement('strong')
    fig.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:28px;width:90%;max-width:1100px;margin:36px auto 60px;padding-top:32px;border-top:1px solid #dce6ed'
    img.style.cssText='flex:1.7 1 380px;min-width:0;width:100%;height:auto';img.alt=heading||note
    cap.style.cssText='flex:1 1 270px;min-width:0;font:17px/1.65 Arial,sans-serif;color:#273c49;overflow-wrap:anywhere';label.style.cssText='display:block;font:bold 22px/1.35 Arial,sans-serif;color:#0c4466;margin-bottom:12px'
    label.textContent=heading
    if(heading)cap.append(label)
    cap.append(note);fig.append(img,cap)
    if(sources.length===2){
     const second=doc.createElement('img');second.src=sources[1];second.alt=''
     stackPhotos(img,second)
    }
    checkpoint()
    const main=doc.querySelector('main'),last=main.lastElementChild
    if(last?.matches('p')&&last.textContent.trim()==='New paragraph')last.remove()
    main.append(fig);mode();pick(cap);fig.scrollIntoView({block:'center'})
   }else if(!old){img.alt='';img.style.maxWidth='100%';const fig=figure();fig.append(img);insert(fig)}
   changed()
   if(pair)say('图文已添加到页尾。点击注释可修改，确认后请保存并发布。')
  }catch(err){say('图片已读取，但插入页面时出错（'+err.name+'）。请检查页尾。')}
 };if(pasted)f.onchange();else f.click()
}
function figure(){const f=doc.createElement('figure');f.style.cssText='max-width:920px;margin:24px auto;text-align:center';return f}
function pastePhoto(e){
 const file=e.clipboardData.files[0]
 if(!ready||preview||panel.open||!file?.type.startsWith('image/'))return false
 e.preventDefault();upload(null,true,file);return true
}
document.addEventListener('paste',pastePhoto)
$('pair').onclick=()=>upload(null,true)
$('photo').onclick=()=>upload(null)
const uploads=new Map()
function pending(){
 return [...uploads].filter(([src,item])=>!item.published&&[...doc.querySelectorAll('video')].some(v=>v.getAttribute('src')===src)).map(([,entry])=>entry)
}
function chooseMovie(box){
 const input=$('movie'),current=doc
 input.value=''
 input.onchange=()=>{
  const file=input.files[0]
  if(!file||doc!==current)return
  const ext=file.name.split('.').pop().toLowerCase()
  if(!['mp4','webm'].includes(ext)||!file.size||file.size>25*1024*1024)return alert('请选择不超过 25 MiB 的 MP4 或 WebM 视频。')
  const url=URL.createObjectURL(file)
  const player=doc.createElement('video')
  player.controls=true;player.playsInline=true;player.preload='metadata'
  player.style.cssText='display:block;width:100%;max-height:75vh;background:black;object-fit:contain'
  player.onloadedmetadata=()=>{
   player.onloadedmetadata=player.onerror=null
   if(!player.videoWidth||doc!==current||preview||!ready||panel.open||box&&!box.isConnected){
    URL.revokeObjectURL(url);return alert('无法插入视频，请在编辑模式下重新选择。')
   }
   uploads.set(url,{file,path:'assets/videos/'+crypto.randomUUID()+'.'+ext})
   if(box){
    checkpoint()
    const old=box.querySelector('video,iframe')
    if(box.classList.contains('WIdY2d'))player.style.cssText+=';position:absolute;inset:0;height:100%'
    old.replaceWith(player);pick(box);changed()
   }else{
    const f=figure();f.append(player);insert(f)
   }
   say('已选择 '+file.name+' · 点预览播放，保存并发布后才会公开')
  }
  player.onerror=()=>{URL.revokeObjectURL(url);alert('浏览器无法读取视频，请使用 H.264 MP4 或 WebM。')}
  player.src=url
 }
 input.click()
}
$('video').onclick=()=>chooseMovie(null)
async function publishMedia(entries,source,headers,msg){
 const api=async(route,body)=>{
  const r=await fetch('https://api.github.com/repos/'+repo+route,{
   method:!body?'GET':route==='/git/refs/heads/main'?'PATCH':'POST',
   headers:{...headers,'Content-Type':'application/json'},cache:'no-store',redirect:'error',
   body:body?JSON.stringify(body):undefined})
  if(!r.ok)throw Error(r.status)
  return r.json()
 }
 const head=await api('/commits/main')
 const current=await api('/contents/'+name+'?ref='+head.sha)
 if(current.sha!==await hash(base))throw Error('线上页面已改变，请核对后再发布')
 const tree=[{path:name,mode:'100644',type:'blob',content:source}]
 for(const [i,{file,path}] of entries.entries()){
  msg.textContent='正在上传视频 '+(i+1)+' / '+entries.length
  const blob=await api('/git/blobs',{encoding:'base64',content:base64(new Uint8Array(await file.arrayBuffer()))})
  tree.push({path,mode:'100644',type:'blob',sha:blob.sha})
 }
 const update=await api('/git/trees',{base_tree:head.commit.tree.sha,tree})
 const commit=await api('/git/commits',{message:'Publish video on '+name,tree:update.sha,parents:[head.sha]})
 await api('/git/refs/heads/main',{sha:commit.sha,force:false})
}
$('save').onclick=()=>{
 $('target').textContent=page.selectedOptions[0].textContent+' · '+name+' → main'
 $('web').href='https://github.com/'+repo+'/edit/main/'+name
 $('msg').textContent=''
 const count=pending().length
 $('manual').hidden=!!count
 $('pending').textContent=count?'待上传 '+count+' 个视频。确认后文件将保存在公开仓库及提交历史中，任何人都能访问。请仅上传有权公开的内容。':''
 panel.querySelector('details').open=!!count
 panel.showModal()
}
$('close').onclick=()=>panel.close()
panel.onclose=()=>{$('token').value=''}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(html());$('msg').textContent='已复制，请到 GitHub 全选并替换文件内容。'}
 catch{$('msg').textContent='请允许浏览器写入剪贴板后重试。'}
}
function base64(bytes){
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(binary)
}
async function hash(text){
 const encoder=new TextEncoder()
 const bytes=encoder.encode('blob '+encoder.encode(text).length+'\0'+text)
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
$('send').onclick=async()=>{
 const token=$('token').value.trim()
 $('token').value=''
 const msg=$('msg')
 if(!token)return msg.textContent='请填写令牌'
 const source=html(),bytes=new TextEncoder().encode(source)
 if(bytes.length>4500000)return msg.textContent='页面超过 4.5 MB，请缩小图片。'
 const path='https://api.github.com/repos/'+repo+'/contents/'+name
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}
 $('send').disabled=$('close').disabled=true
 panel.oncancel=e=>e.preventDefault()
 msg.textContent='正在检查仓库版本…'
 try{
  const entries=pending()
  if(entries.length)await publishMedia(entries,source,headers,msg)
  else{
  const get=await fetch(path+'?ref=main',{headers,redirect:'error',cache:'no-store'})
  if(!get.ok)throw Error(get.status)
  const sha=(await get.json()).sha
  if(sha!==await hash(base))return msg.textContent='仓库版本已变化。请先复制整页备份，等部署完成后再加载线上版。'
  msg.textContent='正在提交到 GitHub…'
  const put=await fetch(path,{method:'PUT',redirect:'error',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update '+name+' in visual editor',branch:'main',sha,content:base64(bytes)})})
  if(!put.ok)throw Error(put.status)
  }
  for(const [url,item] of uploads){
   if(source.includes(item.path)){
    item.published=true
   }
  }
  dirty=false;base=source
  $('live').href=name+'?v='+Date.now()
  say('已提交，等待 GitHub Pages 部署')
  msg.textContent='提交成功。GitHub Pages 部署后即可查看，请等待几分钟再刷新。'
 }catch(e){msg.textContent='提交未确认（'+e.message+'）。请检查 GitHub 文件和令牌权限，检查是否需要重新提交。'}
 finally{$('send').disabled=$('close').disabled=false;panel.oncancel=null}
}
load()
