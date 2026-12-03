import{c}from"./index-BkrDA5sY.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const a=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]],d=c("copy",a);async function l(o){var n,r;if(!o)return!1;if(typeof navigator<"u"&&((n=navigator.clipboard)!=null&&n.writeText))try{return await navigator.clipboard.writeText(o),!0}catch{}if(typeof document>"u"||!document.body)return!1;let e=null;const t=document.activeElement;try{return e=document.createElement("textarea"),e.value=o,e.setAttribute("readonly",""),e.style.position="fixed",e.style.top="0",e.style.left="-9999px",e.style.opacity="0",document.body.appendChild(e),e.focus({preventScroll:!0}),e.select(),e.setSelectionRange(0,o.length),typeof document.execCommand=="function"?document.execCommand("copy"):!1}catch{return!1}finally{e&&e.parentNode&&e.parentNode.removeChild(e),(r=t==null?void 0:t.focus)==null||r.call(t,{preventScroll:!0})}}export{d as C,l as c};
