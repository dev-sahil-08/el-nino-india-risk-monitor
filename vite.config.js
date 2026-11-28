import {defineConfig} from 'vite';
import tailwindcss from '@tailwindcss/vite';
import {ONI, ALERT} from './src/climate.js';
const proxy = Object.fromEntries(Object.entries({oni:ONI,advisory:ALERT}).map(([key,source])=>{
  const url=new URL(source);
  return [`^/feeds/${key}$`,{target:url.origin,changeOrigin:true,rewrite:()=>url.pathname,proxyTimeout:10000}];
}));
export default defineConfig({plugins:[tailwindcss()],server:{port:5173,strictPort:true,proxy},preview:{proxy}});
