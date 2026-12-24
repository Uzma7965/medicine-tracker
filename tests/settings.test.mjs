import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { sections } from '../src/settingsContent.ts';

const require = createRequire(import.meta.url);
const container = ({children}) => h('div',null,children);
let section;
let width;
const modules = {
  'react-native': { StyleSheet:{create:s=>s}, Platform:{OS:'android'}, Text:container, View:container,
    ScrollView:container, Pressable:container, Switch:()=>null, useWindowDimensions:()=>({width,fontScale:1}) },
  'expo-router': {useLocalSearchParams:()=>({section})},
  'expo-constants': {expoConfig:{version:'test'}},
  'expo-linear-gradient': {LinearGradient:container},
  '@expo/vector-icons':{Ionicons:()=>null},
  '../display': {useDisplay:()=>({ready:true,displayTime:value=>value})},
  '../settingsContent': require('../src/settingsContent.ts'),
  '../report': require('../src/report.ts'),
  '../components/Loading': {useMotionEnabled:()=>true},
};
function load(file) {
  const exports={};
  const code=ts.transpileModule(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},
  }).outputText;
  runInNewContext(code,{exports,require:name=>name.startsWith('react') && name!=='react-native'?require(name):modules[name]??{}});
  return exports;
}
const theme=modules['../theme']=load('theme.ts');
const Settings=load('screens/Settings.tsx').default;
test('settings index and every category render in light and dark themes',()=>{
  for(width of [320, 820, 1536]) for(const dark of [true,false]){
    const render=()=>renderToStaticMarkup(h(theme.AppearanceContext.Provider,{value:{dark,mode:dark?'dark':'light'}},
      h(Settings,{day:'2026-12-24',logs:[{name:'Example',day:'2026-12-24',time:'11:00',status:'Taken'}],dbReady:true,reminders:{lead:2,minutes:10}})));
    section=undefined;
    const menu=render();
    for(const [key,title] of sections){
      section=key;
      const label=title.replaceAll('&','&amp;');
      assert.ok(menu.includes(label));
      const page=render();
      assert.ok(page.includes(label));
      if(key==='alarms') assert.match(page,/Snooze duration/);
      if(key==='reports') assert.match(page,/Save PDF/);
      if(key==='privacy') assert.match(page,/Delete account/);
      if(key==='profile') assert.match(page,/Change password/);
    }
  }
});
