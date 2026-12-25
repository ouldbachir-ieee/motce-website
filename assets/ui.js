const menu=document.querySelector('.menu'),nav=document.querySelector('nav')
function toggle(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
const $=id=>document.getElementById(id)
if($('records')){
const t=(a,b)=>document.documentElement.lang==='fr'?a:b, records=JSON.parse($('records').textContent),data=new Map(records.map(p=>[p.id,p])),selected=new Set(),form=document.querySelector('form'),rows=[...$('rows').children],modal=$('modal')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('-',' ')
const text=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;$('inside').append(el);return el}
const action=(label,fn)=>{const el=text('button',label);el.className='button';el.onclick=fn}
const openPanel=title=>{$('inside').replaceChildren();text('h2',title);modal.showModal()}
$('close').onclick=()=>modal.close()
if(new URLSearchParams(location.search).has('standalone'))document.body.classList.add('standalone')
let page=0,only=false,visible=[]
function refresh(){
 const f=Object.fromEntries(new FormData(form))
 visible=[]
 const order=rows.slice()
 if(f.sort)order.sort((a,b)=>{const x=data.get(a.dataset.id).year,y=data.get(b.dataset.id).year;return !x?1:!y?-1:(f.sort==='asc'?1:-1)*(x-y)})
 for(const el of order){
 const d=el.dataset,p=data.get(d.id),has=kind=>p.resources.some(r=>r.kind===kind)
 const attrs={...d,venue:p.venue,project:p.projects.join('|')||t('Non renseigné','Unspecified'),access:p.resources.some(x=>x.access==='open')?t('Libre accès','Open access'):t('Non renseigné','Unspecified'),prisme:has('object')?t('Disponible','Available'):t('Indisponible','Unavailable')}
 const match=Object.entries(f).every(([k,v])=>!v||k==='sort'||(k==='q'?norm([p.title,p.doi,p.venue,...p.authors,...p.keywords,d.topic].join(' ')).includes(norm(v.trim())):k==='from'?p.year>=+v:k==='to'?p.year&&p.year<=+v:attrs[k].split('|').includes(v)))
 el.hidden=only?!selected.has(p.id):!match
 if(!el.hidden)visible.push(p)
 el.querySelector('input').checked=selected.has(p.id)
 if(el!==$('rows').children[order.indexOf(el)])$('rows').append(el)
 }
 if(order.some((el,i)=>$('rows').children[i]!==el))$('rows').append(...order)
 const count=Math.ceil(visible.length/10)
 page=Math.max(0,Math.min(page,count-1))
 for(const el of order){const index=visible.indexOf(data.get(el.dataset.id));el.hidden=index<page*10||index>=page*10+10}
 $('pager').hidden=count<2;$('back').disabled=!page;$('next').disabled=page+1>=count
 $('page').textContent=(page+1)+' / '+count
 $('n').textContent=visible.length
 $('tray').hidden=!selected.size
 $('total').textContent=t('Sélection · ','Selected · ')+selected.size
 $('only').textContent=only?t('Retour aux résultats','Back to results'):t('Voir la sélection','View selection')
 $('all').disabled=only||!visible.length
 $('notice').textContent=only?t('Sélection temporaire · Filtres suspendus','Temporary selection · Filters paused'):!visible.length?t('Aucun résultat. Modifiez les filtres.','No results. Adjust the filters.'):''
 for(const [id,label] of [['explore',t('Explorer avec mon IA','Explore with my AI')],['export','BibTeX ↓']]){
 $(id).textContent=label+' ('+(selected.size||visible.length)+')';$(id).disabled=!selected.size&&!visible.length
 }
}
const target=()=>selected.size?[...selected].map(id=>data.get(id)):visible
function change(){if(!selected.size)only=false;refresh()}
for(const el of rows){
 const p=data.get(el.dataset.id)
 el.querySelector('input').onchange=e=>{if(e.target.checked)selected.add(p.id);else selected.delete(p.id);change()}
 el.querySelector('.cite').onclick=()=>{openPanel(t('Citation bibliographique','Bibliographic citation'));text('p',p.cite);text('pre',p.bib);action('BibTeX ↓',()=>download(p.id+'.bib',p.bib))}
}
function turn(step){page+=step;refresh();const bar=document.querySelector('.count');bar.focus();bar.scrollIntoView()}
$('back').onclick=()=>turn(-1);$('next').onclick=()=>turn(1)
form.oninput=()=>{only=false;page=0;refresh()};form.onreset=()=>setTimeout(()=>{only=false;page=0;refresh()});form.onsubmit=e=>e.preventDefault()
$('all').onclick=()=>{visible.forEach(p=>selected.add(p.id));change()}
$('only').onclick=()=>{only=!only;page=0;refresh()}
$('clear').onclick=()=>{selected.clear();change()}
function download(name,value){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('export').onclick=()=>download('motce.bib',target().map(p=>p.bib).join('\n\n'))
$('share').onclick=()=>{
 openPanel(t('Partager une sélection temporaire','Share a temporary selection'))
 const local=location.protocol==='file:',u=new URL('publications/index.html',document.baseURI)
 u.hash='ids='+[...selected].join(',')
 text('p',local?t('Lien relatif à cette maquette et à sa langue. Utilisez-le dans le dossier extrait. Aucun site n’est publié.','Relative to this design and language in the extracted folder. No site has been published.'):t('Seuls les identifiants publics sont inclus.','Only public identifiers are included.'))
 const field=text('textarea','');field.readOnly=true;field.setAttribute('aria-label','URL');field.value=local?'publications/index.html'+u.hash:u.href;field.onfocus=()=>field.select()
 const a=text('a',t('Ouvrir la sélection →','Open selection →'));a.href=u.href;a.target='_blank';a.rel='noopener'
}
function restore(){
 if(location.hash.startsWith('#ids=')){
 selected.clear();for(const id of location.hash.slice(5).split(','))if(data.has(id))selected.add(id)
 only=selected.size>0
 }
 refresh()
}
window.onhashchange=restore;restore()
$('explore').onclick=()=>{
 const items=target()
 openPanel(t('Explorer avec mon assistant IA','Explore with my AI assistant'))
 text('small',items.length+' publications · '+t('Références uniquement','References only'))
 text('p',t('Aucun objet PRISME disponible. Les notices ne suffisent pas pour comparer les résultats. Aucun fichier ou message ne sera transmis à une IA.','No PRISME object available. References alone cannot support a comparison of results. No files or messages are sent to AI.'))
 const sel=text('select','');sel.setAttribute('aria-label',t('Objectif','Goal'))
 t(['Synthèse','Comparer les méthodes','Évolution du thème','Limites communes','Résultats expérimentaux','Présentation pédagogique','Revue ciblée','Questions ouvertes'],['Synthesis','Compare methods','Topic evolution','Common limitations','Experimental results','Teaching outline','Focused review','Open questions']).forEach(s=>sel.add(new Option(s,s)))
 const box=text('textarea','');box.setAttribute('aria-label',t('Consigne locale','Local prompt'))
 sel.onchange=()=>box.value=sel.value+t(' — Distingue les faits documentés des hypothèses. Cite les DOI et précise quels textes manquent. Ne déduis aucun résultat d’un titre.',' — Separate documented facts from hypotheses. Cite DOIs and identify missing texts. Never infer results from titles.')
 sel.onchange()
 const context=()=>({format:'motce-references-v1',scope:'metadata-only',prompt:box.value,records:items.map(({id,title,authors,year,venue,doi,cite})=>({id,title,authors,year,venue,doi,cite}))})
 text('p',t('Téléchargez les références puis ouvrez-les dans votre assistant personnel.','Download the references and open them in your own assistant.'))
 action('Markdown ↓',()=>download('motce.md','# MOTCE · '+t('Références uniquement','References only')+'\n\n'+box.value+'\n\n'+items.map(p=>'- ['+p.id+'] '+p.cite).join('\n')))
 action('JSON ↓',()=>download('motce.json',JSON.stringify(context(),null,2)))
}
}
document.onkeydown=e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}}

function motceCube() {
  const colors = ['ED1C24','F15A22','25B34B','00BDF2','poly']
  const standard = 'D-poly'
  const alternatives = colors.flatMap(color => ['D-'+color,'E-'+color]).filter(id => id !== standard)
  const rare = colors.map(color => 'C-'+color)
  const key = 'motce.c1.cube.v1'
  try {
    const saved = sessionStorage.getItem(key)
    if ([standard,...alternatives,...rare].includes(saved)) return saved
  } catch {}
  const roll = Math.random()
  const pick = list => list[Math.floor(Math.random()*list.length)]
  const id = roll < .70 ? standard : roll < .95 ? pick(alternatives) : pick(rare)
  try { sessionStorage.setItem(key,id) } catch {}
  return id
}

const brandCube = document.querySelector('.cube-brand img')
if (brandCube) brandCube.src = '../assets/cube-' + motceCube() + '.svg'
