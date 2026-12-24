import React,{useState,useEffect} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet,ScrollView,Share,Platform,Linking} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {Page,type IconName} from './MainScreens';
import {supabase} from '../db/client';
import { themed } from '../theme';
import topics from '../topics.json';
import {fields,validate,display,dailyQuote,type Kind,type Entry} from '../health';
import { Spinner } from '../components/Loading';
import PrimaryButton from '../components/PrimaryButton';

const icons:Record<Kind,IconName>={'Blood pressure':'pulse','Blood sugar':'water',Weight:'scale',Water:'water-outline',Mood:'happy',Symptoms:'bandage',Appointment:'calendar',Notes:'journal'};
const categories=['All',...new Set(topics.map(t=>t.topic))];
const art:IconName[]=['book','nutrition','bicycle','flower','moon','heart','medkit','water'];

const columns='id,day,kind,value';
export default function Health({today}:{today:string}){
  const { c, gradients, neo, shades, s } = useStyles();

function chip(label:string,action:()=>void,selected=false,disabled=false){
 return <Pressable key={label} accessibilityRole="button" accessibilityState={{selected,disabled}} disabled={disabled} onPress={action} style={({pressed})=>[s.chip,pressed&&neo.inset,selected&&neo.selected]}><Text style={{color:selected?c.white:c.violet,fontWeight:'700'}}>{label}</Text></Pressable>
}

 const [tab,setTab]=useState('My Health');
 const [kind,setKind]=useState<Kind>();
 const [day,setDay]=useState(today);
 const [value,setValue]=useState('');
 const [rows,setRows]=useState<Entry[]>([]);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState('');
 const [formError,setFormError]=useState('');
 const [remove,setRemove]=useState('');
 const [category,setCategory]=useState('All');
 const [query,setQuery]=useState('');
 const [limit,setLimit]=useState(8);
 const [extra,setExtra]=useState<typeof topics>([]);
 const [attempt,setAttempt]=useState(0);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
   let active=true;
   async function load(){
     setBusy(true);setError('');
     try{
       if(!supabase)throw Error();
       const data:Entry[]=[];
       for(let start=0;;start+=500){
         const result=await supabase.from('health_entries').select(columns).order('created_at',{ascending:false}).order('id').range(start,start+499).throwOnError();
         data.push(...result.data);
         if(!active||result.data.length<500) break;
       }
       if(active){setRows(data);setReady(true)}
     }catch{if(active)setError('Could not load your journal. You can still explore articles.')}
     finally{if(active)setBusy(false)}
   }
   void load();
   return ()=>{active=false};
 },[attempt]);

 // Only fixed public categories leave the app. The bundled index works offline.
 useEffect(()=>{
   if(tab!=='Explore'||category==='All')return;
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),8000);
   const term=category==='Medicine Safety'?'medicines':category;
   fetch('https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=10&term='+encodeURIComponent(term),{signal:controller.signal,credentials:'omit'})
   .then(r=>r.text()).then(xml=>{
     const items:typeof topics=[];
     for(const m of xml.matchAll(/<document [^>]*url="(https:\/\/medlineplus\.gov\/[\w-]+\.html)">\s*<content name="title">([^<]+)</g)){
       const title=m[2].replace(/&lt;.*?&gt;/g,'').replace(/&amp;/g,'&');
       items.push({url:m[1],title,topic:category});
     }
     if(!controller.signal.aborted)setExtra(old=>[...old.filter(t=>t.topic!==category),...items]);
   }).catch(()=>{}).finally(()=>clearTimeout(timer));
   return ()=>{controller.abort();clearTimeout(timer)};
 },[category,tab]);
 const entries=rows.filter(r=>r.kind!=='Saved').sort((a,b)=>b.day.localeCompare(a.day));
 const saved=rows.filter(r=>r.kind==='Saved');
 const [quote,setQuote]=useState({day:today,offset:0});
 const tip=dailyQuote(today,quote.day===today?quote.offset:0);
 function nextQuote(){
   setQuote(previous=>({day:today,offset:previous.day===today?previous.offset+1:1}));
 }
 const weights=entries.filter(r=>r.kind==='Weight').slice(0,7).reverse();
 const locked=busy||!ready;
 async function change(item:Omit<Entry,'id'>,id?:string){
   if(locked||!supabase)return;
   setBusy(true);setError('');
   try{
     const table=supabase.from('health_entries');
     if(id){
       await table.delete().eq('id',id).select('id').single().throwOnError();
       setRows(prev=>prev.filter(r=>r.id!==id));setRemove('');
     }else{
       const result=await table.insert({kind:item.kind,day:item.day,value:item.value}).select(columns).single().throwOnError();
       setRows(prev=>[result.data,...prev]);
       if(item.kind!=='Saved'){setKind(undefined);setValue('')}
     }
   }catch{setError('Change was not saved. Check your connection and try again.')}
   finally{setBusy(false)}
 }
 function bookmark(key:string){
   const match=saved.find(r=>r.value===key);
   return chip(match?'Remove from saved':'Save',()=>change({kind:'Saved',value:key,day:today},match?.id),!!match,locked);
 }
 function tipCard(item:string, featured=false){
   return <LinearGradient key={item} colors={gradients.highlight} start={{x:0,y:0}} end={{x:1,y:1}} style={s.card}>
     <View style={s.row}><Ionicons name="sunny" size={22} color={c.violet}/><Text style={s.heading}>{featured?'Tip of the day':'Saved tip'}</Text></View>
     <Text accessibilityLiveRegion="polite" style={s.quote}>{'\u201c'}{item}{'\u201d'}</Text>
     <View style={s.row}>
       {featured&&chip('Next quote',nextQuote)}
       {bookmark(item)}
     </View>
   </LinearGradient>
 }
 const all=[...new Map([...topics,...extra].map(t=>[t.url,t])).values()];
 const articles=tab==='Saved'?saved.filter(r=>r.value.startsWith('https://medlineplus.gov/')).map(r=>all.find(t=>t.url===r.value)??{url:r.value,title:r.value.split('/').pop()!,topic:'All'}):
 all.filter(t=>(category==='All'||category===t.topic)&&(t.title+' '+t.topic).toLowerCase().includes(query.trim().toLowerCase()));
 async function share(url:string){
   try{
     if(Platform.OS!=='web')await Share.share({message:url});
     else if(navigator.share)await navigator.share({url});
     else await navigator.clipboard.writeText(url);
   }catch(e){if((e as Error).name!=='AbortError')setError('Could not share. Open the article to copy its link.')}
 }
 return <Page title="Health Hub" subtitle="Your journal and reading list">
 <View style={s.row}>{['My Health','Explore','Saved'].map(t=>chip(t,()=>{setTab(t);setLimit(8)},tab===t))}</View>
 {!!error&&<View><Text accessibilityRole="alert" style={{color:c.red}}>{error}</Text>{!ready&&chip('Retry',()=>setAttempt(n=>n+1))}</View>}
 {busy&&<View style={s.row} accessibilityLiveRegion="polite"><Spinner /><Text style={s.meta}>Syncing journal...</Text></View>}
 {tab==='My Health'?<>
 {kind?<View style={s.card}>
 <Text style={s.heading}>{kind}</Text>
 <Text style={s.meta}>Date (YYYY-MM-DD)</Text>
 <TextInput selectionColor={c.accent} placeholderTextColor={c.muted} accessibilityLabel="Date" style={s.input} value={day} onChangeText={setDay} maxLength={10}/>
 <Text style={s.meta}>{fields[kind]}</Text>
 <TextInput selectionColor={c.accent} placeholderTextColor={c.muted} autoFocus accessibilityLabel={fields[kind]} style={s.input} value={value} maxLength={1000} onChangeText={setValue} keyboardType={['Weight','Water','Blood sugar'].includes(kind)?'decimal-pad':'default'}/>
 {!!formError&&<Text accessibilityRole="alert" style={{color:c.red}}>{formError}</Text>}
 <PrimaryButton disabled={locked} title="Save entry" onPress={()=>{
   const message=validate(kind,value.trim(),day,today);setFormError(message);
   if(!message)void change({kind,day,value:value.trim()});
 }}/>
 {chip('Cancel',()=>setKind(undefined),false,busy)}
 </View>:<>
 {tipCard(tip,true)}
 <Text style={s.heading}>Quick log</Text>
 <View style={s.row}>{(Object.keys(fields) as Kind[]).map(k=>{
 const list=entries.filter(r=>r.kind===k);
 const recent=k==='Appointment'?list.filter(r=>r.day>=today).at(-1):list[0];
 const water=list.filter(r=>r.day===today).reduce((n,r)=>n+Number(r.value),0);
 return <Pressable key={k} accessibilityRole="button" disabled={locked} onPress={()=>{setDay(today);setValue('');setFormError('');setKind(k)}} style={({pressed})=>[s.card,s.tile,pressed&&neo.inset]}>
 <View style={[s.row,{justifyContent:'space-between'}]}><Ionicons name={icons[k]} size={23} color={c.violet}/><Ionicons name="add" size={20} color={c.muted}/></View>
 <Text style={s.label}>{k}</Text><Text numberOfLines={2} style={s.meta}>{k==='Water'?Number(water.toFixed(3))+' ml today':recent?display(recent)+'\n'+recent.day:'Add entry'}</Text>
 </Pressable>
 })}</View>
 </>}
 {weights.length>1&&<View style={s.card}><Text style={s.heading}>Recent weight (kg)</Text>
 <ScrollView horizontal contentContainerStyle={{alignItems:'flex-end',gap:14}}>{weights.map(w=><View key={w.id} style={{alignItems:'center',gap:4}}>
 <Text style={s.label}>{w.value}</Text><View style={{height:90*Number(w.value)/Math.max(...weights.map(r=>Number(r.value))),backgroundColor:c.violet,borderRadius:6,width:24}}/><Text style={s.meta}>{w.day.slice(5)}</Text>
 </View>)}</ScrollView></View>}
 <Text style={s.heading}>Journal</Text>
 {!entries.length&&ready&&<Text style={s.meta}>Choose a tracker above to make your first entry.</Text>}
 {entries.slice(0,limit).map(r=><View key={r.id} style={s.card}>
 <View style={s.row}><Text style={s.label}>{r.kind}</Text><Text style={s.meta}>{r.day}</Text>
 <Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={'Delete '+r.kind} style={{marginLeft:'auto',padding:10}} onPress={()=>setRemove(r.id)}><Ionicons name="trash-outline" size={20} color={c.red}/></Pressable></View>
 <Text style={s.body}>{display(r)}</Text>
 {remove===r.id&&<View style={s.row}>{chip('Delete entry',()=>change(r,r.id),true,busy)}{chip('Cancel',()=>setRemove(''))}</View>}
 </View>)}
 </>:<>
 {tab==='Explore'?<>
 <TextInput selectionColor={c.accent} placeholderTextColor={c.muted} accessibilityLabel="Search topics" style={s.input} placeholder="Search health topics" value={query} onChangeText={q=>{setQuery(q);setLimit(8)}}/>
 <ScrollView horizontal contentContainerStyle={{gap:12,padding:9}}>{categories.map(t=>chip(t==='Exercise and Physical Fitness'?'Fitness':t,()=>{setCategory(t);setLimit(8)},category===t))}</ScrollView>
 {!articles.length&&<Text style={s.meta}>No matching topics. Try another category or keyword.</Text>}
 </>:<>
 {!saved.length&&ready&&<Text style={s.meta}>Save a tip or article to find it here.</Text>}
 {saved.filter(r=>!r.value.startsWith('https://')).map(r=>tipCard(r.value))}
 </>}
 <View style={s.row}>{articles.slice(0,limit).map(t=>{
 const i=categories.indexOf(t.topic);
 return <View key={t.url} style={[s.card,{flexGrow:1,flexBasis:290}]}>
 <LinearGradient colors={[shades[i%4],c.lavender]} style={[s.row,{padding:16,borderRadius:14}]}><Ionicons name={art[i]} size={36} color={c.violet}/><Text style={[s.label,{flex:1}]}>{t.topic}</Text></LinearGradient>
 <Text style={s.heading}>{t.title}</Text><Text style={s.meta}>MedlinePlus.gov</Text>
 <View style={s.row}>{chip('Read more',()=>Linking.openURL(t.url).catch(()=>setError('Could not open article.')),true)}{bookmark(t.url)}{chip(Platform.OS==='web'&&typeof navigator.share!=='function'?'Copy link':'Share',()=>share(t.url))}</View>
 </View>
 })}</View>
 </>}
 {(tab==='My Health'?entries:articles).length>limit&&chip('Show more',()=>setLimit(n=>n+8))}
 </Page>
}

const useStyles = themed(({ colors: c, gradients, typography, field, neo }) => {
  const shades=[c.lavender,c.greenLight,c.lavender,c.pink];
  const s=StyleSheet.create({
   card:{...neo.panel,padding:18,borderRadius:22,gap:10},
   tile:{flexGrow:1,flexBasis:'45%',maxWidth:280},
   row:{flexDirection:'row',flexWrap:'wrap',gap:12,alignItems:'center'},
   chip:{...neo.button,paddingHorizontal:12,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:16},
   input:field,
   label:typography.label,
   heading:{fontSize:20,fontWeight:'800',color:c.ink},
   quote:{fontSize:18,lineHeight:26,fontWeight:'500',color:c.ink,maxWidth:620},
   body:{fontSize:16,lineHeight:23,color:c.ink},
   meta:{fontSize:14,lineHeight:20,color:c.muted},
  });
  return { c, gradients, neo, shades, s };
});
