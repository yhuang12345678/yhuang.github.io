'use strict'
const $=id=>document.getElementById(id),page=$('page'),frame=$('canvas'),panel=$('panel')
const repo='yhuang12345678/yhuang.github.io'
const pages={index:'个人主页',projects:'项目总览','converter-and-gui-design':'Converter & GUI','app-development':'App Development',iot:'IoT',publication:'论文',activities:'学术活动',awards:'奖项'}
for(const [file,title] of Object.entries(pages))page.add(new Option(title,file+'.html'))
let name='',base='',doc,chosen,preview=false,historyStack=[],ready=false,dirty=false
const say=s=>$('hint').textContent=s
function html(){
 const root=doc.documentElement.cloneNode(true)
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
   if(el){pick(el);if(el.tagName==='IMG')upload(el)}
  })
  doc.addEventListener('drop',e=>e.preventDefault())
  doc.addEventListener('paste',e=>{e.preventDefault();doc.execCommand('insertText',false,e.clipboardData.getData('text/plain'))})
  doc.addEventListener('beforeinput',()=>{if(!preview)checkpoint()})
  doc.addEventListener('input',()=>{if(!preview)changed()})
  mode();frame.contentWindow.scrollTo(0,y)
 }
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
  st.textContent='[contenteditable]:hover,main img:hover{outline:1px dashed #03819a} [data-pick], [contenteditable]:focus{outline:2px solid #03819a;outline-offset:3px} main img{cursor:pointer}main iframe{pointer-events:none} .WIdY2d:after,figure:has(iframe):after{content:"选中视频后，可用 YouTube 按钮替换";position:absolute;inset:0;display:grid;place-items:center;background:#eaf4fb;color:#185168;cursor:pointer}figure:has(iframe){position:relative}'
  doc.head.append(st)
  doc.querySelectorAll('main :is(h1,h2,h3,h4,p,li,article>span,article>strong,header strong,nav a,.list a,figcaption)').forEach(e=>{
   if(!e.querySelector('p,li'))e.contentEditable='true'
  })
 }
 say(preview?'预览中 · 链接已暂停，视频请在正式页播放':dirty?'尚未发布 · 仅当前标签页保留修改':'点击文字编辑，点图片替换。选中段落后可在下方插入内容。')
}
async function load(){
 const next=page.value
 if(dirty&&!confirm('切换页面将放弃未发布的修改，继续吗？')){page.value=name;return}
 controls(false);page.disabled=true
 try{
  const r=await fetch(next+'?edit='+Date.now(),{cache:'no-store'})
  if(!r.ok)throw Error()
  base=await r.text();name=next;dirty=preview=false;historyStack=[]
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
function upload(old){
 const f=$('file');f.value=''
 f.onchange=async()=>{
  if(!f.files[0])return
  const current=doc
  try{
   const bitmap=await createImageBitmap(f.files[0]), c=document.createElement('canvas')
   const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height))
   c.width=bitmap.width*scale;c.height=bitmap.height*scale
   c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
   if(current!==doc)return
   const img=old||doc.createElement('img')
   if(old)checkpoint()
   img.src=c.toDataURL('image/webp',.86);img.style.height='auto'
   if(!old){img.alt=prompt('图片说明')||'';img.style.maxWidth='100%';const fig=figure();fig.append(img);insert(fig)}
   changed()
  }catch{say('图片读取失败，请换用 JPG 或 PNG')}
 };f.click()
}
function figure(){const f=doc.createElement('figure');f.style.cssText='max-width:920px;margin:24px auto;text-align:center';return f}
$('photo').onclick=()=>upload(null)
$('video').onclick=()=>{
 const url=prompt('粘贴 YouTube 网址')
 if(!url)return
 const id=url.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/)?.[1]
 if(!id)return say('无法识别 YouTube 视频链接')
 const clip=chosen?.closest('.WIdY2d,figure')?.querySelector('iframe')
 if(clip&&confirm('替换选中的视频？取消则添加新视频。')){
  checkpoint();clip.src='https://www.youtube-nocookie.com/embed/'+id;changed();return
 }
 const fig=figure()
 fig.innerHTML='<iframe title="YouTube" style="width:100%;aspect-ratio:16/9;border:0" allowfullscreen src="https://www.youtube-nocookie.com/embed/'+id+'"></iframe><figcaption>Video</figcaption>'
 insert(fig)
}
$('save').onclick=()=>{
 $('target').textContent=page.selectedOptions[0].textContent+' · '+name+' → main'
 $('web').href='https://github.com/'+repo+'/edit/main/'+name
 $('msg').textContent=''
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
  const get=await fetch(path+'?ref=main',{headers,redirect:'error',cache:'no-store'})
  if(!get.ok)throw Error(get.status)
  const sha=(await get.json()).sha
  if(sha!==await hash(base))return msg.textContent='仓库版本已变化。请先复制整页备份，等部署完成后再加载线上版。'
  msg.textContent='正在提交到 GitHub…'
  const put=await fetch(path,{method:'PUT',redirect:'error',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update '+name+' in visual editor',branch:'main',sha,content:base64(bytes)})})
  if(!put.ok)throw Error(put.status)
  dirty=false;base=source
  $('live').href=name+'?v='+Date.now()
  say('已提交，等待 GitHub Pages 部署')
  msg.textContent='提交成功。GitHub Pages 部署后即可查看，请等待几分钟再刷新。'
 }catch(e){msg.textContent='提交未确认（'+e.message+'）。请检查 GitHub 文件和令牌权限，或使用复制方式。'}
 finally{$('send').disabled=$('close').disabled=false;panel.oncancel=null}
}
load()
