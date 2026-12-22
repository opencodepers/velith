"use strict";var VelithPlayground=(()=>{var Tn=Object.defineProperty;var Ts=Object.getOwnPropertyDescriptor;var Cs=Object.getOwnPropertyNames;var Os=Object.prototype.hasOwnProperty;var Ps=(u,e,t)=>e in u?Tn(u,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):u[e]=t;var $s=(u,e)=>{for(var t in e)Tn(u,t,{get:e[t],enumerable:!0})},Ns=(u,e,t,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of Cs(e))!Os.call(u,r)&&r!==t&&Tn(u,r,{get:()=>e[r],enumerable:!(s=Ts(e,r))||s.enumerable});return u};var Fs=u=>Ns(Tn({},"__esModule",{value:!0}),u);var P=(u,e,t)=>Ps(u,typeof e!="symbol"?e+"":e,t);var ar={};$s(ar,{PRESETS:()=>nr,compile:()=>ir,compileProject:()=>bs});var nn=class extends Error{constructor(t){super(`${t.code}: ${t.message}`);P(this,"diag");this.name="CompileError",this.diag=t}};function _(u,e,t,s,r){return new nn({code:u,message:e,pos:t,length:s,help:r})}function Nt(u,e){let s=e.split(`
`)[u.pos.line-1]??"",r=String(u.pos.line),i=" ".repeat(r.length),a=s.replace(/\t/g," "),p=Math.max(1,u.pos.col),n=Math.max(1,u.length??1),h="^".repeat(Math.max(1,Math.min(n,a.length-p+1||n))),c=[];return c.push(`error[${u.code}]: ${u.message}`),c.push(`${i}--> ${u.pos.file}:${u.pos.line}:${p}`),c.push(`${i} |`),c.push(`${r} | ${a}`),c.push(`${i} | ${" ".repeat(p-1)}${h}`),u.help&&c.push(`${i} = help: ${u.help}`),c.join(`
`)}var tn="__std_tensor__";var Bs=`${tn}Tensor`;function Ft(u){return u===Bs}var N={kind:"Int"},K={kind:"Float"},z={kind:"Bool"},A={kind:"String"},ee={kind:"Unit"},De={kind:"Node"},Cn={kind:"Error"},Bt=1;function J(){return{kind:"Var",id:Bt++,instance:null}}function Vt(){Bt=1}function Qn(u){return{kind:"Struct",name:u}}function se(u,e=[]){return{kind:"Enum",name:u,args:e}}function re(u){return{kind:"List",elem:u}}function sn(u,e){return{kind:"Map",key:u,value:e}}function rn(u){return{kind:"Set",elem:u}}function an(u){return{kind:"Tuple",elems:u}}function gn(u,e){return{kind:"Param",name:u,index:e}}function T(u){if(u.kind==="Var"&&u.instance){let e=T(u.instance);return u.instance=e,e}return u}function ie(u){let e=T(u);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return e;case"Enum":return se(e.name,e.args.map(ie));case"List":return re(ie(e.elem));case"Map":return sn(ie(e.key),ie(e.value));case"Set":return rn(ie(e.elem));case"Tuple":return an(e.elems.map(ie));case"Fn":return{kind:"Fn",params:e.params.map(ie),ret:ie(e.ret)}}}function At(u){switch(u){case"Int":return N;case"Float":return K;case"Bool":return z;case"String":return A;case"Unit":return ee;case"Node":return De}}function x(u){switch(u.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return u.name;case"Enum":return u.args.length===0?u.name:`${u.name}<${u.args.map(x).join(", ")}>`;case"Param":return u.name;case"List":return`List<${x(u.elem)}>`;case"Map":return`Map<${x(u.key)}, ${x(u.value)}>`;case"Set":return`Set<${x(u.elem)}>`;case"Tuple":return`(${u.elems.map(x).join(", ")})`;case"Fn":return`fn(${u.params.map(x).join(", ")}) -> ${x(u.ret)}`}}function Z(u,e){let t=T(u);switch(t.kind){case"Param":{let s=e.get(t.name);return s?ie(s):t}case"List":return re(Z(t.elem,e));case"Map":return sn(Z(t.key,e),Z(t.value,e));case"Set":return rn(Z(t.elem,e));case"Tuple":return an(t.elems.map(s=>Z(s,e)));case"Enum":return se(t.name,t.args.map(s=>Z(s,e)));case"Fn":return{kind:"Fn",params:t.params.map(s=>Z(s,e)),ret:Z(t.ret,e)};default:return t}}var on={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},dr=Object.keys(on);function qt(u){return`__io__${u}`}function Mt(u){if(!u.startsWith("__io__"))return null;let e=u.slice(6);return Object.prototype.hasOwnProperty.call(on,e)?e:null}function jt(u){return u==="io"||u==="std::io"||u==="std/io"?"io":null}var ln={sqrt:{params:["Float"],ret:"Float"},pow:{params:["Float","Float"],ret:"Float"},exp:{params:["Float"],ret:"Float"},log:{params:["Float"],ret:"Float"},log10:{params:["Float"],ret:"Float"},sin:{params:["Float"],ret:"Float"},cos:{params:["Float"],ret:"Float"},tan:{params:["Float"],ret:"Float"},floor:{params:["Float"],ret:"Float"},ceil:{params:["Float"],ret:"Float"},round:{params:["Float"],ret:"Float"},trunc:{params:["Float"],ret:"Float"},min:{params:["Numeric","Numeric"],ret:"Numeric"},max:{params:["Numeric","Numeric"],ret:"Numeric"},clamp:{params:["Numeric","Numeric","Numeric"],ret:"Numeric"},abs:{params:["Numeric"],ret:"Numeric"},sign:{params:["Numeric"],ret:"Numeric"},hypot:{params:["Float","Float"],ret:"Float"}},yn={PI:Math.PI,E:Math.E},_r=Object.keys(ln);function Yn(u){return`__math__${u}`}function Ut(u){if(!u.startsWith("__math__"))return null;let e=u.slice(8);return Object.prototype.hasOwnProperty.call(ln,e)||Object.prototype.hasOwnProperty.call(yn,e)?e:null}function Ht(u){return u==="math"||u==="std::math"||u==="std/math"?"math":null}var Re={random_bytes:{params:["Int"],ret:"Result<List<Int>, String>"}},mr=Object.keys(Re);function On(u){return`__crypto__${u}`}function Dt(u){if(!u.startsWith("__crypto__"))return null;let e=u.slice(10);return Object.prototype.hasOwnProperty.call(Re,e)?e:null}var Se={connect:{params:["String","Int"],ret:"Result<Int, String>"},connect_timeout:{params:["String","Int","Int"],ret:"Result<Int, String>"},listen:{params:["String","Int"],ret:"Result<Int, String>"},accept:{params:["Int"],ret:"Result<Int, String>"},read:{params:["Int","Int"],ret:"Result<String, String>"},read_bytes:{params:["Int","Int"],ret:"Result<List<Int>, String>"},write:{params:["Int","String"],ret:"Result<Int, String>"},write_all:{params:["Int","String"],ret:"Result<Int, String>"},write_all_bytes:{params:["Int","List<Int>"],ret:"Result<Int, String>"},try_write_bytes:{params:["Int","List<Int>"],ret:"Result<Int, String>"},set_timeout:{params:["Int","Int"],ret:"Result<Bool, String>"},poll:{params:["List<Int>","Int"],ret:"Result<List<Int>, String>"},close:{params:["Int"],ret:"Result<Bool, String>"},interrupted:{params:[],ret:"Bool"}},yr=Object.keys(Se);function Pn(u){return`__net__${u}`}function zt(u){if(!u.startsWith("__net__"))return null;let e=u.slice(7);return Object.prototype.hasOwnProperty.call(Se,e)?e:null}var Fe={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"},event_key:{params:[],ret:"String"},event_shift:{params:[],ret:"Bool"},event_ctrl:{params:[],ret:"Bool"},event_alt:{params:[],ret:"Bool"},prevent_default:{params:[],ret:"Unit"},focus:{params:["Node"],ret:"Unit"},select:{params:["Node"],ret:"Unit"},copy_text:{params:["String"],ret:"Bool"},download:{params:["String","String"],ret:"Bool"},paste_text:{params:["String"],ret:"Unit"},event_x:{params:[],ret:"Int"},event_y:{params:[],ret:"Int"},capture:{params:["Node"],ret:"Unit"},element_at:{params:["Int","Int"],ret:"Node"},ws_open:{params:["String","String","Unit","Unit","Unit","Unit"],ret:"Int"},ws_send_text:{params:["Int","String"],ret:"Bool"},ws_send_binary:{params:["Int","List<Int>"],ret:"Bool"},ws_close:{params:["Int","Int","String"],ret:"Unit"},ws_ready_state:{params:["Int"],ret:"Int"}},Zn=["fetch","set_timeout","set_interval","clear_timeout","clear_interval","paste_text","ws_open","ws_send_binary"],Kt=Object.keys(Fe);function Wt(u){return`__web__${u}`}function pn(u){return`web_${u}`}function Jt(u){if(!u.startsWith("__web__"))return null;let e=u.slice(7);return Object.prototype.hasOwnProperty.call(Fe,e)?e:null}var $n={file:"<builtin>",line:0,col:0,offset:0},bn=new Set(["__time__now_ms","__time__now_secs","__time__sleep_ms","print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),Gt=new Set(["Int","Float","Bool","String"]),et=new Set(["Int","Float","Bool","String","Unit"]);function Yt(u,e={}){return new tt(u,e).run()}var tt=class{constructor(e,t={}){P(this,"program");P(this,"signatures",new Map);P(this,"structs",new Map);P(this,"enums",new Map);P(this,"typeNames",new Map);P(this,"exprTypes",new Map);P(this,"floatLits",new Set);P(this,"constraints",[]);P(this,"scopes",[]);P(this,"captureScopes",null);P(this,"fnScopes",[]);P(this,"blockFns",new WeakMap);P(this,"methods",new Map);P(this,"callTargets",new Map);P(this,"methodCalls",new Map);P(this,"fnRefs",new Map);P(this,"valueCalls",new Map);P(this,"exprOwners",new Map);P(this,"webCalls",new Map);P(this,"ioCalls",new Map);P(this,"mathCalls",new Map);P(this,"tensorShapes",new Map);P(this,"tensorBinary",new Map);P(this,"lambdaSigs",new Map);P(this,"methodRefs",new Map);P(this,"genericRefs",new Map);P(this,"callTypeArgs",new Map);P(this,"boxedLocals",new Map);P(this,"builtinValues",new Map);P(this,"fieldCalls",new Map);P(this,"collectingSignatures",!0);P(this,"pendingKeyChecks",[]);P(this,"lambdaCount",0);P(this,"ctx",null);P(this,"allowNoMain");this.program=e,this.allowNoMain=t.allowNoMain===!0}run(){Vt(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[gn("T",0)],pos:$n},{name:"Err",fields:[gn("E",1)],pos:$n}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[gn("T",0)],pos:$n},{name:"None",fields:[],pos:$n}]});for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let t=e.name.name,s=e.kind;if(et.has(t)||t==="List"||t==="Result"||t==="Option"||t==="Map"||t==="Set")throw _(s==="struct"?"E0320":"E0321",`\`${t}\` is a built-in type and cannot be redefined`,e.name.pos,t.length,"choose another name");if(this.typeNames.has(t))throw _(s==="struct"?"E0320":"E0321",`type \`${t}\` is declared more than once`,e.name.pos,t.length,"struct and enum names must be unique in a file");this.typeNames.set(t,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw _("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let t={name:e.name.name,fields:[]};for(let s of e.fields){if(t.fields.some(r=>r.name===s.name.name))throw _("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");t.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(t.name,t)}else if(e.kind==="enum"){if(e.variants.length===0)throw _("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let t={name:e.name.name,variants:[]};for(let s of e.variants){if(t.variants.some(r=>r.name===s.name.name))throw _("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");t.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(t.name,t)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let t=e;if(t.receiver){let r=t.name.name,i=T(this.resolveTypeExpr(t.receiver.type,[]));if(i.kind!=="Struct")throw _("E0320",`method receiver must be a struct, found \`${x(i)}\``,t.receiver.type.pos,t.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(t.typeParams.length>0)throw _("E0323",`method \`${i.name}.${r}\` cannot declare type parameters`,t.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let a=`${i.name}$${r}`;if(this.signatures.has(a)||this.methods.get(i.name)?.has(r))throw _("E0311",`method \`${r}\` is declared more than once on struct \`${i.name}\``,t.name.pos,r.length,"method names must be unique on a struct");t.name.name=a;let p=this.registerSignature(t,a,t.receiver),n=this.methods.get(i.name);n||(n=new Map,this.methods.set(i.name,n)),n.set(r,p);continue}let s=t.name.name;if(this.signatures.has(s))throw _("E0311",`function \`${s}\` is declared more than once`,t.name.pos,s.length,"function names must be unique in a file");if(bn.has(s))throw _("E0316",`\`${s}\` is a built-in function and cannot be redefined`,t.name.pos,s.length,"choose another function name");this.registerSignature(t,s,null)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);this.collectingSignatures=!1,this.checkPendingKeyTypes();for(let e of this.program.items){if(e.kind!=="fn")continue;let t=e,s=this.signatures.get(t.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(t.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let t=T(e.returnType);t.kind==="Var"&&(t.instance=ee)}for(let e of this.constraints)this.checkConstraint(e);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,mathCalls:this.mathCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary,lambdaSigs:this.lambdaSigs,methodRefs:this.methodRefs,genericRefs:this.genericRefs,callTypeArgs:this.callTypeArgs,boxedLocals:this.boxedLocals,builtinValues:this.builtinValues,fieldCalls:this.fieldCalls,methods:this.methods}}registerSignature(e,t,s){let r=[];for(let c of e.typeParams){if(r.includes(c.name))throw _("E0323",`type parameter \`${c.name}\` is declared more than once`,c.pos,c.name.length);if(et.has(c.name)||c.name==="List"||c.name==="Map"||c.name==="Set"||this.typeNames.has(c.name))throw _("E0323",`type parameter \`${c.name}\` has the same name as a type`,c.pos,c.name.length,"use a name like `T`");r.push(c.name)}let i=[],a=[];if(s){let c=this.resolveTypeExpr(s.type,r);i.push(c),a.push(s.name.name)}for(let c of e.params){if(a.includes(c.name.name))throw _("E0315",`parameter \`${c.name.name}\` is declared more than once`,c.name.pos,c.name.name.length,"give each parameter a different name");let d=this.resolveTypeExpr(c.type,r);if(d.kind==="Unit")throw _("E0301",`parameter \`${c.name.name}\` cannot have type \`Unit\``,c.type.pos,4,'Unit means "no value"; remove the parameter');i.push(d),a.push(c.name.name)}let p=e.returnType!==null,n=e.returnType?this.resolveTypeExpr(e.returnType,r):J(),h={name:t,typeParams:r,params:i,paramNames:a,returnType:n,declaredReturn:p,decl:e,nested:!1,captures:[],localNames:new Set(a)};return this.signatures.set(t,h),h}collectNested(e,t){let s=new Map;for(let r of e.stmts){if(r.kind!=="nested_fn")continue;let i=r.decl;if(i.receiver)throw _("E0320","a method must be declared at the top level",i.receiver.pos,i.receiver.name.name.length,"move the method out of the block, next to the struct");let a=i.name.name;if(s.has(a))throw _("E0311",`function \`${a}\` is declared more than once in this block`,i.name.pos,a.length,"nested function names must be unique in a block");let p=`${t}$${a}`,n=2;for(;this.signatures.has(p);)p=`${t}$${a}$${n}`,n+=1;if(bn.has(a))throw _("E0316",`\`${a}\` is a built-in function and cannot be redefined`,i.name.pos,a.length,"choose another function name");i.name.name=p;let h=this.registerSignature(i,p,null);h.nested=!0,s.set(a,h)}this.blockFns.set(e,s);for(let r of e.stmts)this.collectNestedInStmt(r,t)}collectNestedInStmt(e,t){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,t),e.else&&("stmts"in e.else?this.collectNested(e.else,t):this.collectNestedInStmt(e.else,t))):e.kind==="while"?this.collectNested(e.body,t):e.kind==="for"&&this.collectNested(e.body,t)}resolveTypeExpr(e,t){let s=e.name;if(s==="fn"){if(!e.fnReturn)throw _("E0323","function type needs a return type",e.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:e.args.map(a=>this.resolveTypeExpr(a,t)),ret:this.resolveTypeExpr(e.fnReturn,t)}}if(s==="tuple"){if(e.args.length<2)throw _("E0329","a tuple type needs at least two element types",e.pos,1,"write `(Int, String)`");let a=e.args.map(p=>this.resolveTypeExpr(p,t));for(let p=0;p<a.length;p++)if(T(a[p]).kind==="Unit")throw _("E0301","a tuple element cannot have type `Unit`",e.args[p].pos,4,'Unit means "no value"; remove the element');return an(a)}if(s==="__web__Node"){if(e.args.length>0)throw _("E0323","type `Node` does not take type arguments",e.pos,4);return De}let r=t.indexOf(s);if(r>=0){if(e.args.length>0)throw _("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return gn(s,r)}if(et.has(s)){if(e.args.length>0)throw _("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return At(s)}if(s==="List"){if(e.args.length!==1)throw _("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return re(this.resolveTypeExpr(e.args[0],t))}if(s==="Result"||s==="Option"){let a=s==="Result"?2:1;if(e.args.length!==a)throw _("E0323",`\`${s}\` needs ${a} type argument${a===1?"":"s"}`,e.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return se(s,e.args.map(p=>this.resolveTypeExpr(p,t)))}if(s==="Map"){if(e.args.length!==2)throw _("E0323","`Map` needs two type arguments",e.pos,3,"write `Map<String, Int>`");let a=this.resolveTypeExpr(e.args[0],t),p=this.resolveTypeExpr(e.args[1],t);return this.validateKeyType(a,e.args[0].pos,"Map"),sn(a,p)}if(s==="Set"){if(e.args.length!==1)throw _("E0323","`Set` needs one type argument",e.pos,3,"write `Set<String>`");let a=this.resolveTypeExpr(e.args[0],t);return this.validateKeyType(a,e.args[0].pos,"Set"),rn(a)}if(e.args.length>0)throw _("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let i=this.typeNames.get(s);if(i==="struct")return Qn(s);if(i==="enum")return se(s);throw _("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(e,t,s){let r=T(e);if(!(r.kind==="Error"||r.kind==="Var"||r.kind==="IntLit"||r.kind==="Param")&&!(r.kind==="Int"||r.kind==="Float"||r.kind==="String")){if(r.kind==="Struct"){if(this.collectingSignatures){this.pendingKeyChecks.push({t:e,pos:t,owner:s});return}this.validateStructKey(r.name,t,s);return}throw _("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${x(r)}\``,t,s.length,"use a `String`, `Int` or `Float` key type")}}checkPendingKeyTypes(){let e=this.pendingKeyChecks;this.pendingKeyChecks=[];for(let t of e)this.validateKeyType(t.t,t.pos,t.owner)}validateStructKey(e,t,s){let r=this.methods.get(e),i=s==="Map"?"a Map key":"a Set element",a=`declare \`fn (k: ${e}) hash() -> Int\` and \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,p=`${s} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${e}\` (${i})`,n=r?.get("hash");if(!n)throw _("E0328",`${p}: missing method \`hash\``,t,e.length,a);if(n.params.length!==1||T(n.returnType).kind!=="Int")throw _("E0328",`${p}: method \`hash\` must have signature \`fn (k: ${e}) hash() -> Int\``,t,e.length,a);let h=r?.get("eq");if(!h)throw _("E0328",`${p}: missing method \`eq\``,t,e.length,a);let c=h.params.length===2?T(h.params[1]):null;if(h.params.length!==2||c?.kind!=="Struct"||c.name!==e||T(h.returnType).kind!=="Bool")throw _("E0328",`${p}: method \`eq\` must have signature \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,t,e.length,a)}checkTypeCycles(){let e=new Map,t=r=>{let i=this.structs.get(r);if(i)return i.fields.map(p=>({type:p.type,pos:p.pos}));let a=this.enums.get(r);if(a){let p=[];for(let n of a.variants)for(let h of n.fields)p.push({type:h,pos:n.pos});return p}return[]},s=(r,i)=>{e.set(r,1);for(let a of t(r)){let p=T(a.type);if(p.kind==="Struct"||p.kind==="Enum"){let n=p.name,h=e.get(n);if(h===1)throw _("E0320",`type \`${n}\` contains itself by value`,i??a.pos,n.length,`use \`List<${n}>\` to make a recursive type`);h===void 0&&s(n,i??a.pos)}}e.set(r,2)};for(let r of this.typeNames.keys())e.get(r)===void 0&&s(r)}lookupField(e,t){let s=this.structs.get(e);if(!s)return null;let r=s.fields.find(i=>i.name===t);return r?r.type:null}fieldNames(e){let t=this.structs.get(e);return t?t.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let t=this.enums.get(e);return t?t.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let t=this.scopes.length-1;t>=0;t--){let s=this.scopes[t].get(e);if(s)return s}return null}bind(e,t){this.ctx&&(t.owner=this.ctx.sig),this.scopes[this.scopes.length-1].set(e,t),this.ctx&&this.ctx.sig.localNames.add(e)}lookupCapture(e){if(!this.captureScopes||!this.ctx)return null;for(let t=this.captureScopes.length-1;t>=0;t--){let s=this.captureScopes[t].get(e);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(i=>i.name===e)&&r.captures.push({name:e,type:s.type,binding:s}),s}}return null}propagateCaptures(){let e=!0;for(;e;){e=!1;let t=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of t){let i=this.exprOwners.get(s);if(!(!i||!i.nested||i===r))for(let a of r.captures){if(i.localNames.has(a.name))continue;let p=i.captures.find(n=>n.name===a.name);if(p){a.mutable&&!p.mutable&&(p.mutable=!0,p.binding=a.binding,e=!0);continue}i.captures.push({...a}),e=!0}}}for(e=!0;e;){e=!1;for(let t of this.signatures.values())for(let s of t.captures)if(s.binding?.boxed&&!s.boxed&&(s.boxed=!0,e=!0),s.binding?.boxed&&s.binding.owner){let r=this.boxedLocals.get(s.binding.owner);r||(r=new Set,this.boxedLocals.set(s.binding.owner,r)),r.has(s.name)||(r.add(s.name),e=!0)}}}unify(e,t,s,r,i){let a=T(e),p=T(t);if(a===p)return a;if(a.kind==="Error"||p.kind==="Error")return Cn;if(a.kind==="Var")return a.instance=p,p;if(p.kind==="Var")return p.instance=a,a;if((a.kind==="Int"||a.kind==="IntLit")&&(p.kind==="Int"||p.kind==="IntLit"))return N;if(a.kind==="Float"&&p.kind==="IntLit")return this.floatLits.add(p.expr),K;if(a.kind==="IntLit"&&p.kind==="Float")return this.floatLits.add(a.expr),K;if(a.kind==="Struct"&&p.kind==="Struct"&&a.name===p.name)return a;if(a.kind==="Enum"&&p.kind==="Enum"&&a.name===p.name){if(a.args.length===0)return a;if(a.args.length!==p.args.length)throw _("E0301",`type mismatch: expected \`${x(a)}\`, found \`${x(p)}\``,s,i,r);let n=a.args.map((h,c)=>this.unify(h,p.args[c],s,r,i));return se(a.name,n)}if(a.kind==="Param"&&p.kind==="Param"&&a.name===p.name&&a.index===p.index)return a;if(a.kind==="List"&&p.kind==="List"){let n=this.unify(a.elem,p.elem,s,r,i);return re(n)}if(a.kind==="Map"&&p.kind==="Map"){let n=this.unify(a.key,p.key,s,r,i),h=this.unify(a.value,p.value,s,r,i);return sn(n,h)}if(a.kind==="Set"&&p.kind==="Set"){let n=this.unify(a.elem,p.elem,s,r,i);return rn(n)}if(a.kind==="Tuple"&&p.kind==="Tuple"){if(a.elems.length!==p.elems.length)throw _("E0301",`type mismatch: expected \`${x(a)}\`, found \`${x(p)}\``,s,i,r);let n=a.elems.map((h,c)=>this.unify(h,p.elems[c],s,r,i));return an(n)}if(a.kind==="Fn"&&p.kind==="Fn"&&a.params.length===p.params.length){for(let n=0;n<a.params.length;n++)this.unify(a.params[n],p.params[n],s,r,i);return this.unify(a.ret,p.ret,s,r,i),a}throw _("E0301",`type mismatch: expected \`${x(a)}\`, found \`${x(p)}\``,s,i,r)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let t of e.stmts)this.checkStmt(t);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(e,t){let s=this.lookupCapture(e);if(!s)return null;if(!s.mutable)throw _("E0318",`captured variable \`${e}\` is read-only inside a nested function`,t,e.length,`declare \`var ${e}\` in the outer function to change it from a closure`);let i=this.ctx.sig.captures.find(a=>a.name===e);if(i&&(i.mutable=!0,i.binding=s),s.boxed||(s.boxed=!0),s.owner){let a=this.boxedLocals.get(s.owner);a||(a=new Set,this.boxedLocals.set(s.owner,a)),a.add(e)}return s}checkNoBuiltinName(e,t,s){if(bn.has(e))throw _("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,t,e.length,"choose another name")}bindPattern(e,t,s,r,i="a variable name"){if(e.kind==="wildcard")return;if(e.kind==="name"){let p=e.name.name;if(this.checkNoBuiltinName(p,e.name.pos,i),r.has(p))throw _("E0315",`binding \`${p}\` is given more than once`,e.name.pos,p.length,"give each tuple slot a different name");r.add(p),this.bind(p,{type:t,mutable:s});return}let a=T(t);if(a.kind==="Error"){for(let p of e.elems)this.bindPattern(p,Cn,s,r,i);return}if(a.kind==="Var")throw _("E0329","cannot destructure a value whose type is not known yet",e.pos,1,"add a type annotation, for example `let (a, b): (Int, String) = value`");if(a.kind==="Param")throw _("E0329",`cannot destructure the type parameter \`${a.name}\` with a tuple pattern`,e.pos,1,"a generic function body cannot destructure a type parameter");if(a.kind!=="Tuple")throw _("E0329",`cannot destructure \`${x(a)}\` with a tuple pattern`,e.pos,1,"a tuple pattern needs a tuple value; bind it with a plain name instead");if(a.elems.length!==e.elems.length)throw _("E0329",`tuple pattern has ${e.elems.length} slot${e.elems.length===1?"":"s"}, but \`${x(a)}\` has ${a.elems.length}`,e.pos,1,`write a pattern with ${a.elems.length} slot${a.elems.length===1?"":"s"}, using \`_\` to ignore a slot`);for(let p=0;p<e.elems.length;p++)this.bindPattern(e.elems[p],a.elems[p],s,r,i)}checkStmt(e){switch(e.kind){case"let":case"var":{let t=e.pattern,s=t.kind==="name"?t.name:null;s&&this.checkNoBuiltinName(s.name,s.pos,"a variable name");let r=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(r&&T(r).kind==="Unit")throw s?_("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation'):_("E0301","a bound pattern cannot have type `Unit`",e.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(e.init,r??void 0),a;if(r)a=this.unify(r,i,e.init.pos,`the annotation says \`${x(r)}\`, but the value is \`${x(i)}\``);else{a=i;let p=T(a);if(t.kind!=="wildcard"&&p.kind==="Unit")throw s?_("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,s.pos,s.name.length,'Unit means "no value"; remove the binding or use the expression directly'):_("E0301","this value cannot be bound: it has type `Unit`",e.init.pos,1,'Unit means "no value"; remove the binding or use the expression directly');p.kind==="IntLit"&&(a=N),s&&T(a).kind==="Var"&&this.constraints.push({kind:"varUnit",name:s.name,type:a,pos:s.pos})}t.kind==="name"?this.bind(t.name.name,{type:a,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)}):t.kind==="tuple"&&this.bindPattern(t,a,e.kind==="var",new Set);return}case"assign":{let t=e.target;if(t.kind==="field"){this.checkFieldAssign(t,e.value);return}if(t.kind!=="ident")throw _("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(t.name);if(!s&&(s=this.capturedWrite(t.name,t.pos),!s))throw _("E0302",`cannot find variable \`${t.name}\``,t.pos,t.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw _("E0306",`cannot assign to \`${t.name}\`, because it is a \`let\` binding`,t.pos,t.name.length,`change \`let ${t.name}\` to \`var ${t.name}\` to make it mutable`);let r=this.checkExpr(e.value,s.type);this.unify(s.type,r,e.value.pos,`\`${t.name}\` has type \`${x(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let t=this.checkExpr(e.iterable),s=T(t);if(s.kind!=="List"){let r=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw _("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${x(t)}\``,e.iterable.pos,1,r)}this.scopes.push(new Map),this.bindPattern(e.pattern,s.elem,!1,new Set,"a loop variable name"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let t=this.ctx.sig.returnType;if(e.value===null)this.unify(t,ee,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,t);this.unify(t,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw _("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw _("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let t=this.signatures.get(e.decl.name.name),s=this.ctx,r=this.scopes,i=this.captureScopes;this.captureScopes=i?[...i,...r]:[...r],this.scopes=[new Map];for(let a=0;a<e.decl.params.length;a++)this.scopes[0].set(t.paramNames[a],{type:t.params[a],mutable:!1});this.ctx={sig:t,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=i,this.constraints.push({kind:"returnPath",sig:t});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,t){if(e.base.kind!=="ident")throw _("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,e.base.pos),_("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,r.type),!r.mutable)throw _("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let i=T(r.type),a=e.field.name;if(i.kind==="Struct"){let p=this.lookupField(i.name,a);if(!p)throw _("E0320",`struct \`${i.name}\` has no field \`${a}\``,e.field.pos,a.length,`fields of \`${i.name}\`: ${this.fieldNames(i.name)}`);let n=this.checkExpr(t,p);this.unify(p,n,t.pos,`field \`${a}\` has type \`${x(p)}\``),this.exprTypes.set(e,p);return}if(i.kind==="Var"){let p=this.checkExpr(t),n=J();this.exprTypes.set(e,n),this.constraints.push({kind:"fieldAssign",base:r.type,field:a,result:n,value:p,pos:e.field.pos});return}throw _("E0320",`cannot assign to a field of \`${s}\`: \`${x(i)}\` is not a struct`,e.field.pos,a.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${x(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,t){let s=this.checkExpr(e,z);this.unify(z,s,e.pos,`the condition of \`${t}\` must be \`Bool\`, found \`${x(s)}\``)}checkExpr(e,t){let s=this.checkExprInner(e,t);return this.exprTypes.set(e,s),s}checkExprInner(e,t){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return K;case"bool":return z;case"string":return A;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;let r=this.lookupCapture(e.name);if(r)return r.staticShape&&this.tensorShapes.set(e,r.staticShape),r.type;let i=this.lookupFn(e.name)??this.signatures.get(e.name);if(i){if(i.typeParams.length>0){let a;if(e.typeArgs){if(e.typeArgs.length!==i.typeParams.length)throw _("E0323",`generic function \`${i.name}\` needs ${i.typeParams.length} type argument${i.typeParams.length===1?"":"s"}, but ${e.typeArgs.length} ${e.typeArgs.length===1?"was":"were"} given`,e.pos,e.name.length,`write \`${i.name}::<${i.typeParams.map(()=>"Int").join(", ")}>\``);let p=this.ctx?.sig.typeParams??[];a=e.typeArgs.map(n=>this.resolveTypeExpr(n,p))}else if(t){let p=T(t);if(p.kind==="Fn"&&p.params.length===i.params.length){let n=new Map;for(let d of i.typeParams)n.set(d,J());let h={kind:"Fn",params:i.params.map(d=>Z(d,n)),ret:Z(i.returnType,n)};this.unify(p,h,e.pos,`the expected function type is \`${x(p)}\``,e.name.length);let c=i.typeParams.map(d=>T(n.get(d)));c.every(d=>d.kind!=="Var"&&d.kind!=="Param")&&(a=c)}}return a||this.genericRefError(i,e.pos,e.name.length),this.genericRefs.set(e,{sig:i,typeArgs:a}),this.ctx&&this.exprOwners.set(e,this.ctx.sig),this.genericFnType(i,a)}return this.fnRefs.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig),{kind:"Fn",params:i.params.slice(),ret:i.returnType}}if(bn.has(e.name))return this.checkBuiltinValue(e,t);throw _("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(e,t);case"method_call":return this.checkMethodCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?t&&T(t).kind==="Float"?K:void 0:z);if(e.op==="!")return this.unify(z,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${x(s)}\``),z;let r=T(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw _("E0307",`unary \`-\` is not defined for \`${x(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,t);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e,t);case"tuple":{let s=[];for(let i of e.elems){let a=this.checkExpr(i,(t&&T(t).kind==="Tuple",void 0));if(T(a).kind==="Unit")throw _("E0301","a tuple element cannot have type `Unit`",i.pos,1,'Unit means "no value"; remove the element');s.push(a)}let r=an(s);if(t!==void 0){let i=T(t);if(i.kind==="Tuple"&&i.elems.length===e.elems.length){for(let a=0;a<e.elems.length;a++)this.unify(i.elems[a],s[a],e.elems[a].pos,`tuple element ${a+1} has type \`${x(i.elems[a])}\``);return i}}return r}case"fn_expr":return this.checkFnExpr(e);case"variant":return this.checkVariant(e,t);case"match":return this.checkMatch(e);case"try":return this.checkTry(e);case"list":return this.checkList(e,t);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,t),r=this.checkExpr(e.elseExpr,t??s);return this.unify(s,r,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${x(T(s))}\` and the else branch is \`${x(T(r))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),i=T(r);if(i.kind==="Param")throw _("E0324",`cannot put the type parameter \`${i.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(i.kind!=="Int"&&i.kind!=="IntLit"&&i.kind!=="Float"&&i.kind!=="Bool"&&i.kind!=="String"&&i.kind!=="Var"&&i.kind!=="Error"&&!(i.kind==="Tuple"&&this.isPrintableTuple(i)))throw _("E0324",`cannot put \`${x(i)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first")}return A}}}isPrintableTuple(e){return e.elems.every(t=>{let s=T(t);return s.kind==="Int"||s.kind==="IntLit"||s.kind==="Float"||s.kind==="Bool"||s.kind==="String"||s.kind==="Var"||s.kind==="Error"?!0:s.kind==="Tuple"?this.isPrintableTuple(s):!1})}checkFnExpr(e){if(this.ctx&&this.ctx.sig.typeParams.length>0)throw _("E0326","anonymous functions inside generic functions are not supported yet",e.pos,2,"move the anonymous function to a non-generic function, or use a named function");let t=`__vel_lambda_${this.lambdaCount++}`;for(;this.signatures.has(t);)t=`__vel_lambda_${this.lambdaCount++}`;if(e.returnType!==null&&e.body.stmts.length>0){let n=e.body.stmts[e.body.stmts.length-1];n.kind==="expr_stmt"&&(e.body.stmts[e.body.stmts.length-1]={kind:"return",value:n.expr,pos:n.pos})}let s={kind:"fn",name:{name:t,pos:e.pos,endCol:e.endCol},receiver:null,typeParams:[],params:e.params,returnType:e.returnType,body:e.body,pos:e.pos},r=this.registerSignature(s,t,null);r.nested=!0,this.lambdaSigs.set(e,r),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let i=this.ctx,a=this.scopes,p=this.captureScopes;this.captureScopes=p?[...p,...a]:[...a],this.scopes=[new Map];for(let n=0;n<r.params.length;n++)this.scopes[0].set(r.paramNames[n],{type:r.params[n],mutable:!1});return this.ctx={sig:r,loopDepth:0},this.checkBlock(e.body),this.ctx=i,this.scopes=a,this.captureScopes=p,this.constraints.push({kind:"returnPath",sig:r}),{kind:"Fn",params:r.params.slice(),ret:r.returnType}}checkBuiltinValue(e,t){let s=t?T(t):null;if(!s||s.kind!=="Fn")throw _("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\`, or pass it where a function type is expected`);let r=new Map,i=[];for(let n=0;n<s.params.length;n++){let h=`__vel_bp_${n}`;r.set(h,{type:s.params[n],mutable:!1}),i.push({kind:"ident",name:h,pos:e.pos,endCol:e.endCol})}let a={kind:"call",callee:e.name,args:i,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};this.scopes.push(r);let p;try{p=this.checkBuiltin(a,s.ret)}finally{this.scopes.pop()}return this.unify(s.ret,p,e.pos,`built-in \`${e.name}\` used as a value returns \`${x(p)}\`, but the expected function returns \`${x(s.ret)}\``),this.builtinValues.set(e,s),s}lookupFn(e){for(let t=this.fnScopes.length-1;t>=0;t--){let s=this.fnScopes[t].get(e);if(s)return s}return null}checkStructLit(e){let t=e.structName,s=this.typeNames.get(t);if(s===void 0)throw _("E0320",`cannot find struct \`${t}\``,e.namePos,t.length,`declare it with \`struct ${t} { ... }\``);if(s==="enum")throw _("E0320",`\`${t}\` is an enum, not a struct`,e.namePos,t.length,`create a value with \`${t}::Variant\``);let r=this.structs.get(t),i=new Set,a=new Map;for(let p of e.fields){let n=p.name.name;if(i.has(n))throw _("E0320",`field \`${n}\` is given more than once`,p.name.pos,n.length,"give each field one value");i.add(n);let h=this.lookupField(t,n);if(h===null)throw _("E0320",`struct \`${t}\` has no field \`${n}\``,p.name.pos,n.length,`fields of \`${t}\`: ${this.fieldNames(t)}`);let c=this.checkExpr(p.value,h);this.unify(h,c,p.value.pos,`field \`${n}\` has type \`${x(h)}\``),a.set(n,p.value)}for(let p of r.fields)if(!i.has(p.name))throw _("E0320",`struct literal for \`${t}\` is missing field \`${p.name}\``,e.namePos,t.length,`add \`${p.name}: ...\`, or check the field name`);return Qn(t)}checkField(e,t){let s=this.checkExpr(e.base),r=T(s),i=e.field.name;if(/^[0-9]+$/.test(i)){let a=Number(i);if(r.kind==="Tuple"){if(a>=r.elems.length)throw _("E0329",`tuple \`${x(r)}\` has ${r.elems.length} fields, so .${a} is out of range`,e.field.pos,i.length,`use .0 to .${r.elems.length-1}`);return r.elems[a]}if(r.kind==="Error")return Cn;throw r.kind==="Var"?_("E0329",`cannot access .${a} because the type of the value is not known yet`,e.field.pos,i.length,"add a type annotation to the variable"):r.kind==="Param"?_("E0329",`cannot access .${a} on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use tuple fields of a type parameter"):_("E0320",`cannot access field .${a} on a value of type \`${x(r)}\``,e.field.pos,i.length,"numeric field access works on tuples only")}if(r.kind==="Struct"){let a=this.lookupField(r.name,i);if(a===null){let p=this.methods.get(r.name)?.get(i);if(p)return this.methodRefs.set(e,p),{kind:"Fn",params:p.params.slice(1),ret:p.returnType};throw _("E0320",`struct \`${r.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`)}return a}if(r.kind==="Var"){let a=J();return this.constraints.push({kind:"fieldRead",base:s,field:i,result:a,pos:e.field.pos}),a}throw r.kind==="Param"?_("E0320",`cannot access a field on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):_("E0320",`cannot access field \`${i}\` on a value of type \`${x(r)}\``,e.field.pos,i.length,"field access works on structs only")}checkVariant(e,t){let s=e.enumName;if(s==="Map"||s==="Set"){if(e.variant.name!=="new")throw _("E0321",`\`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(e.args.length!==0)throw _("E0321",`\`${s}::new\` takes no arguments`,e.pos,s.length,`write \`${s}::new()\``);let d=s==="Map"?sn(J(),J()):rn(J());t!==void 0&&this.unify(t,d,e.pos,`the expected type is \`${x(T(t))}\``,s.length);let f=T(d);return f.kind==="Map"&&this.validateKeyType(f.key,e.pos,"Map"),f.kind==="Set"&&this.validateKeyType(f.elem,e.pos,"Set"),d}let r=this.typeNames.get(s);if(r===void 0)throw _("E0321",`cannot find enum \`${s}\``,e.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(r==="struct")throw _("E0321",`\`${s}\` is a struct, not an enum`,e.enumPos,s.length,`create a value with \`${s} { ... }\``);let i=this.enums.get(s),a=i.variants.find(d=>d.name===e.variant.name);if(!a)throw _("E0321",`enum \`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(e.args.length!==a.fields.length){let d=a.fields.length;throw _("E0321",`variant \`${s}::${a.name}\` takes ${d} ${d===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,d===0?`write \`${s}::${a.name}\` without parentheses`:void 0)}let p=i.typeParams??[],n=p.map(()=>J()),h=se(s,n);t!==void 0&&this.unify(t,h,e.pos,`the expected type is \`${x(T(t))}\``,s.length);let c=new Map;p.forEach((d,f)=>c.set(d,n[f]));for(let d=0;d<e.args.length;d++){let f=e.args[d],m=Z(a.fields[d],c),y=this.checkExpr(f,m);this.unify(m,y,f.pos,`value ${d+1} of \`${s}::${a.name}\` has type \`${x(m)}\``)}return h}specializeEnum(e){let t=this.enums.get(e.name);if(!t.typeParams||t.typeParams.length===0)return t;let s=new Map;return t.typeParams.forEach((r,i)=>s.set(r,e.args[i]??J())),{name:e.name,variants:t.variants.map(r=>({name:r.name,fields:r.fields.map(i=>Z(i,s)),pos:r.pos}))}}checkMatch(e){let t=this.checkExpr(e.scrutinee),s=T(t);if(s.kind==="Var")throw _("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw _("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw _("E0322",`\`match\` needs an enum value, found \`${x(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let r=this.specializeEnum(s);if(e.arms.length===0)throw _("E0322","`match` needs at least one arm",e.pos,5);let i=new Set,a=J();for(let n of e.arms)this.checkArm(n,s.name,r,i,a);let p=r.variants.filter(n=>!i.has(n.name));if(p.length>0){let n=x(s),h=p.map(c=>`\`${n}::${c.name}\``).join(", ");throw _("E0322",`\`match\` does not cover ${h}`,e.pos,5,`add ${p.length===1?"an arm":"arms"} for ${h}`)}return a}checkTry(e){let t=T(this.checkExpr(e.expr));if(t.kind!=="Enum"||t.name!=="Result"&&t.name!=="Option"||t.args.length===0)throw _("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",e.pos,1,t.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,r=T(s.returnType),i=x(t),a=t.name==="Result"?`Result<..., ${x(t.args[1])}>`:"Option<...>";if(r.kind!=="Enum"||r.name!==t.name||r.args.length===0){let p=x(s.returnType),n;throw r.kind==="Var"&&!s.declaredReturn?n=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${a}\``:`declare the return type of \`${s.name}\` as \`-> ${a}\`, or handle the error with \`match\``:t.name==="Result"&&r.kind==="Enum"&&r.name==="Option"?n=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\` or \`.unwrap()\``:t.name==="Option"&&r.kind==="Enum"&&r.name==="Result"?n=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${a}\``:n=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\``,_("E0327",`\`?\` on \`${i}\` cannot return from function \`${s.name}\`, which returns \`${p}\``,e.pos,1,n)}return t.name==="Result"&&this.unify(r.args[1],t.args[1],e.pos,`\`?\` returns the error from \`${i}\`; the error type must match the return type \`${x(r)}\``,1),T(t.args[0]??J())}checkArm(e,t,s,r,i){let a=e.pattern;if(a.enumName.name!==t)throw this.typeNames.get(a.enumName.name)===void 0?_("E0322",`cannot find enum \`${a.enumName.name}\``,a.enumName.pos,a.enumName.name.length):_("E0322",`pattern \`${a.enumName.name}::${a.variant.name}\` does not match an enum of type \`${t}\``,a.pos,a.enumName.name.length,`use \`${t}::...\` here`);let p=s.variants.find(h=>h.name===a.variant.name);if(!p)throw _("E0322",`enum \`${t}\` has no variant \`${a.variant.name}\``,a.variant.pos,a.variant.name.length,`variants of \`${t}\`: ${this.variantNames(t)}`);if(r.has(p.name))throw _("E0322",`variant \`${t}::${p.name}\` is already covered by an earlier arm`,a.pos,t.length);if(r.add(p.name),a.bindings.length!==p.fields.length){let h=p.fields.length;throw _("E0322",`pattern \`${t}::${p.name}\` needs ${h} ${h===1?"binding":"bindings"}, but ${a.bindings.length} ${a.bindings.length===1?"was":"were"} given`,a.pos,t.length,h===0?`write \`${t}::${p.name}\` without parentheses`:`write \`${t}::${p.name}(${p.fields.map((c,d)=>`x${d+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let h=0;h<a.bindings.length;h++){let c=a.bindings[h];if(c.name!=="_"){if(this.checkNoBuiltinName(c.name,c.pos,"a binding name"),a.bindings.slice(0,h).some(d=>d.name===c.name))throw _("E0315",`binding \`${c.name}\` is given more than once`,c.pos,c.name.length,"give each binding a different name");this.bind(c.name,{type:p.fields[h],mutable:!1})}}let n=this.checkExpr(e.body,T(i).kind==="Var"?void 0:i);this.scopes.pop(),this.unify(i,n,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,t){let s=t?T(t):null;if(s&&s.kind==="List"){let a=s.elem,p=T(a);for(let n=0;n<e.elems.length;n++){let h=e.elems[n],c=this.checkExpr(h,p.kind==="Var"||p.kind==="IntLit"?a:p);p=this.unify(a,c,h.pos,"all list elements must have the same type")}return re(p)}if(e.elems.length===0)throw _("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=e.elems[0],i=this.checkExpr(r);for(let a=1;a<e.elems.length;a++){let p=e.elems[a],n=this.checkExpr(p);i=this.unify(i,n,p.pos,"all list elements must have the same type")}return re(i)}checkIndex(e){let t=this.checkExpr(e.base),s=this.checkExpr(e.index,N);this.unify(N,s,e.index.pos,`a list index must be \`Int\`, found \`${x(s)}\``);let r=T(t);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let i=J();return this.constraints.push({kind:"indexRead",base:t,result:i,pos:e.index.pos}),i}throw r.kind==="Param"?_("E0323",`cannot index into a value of the type parameter \`${r.name}\``,e.base.pos,1,"indexing works on `List` values only"):_("E0323",`only a \`List\` can be indexed, found \`${x(r)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,t){if(e.args.length!==t)throw _("E0303",e.args.length===0?`\`${e.callee}\` needs ${t} ${t===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${t} ${t===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}methodNames(e){let t=this.methods.get(e);return t?[...t.keys()].map(s=>`\`${s}\``).join(", "):""}genericFnType(e,t){let s=new Map;return e.typeParams.forEach((r,i)=>s.set(r,t[i])),{kind:"Fn",params:e.params.map(r=>Z(r,s)),ret:Z(e.returnType,s)}}genericRefError(e,t,s){let r=e.typeParams.map(()=>"Int").join(", "),i=e.typeParams.map(a=>`${a} = Int`).join(", ");throw _("E0326",`generic function \`${e.name}\` needs explicit type arguments to be used as a value`,t,s,`add type arguments: write \`${e.name}::<${r}>\` (${i}), or give the value an expected function type and assign it with \`let f: fn(...) -> ... = ${e.name}\``)}checkMethodCall(e){let t=this.checkExpr(e.base),s=T(t),r=e.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let p=x(s),n=s.name==="Option",h=s.args[0]??J(),c=n?null:s.args[1]??J(),d=(f,m)=>{if(e.args.length!==f)throw _("E0303",`method \`${p}.${r}\` takes ${f} ${f===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,m)};if(r==="unwrap"||r==="expect"){if(d(r==="unwrap"?0:1,r==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message'),r==="expect"){let m=e.args[0],y=this.checkExpr(m,A);this.unify(A,y,m.pos,"the message of `expect` has type `String`")}return h}if(r==="unwrap_or"){d(1,`call \`${p}.unwrap_or(default)\``);let f=e.args[0],m=this.checkExpr(f,h);return this.unify(h,m,f.pos,`the fallback of \`${p}.unwrap_or\` has type \`${x(h)}\``),h}if(r==="is_some"||r==="is_none"){if(!n)throw _("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");return d(0,`call \`${p}.${r}()\` with no arguments`),z}if(r==="is_ok"||r==="is_err"){if(n)throw _("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,"use `is_some()`, `is_none()`, `unwrap_or(default)`, `map`, `and_then`, `ok_or` or `match` on Option values");return d(0,`call \`${p}.${r}()\` with no arguments`),z}if(r==="map"){d(1,`call \`${p}.map(function)\``);let f=J(),m={kind:"Fn",params:[h],ret:f},y=e.args[0],w=this.checkExpr(y,m);return this.unify(m,w,y.pos,`\`${p}.map\` needs a function from \`${x(h)}\` to a result type`),se(n?"Option":"Result",n?[f]:[f,c])}if(r==="map_err"){if(n)throw _("E0320",`\`${p}\` has no method \`map_err\``,e.method.pos,r.length,"Option has no error value; use `map`, `and_then`, `ok_or`, `unwrap_or`, `is_some`, `is_none` or `match`");d(1,`call \`${p}.map_err(function)\``);let f=J(),m={kind:"Fn",params:[c],ret:f},y=e.args[0],w=this.checkExpr(y,m);return this.unify(m,w,y.pos,`\`${p}.map_err\` needs a function from \`${x(c)}\` to a new error type`),se("Result",[h,f])}if(r==="and_then"){if(d(1,`call \`${p}.and_then(function)\``),n){let R=J(),C={kind:"Fn",params:[h],ret:se("Option",[R])},B=e.args[0],S=this.checkExpr(B,C);return this.unify(C,S,B.pos,`\`${p}.and_then\` needs a function from \`${x(h)}\` to \`Option<...>\``),se("Option",[R])}let f=J(),m={kind:"Fn",params:[h],ret:se("Result",[f,c])},y=e.args[0],w=this.checkExpr(y,m);return this.unify(m,w,y.pos,`\`${p}.and_then\` needs a function from \`${x(h)}\` to \`Result<..., ${x(c)}>\``),se("Result",[f,c])}if(r==="ok_or"){if(!n)throw _("E0320",`\`${p}\` has no method \`ok_or\``,e.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");d(1,`call \`${p}.ok_or(error)\``);let f=J(),m=e.args[0],y=this.checkExpr(m,f);this.unify(f,y,m.pos,"the error value of `ok_or` has one error type");let R=T(f).kind==="IntLit"?N:f;return se("Result",[h,R])}throw _("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,n?"methods of Option: unwrap(), expect(message), unwrap_or(default), map(f), and_then(f), ok_or(error), is_some(), is_none()":"methods of Result: unwrap(), expect(message), unwrap_or(default), map(f), map_err(f), and_then(f), is_ok(), is_err()")}if(s.kind==="List"&&(r==="map"||r==="filter"||r==="fold"))return this.checkListMethod(e,s);if(s.kind==="Map")return this.checkMapMethod(e,s);if(s.kind==="Set")return this.checkSetMethod(e,s);if(s.kind==="Var")throw _("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,e.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw _("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,e.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw _("E0320",`cannot call method \`${r}\` on a value of type \`${x(t)}\``,e.method.pos,r.length,"methods work on structs only");let i=this.methods.get(s.name)?.get(r);if(!i){let p=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`,n=this.lookupField(s.name,r);if(n!==null){let h=T(n);if(h.kind==="Fn"){if(e.args.length!==h.params.length)throw _("E0303",`this function field takes ${h.params.length} argument${h.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the field type is \`${x(n)}\``);for(let c=0;c<e.args.length;c++){let d=e.args[c],f=this.checkExpr(d,h.params[c]);this.unify(h.params[c],f,d.pos,`argument ${c+1} of function field \`${r}\` has type \`${x(h.params[c])}\``)}return this.fieldCalls.set(e,n),this.ctx&&this.exprOwners.set(e,this.ctx.sig),h.ret}throw _("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,`\`${r}\` is a field of type \`${x(n)}\`; call it with value.${r}() only when that type is a function`)}throw _("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,p)}this.methodCalls.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let a=i.params.length-1;if(e.args.length!==a)throw _("E0303",`method \`${s.name}.${r}\` takes ${a} ${a===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(${i.params.slice(1).map(x).join(", ")}) -> ${x(i.returnType)}\``);for(let p=0;p<e.args.length;p++){let n=e.args[p],h=i.params[p+1],c=this.checkExpr(n,h);this.unify(h,c,n.pos,`argument ${p+1} of method \`${r}\` has type \`${x(h)}\``)}return i.returnType}checkListMethod(e,t){let s=e.method.name,r=t.elem;if(s==="map"||s==="filter"){if(e.args.length!==1)throw _("E0303",`method \`List.${s}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,`call it as \`list.${s}(function)\``);let c=s==="map"?J():z,d={kind:"Fn",params:[r],ret:c},f=e.args[0],m=this.checkExpr(f,d);return this.unify(d,m,f.pos,s==="map"?`\`List.map\` needs a function from \`${x(r)}\` to a result type`:`\`List.filter\` needs a function \`fn(${x(r)}) -> Bool\``),s==="map"?re(c):re(r)}if(e.args.length!==2)throw _("E0303",`method \`List.fold\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,"call it as `list.fold(initial, function)`");let i=e.args[0],a=e.args[1],p=this.checkExpr(i),n={kind:"Fn",params:[p,r],ret:p},h=this.checkExpr(a,n);return this.unify(n,h,a.pos,`\`List.fold\` needs a function \`fn(${x(p)}, ${x(r)}) -> ${x(p)}\``),p}checkWebCallback(e,t,s,r){let i=this.checkExpr(e),a=T(i),p=t.length===0?"fn() -> Unit":`fn(${t.join(", ")}) -> Unit`;if(a.kind!=="Fn")throw _("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${x(i)}\``,e.pos,void 0,"pass a named function or a nested function with that signature");let n=a.params.length===t.length;if(n){for(let c=0;c<t.length;c++)if(T(a.params[c]).kind!==t[c]){n=!1;break}}let h=T(a.ret).kind;if(n&&h==="Var"&&(T(a.ret).instance=ee),!(n&&(h==="Unit"||h==="Var")))throw _("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${x(i)}\``,e.pos,void 0,`the expected type is \`${p}\``)}checkMapMethod(e,t){let s=e.method.name,r=t.key,i=t.value,a=()=>se("Option",[i]),n={insert:{args:[r,i],ret:()=>ee},get:{args:[r],ret:a},get_or:{args:[r,i],ret:()=>i},get_or_insert:{args:[r,i],ret:()=>i},update:{args:[r,i,{kind:"Fn",params:[i],ret:i}],ret:()=>i},remove:{args:[r],ret:a},contains:{args:[r],ret:()=>z},length:{args:[],ret:()=>N},is_empty:{args:[],ret:()=>z},clear:{args:[],ret:()=>ee},keys:{args:[],ret:()=>re(r)},values:{args:[],ret:()=>re(i)}}[s];if(!n)throw _("E0320",`\`${x(t)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Map: insert, get, get_or, get_or_insert, update, remove, contains, length, is_empty, clear, keys, values");if(e.args.length!==n.args.length){let h=n.args.length;throw _("E0303",`method \`Map.${s}\` takes ${h} ${h===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let h=0;h<e.args.length;h++){let c=e.args[h],d=n.args[h],f=this.checkExpr(c,d);this.unify(d,f,c.pos,`argument ${h+1} of \`Map.${s}\` has type \`${x(d)}\``)}return this.validateKeyType(r,e.method.pos,"Map"),n.ret()}checkSetMethod(e,t){let s=e.method.name,r=t.elem,a={add:{args:[r],ret:()=>ee},remove:{args:[r],ret:()=>z},contains:{args:[r],ret:()=>z},length:{args:[],ret:()=>N},clear:{args:[],ret:()=>ee},to_list:{args:[],ret:()=>re(r)}}[s];if(!a)throw _("E0320",`\`${x(t)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(e.args.length!==a.args.length){let p=a.args.length;throw _("E0303",`method \`Set.${s}\` takes ${p} ${p===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let p=0;p<e.args.length;p++){let n=e.args[p],h=a.args[p],c=this.checkExpr(n,h);this.unify(h,c,n.pos,`argument ${p+1} of \`Set.${s}\` has type \`${x(h)}\``)}return this.validateKeyType(r,e.method.pos,"Set"),a.ret()}checkCall(e,t){if(e.calleeExpr){let c=T(this.checkExpr(e.calleeExpr));if(c.kind!=="Fn")throw _("E0301",`this value of type \`${x(c)}\` is not a function and cannot be called`,e.calleeExpr.pos,void 0,"call a value whose type is `fn(...) -> T`");let d=c;if(e.args.length!==d.params.length)throw _("E0303",`this function takes ${d.params.length} argument${d.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,void 0,`the function type is \`${x(c)}\``);for(let f=0;f<e.args.length;f++){let m=this.checkExpr(e.args[f],d.params[f]);this.unify(d.params[f],m,e.args[f].pos,`argument ${f+1} of this function call has type \`${x(d.params[f])}\``)}return d.ret}if(bn.has(e.callee))return this.checkBuiltin(e,t);let s=Ut(e.callee);if(s!==null){let c=`math::${s}`;if(Object.prototype.hasOwnProperty.call(yn,s)){if(e.args.length!==0)throw _("E0303",`\`${c}\` is a constant and takes no arguments`,e.pos,c.length,`write \`${c}\` without parentheses`);return this.mathCalls.set(e,s),K}let d=ln[s],f=d.params.length;if(e.args.length!==f)throw _("E0303",`\`${c}\` takes ${f} ${f===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,`the signature is \`${c}(${d.params.map((m,y)=>`arg${y+1}: ${m==="Numeric"?"Int or Float":m}`).join(", ")}) -> ${d.ret==="Numeric"?"Int or Float":d.ret}\``);if(s==="abs"||s==="sign"){let m=e.args[0],y=this.checkExpr(m),w=T(y),R;if(w.kind==="Float")R=K;else if(w.kind==="Int"||w.kind==="IntLit")R=N;else throw _("E0301",`\`${c}\` needs an \`Int\` or a \`Float\`, found \`${x(y)}\``,m.pos,1);return this.mathCalls.set(e,s),R}if(s==="min"||s==="max"||s==="clamp"){let m=e.args[0],y=this.checkExpr(m),w=T(y),R=w.kind==="Float"?K:w.kind==="Int"||w.kind==="IntLit"?void 0:null;if(R===null)throw _("E0301",`\`${c}\` needs \`Int\` or \`Float\` values of the same type, found \`${x(y)}\``,m.pos,1);let C=w.kind==="Float"?K:N;for(let B=1;B<e.args.length;B++){let S=e.args[B],k=this.checkExpr(S,R??void 0),E=this.unify(y,k,S.pos,`\`${c}\` needs all arguments to have the same numeric type`);T(E).kind==="Float"&&(C=K)}return this.mathCalls.set(e,s),C}for(let m=0;m<e.args.length;m++){let y=e.args[m];this.unify(K,this.checkExpr(y,K),y.pos,`argument ${m+1} of \`${c}\` has type \`Float\``)}return this.mathCalls.set(e,s),K}let r=Jt(e.callee);if(r==="on"){let c="web::on";if(e.args.length!==3)throw _("E0303",`\`${c}\` takes 3 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,"the signature is `web::on(node, event, handler)`");let d=e.args[0],f=e.args[1],m=e.args[2];this.unify(De,this.checkExpr(d,De),d.pos,"argument 1 of `web::on` has type `Node`"),this.unify(A,this.checkExpr(f,A),f.pos,"argument 2 of `web::on` has type `String`");let y=this.checkExpr(m),w=T(y);if(w.kind==="String")return this.webCalls.set(e,"on"),ee;if(w.kind==="Fn"){let R=w.params.length===0||w.params.length===1&&T(w.params[0]).kind==="Node",C=T(w.ret).kind;if(R&&C==="Var"&&(T(w.ret).instance=ee),R&&(C==="Unit"||C==="Var"))return this.webCalls.set(e,"on_closure"),ee;throw _("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${x(y)}\``,m.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(A,y,m.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(e,"on"),ee}if(r==="fetch"){let c="web::fetch";if(e.args.length<3||e.args.length>4)throw _("E0303",`\`${c}\` takes 3 or 4 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let d=e.args[0];if(this.unify(A,this.checkExpr(d,A),d.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(e.args[1],["String"],c,"on_done"),this.checkWebCallback(e.args[2],["String"],c,"on_error"),e.args.length===4){let f=e.args[3];this.unify(N,this.checkExpr(f,N),f.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(e,"fetch"),ee}if(r==="set_timeout"||r==="set_interval"){let c=`web::${r}`;if(e.args.length!==2)throw _("E0303",`\`${c}\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,`the signature is \`${c}(delay_ms, callback) -> Int\``);let d=e.args[0];return this.unify(N,this.checkExpr(d,N),d.pos,`argument 1 of \`${c}\` has type \`Int\``),this.checkWebCallback(e.args[1],[],c,"timer"),this.webCalls.set(e,r),N}if(r==="paste_text"){let c="web::paste_text";if(e.args.length!==1)throw _("E0303",`\`${c}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,"the signature is `web::paste_text(callback)` where callback is `fn(String) -> Unit`");return this.checkWebCallback(e.args[0],["String"],c,"paste"),this.webCalls.set(e,"paste_text"),ee}if(r==="clear_timeout"||r==="clear_interval"){let c=`web::${r}`;if(e.args.length!==1)throw _("E0303",`\`${c}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,`the signature is \`${c}(id) -> Unit\``);let d=e.args[0];return this.unify(N,this.checkExpr(d,N),d.pos,`argument 1 of \`${c}\` has type \`Int\``),this.webCalls.set(e,r),ee}if(r==="ws_open"){let c="web::ws_open";if(e.args.length!==6)throw _("E0303",`\`${c}\` takes 6 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,"the signature is `web::ws_open(url, protocol, on_open, on_message, on_error, on_close) -> Int`");return this.unify(A,this.checkExpr(e.args[0],A),e.args[0].pos,`argument 1 of \`${c}\` has type \`String\``),this.unify(A,this.checkExpr(e.args[1],A),e.args[1].pos,`argument 2 of \`${c}\` has type \`String\``),this.checkWebCallback(e.args[2],[],c,"on_open"),this.checkWebCallback(e.args[3],["String"],c,"on_message"),this.checkWebCallback(e.args[4],["String"],c,"on_error"),this.checkWebCallback(e.args[5],["Int"],c,"on_close"),this.webCalls.set(e,r),N}if(r==="ws_send_binary"){let c="web::ws_send_binary";if(e.args.length!==2)throw _("E0303",`\`${c}\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,c.length,"the signature is `web::ws_send_binary(id, bytes) -> Bool`");return this.unify(N,this.checkExpr(e.args[0],N),e.args[0].pos,`argument 1 of \`${c}\` has type \`Int\``),this.unify(re(N),this.checkExpr(e.args[1]),e.args[1].pos,`argument 2 of \`${c}\` has type \`List<Int>\``),this.webCalls.set(e,r),z}if(r!==null){let c=Fe[r],d=`web::${r}`;if(e.args.length!==c.params.length){let f=c.params.length;throw _("E0303",`\`${d}\` takes ${f} ${f===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,d.length,`the signature is \`${d}(${c.params.join(", ")}) -> ${c.ret}\``)}for(let f=0;f<e.args.length;f++){let m=e.args[f],y=c.params[f],w=y==="Node"?De:y==="String"?A:y==="Int"?N:y==="Bool"?z:ee,R=this.checkExpr(m,w);this.unify(w,R,m.pos,`argument ${f+1} of \`${d}\` has type \`${y}\``)}return this.webCalls.set(e,r),c.ret==="Node"?De:c.ret==="String"?A:c.ret==="Int"?N:c.ret==="Bool"?z:ee}let i=Mt(e.callee);if(i!==null){let c=on[i],d=`io::${i}`;if(e.args.length!==c.params.length){let m=c.params.length;throw _("E0303",`\`${d}\` takes ${m} ${m===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,d.length,`the signature is \`${d}(${c.params.join(", ")}) -> ${c.ret}\``)}let f=m=>m==="String"?A:m==="Int"?N:m==="Bool"?z:m==="Unit"?ee:m==="Result<String, String>"?se("Result",[A,A]):m==="Result<Bool, String>"?se("Result",[z,A]):re(A);for(let m=0;m<e.args.length;m++){let y=e.args[m],w=c.params[m],R=f(w),C=this.checkExpr(y,R);this.unify(R,C,y.pos,`argument ${m+1} of \`${d}\` has type \`${w}\``)}return this.ioCalls.set(e,i),f(c.ret)}let a=zt(e.callee);if(a!==null){let c=Se[a],d=`net::${a}`;if(e.args.length!==c.params.length){let m=c.params.length;throw _("E0303",`\`${d}\` takes ${m} ${m===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,d.length,`the signature is \`${d}(${c.params.join(", ")}) -> ${c.ret}\``)}let f=m=>m==="String"?A:m==="Int"?N:m==="Bool"?z:m==="List<Int>"?re(N):m==="Result<Int, String>"?se("Result",[N,A]):m==="Result<String, String>"?se("Result",[A,A]):m==="Result<Bool, String>"?se("Result",[z,A]):m==="Result<List<Int>, String>"?se("Result",[re(N),A]):ee;for(let m=0;m<e.args.length;m++){let y=e.args[m],w=c.params[m],R=f(w),C=this.checkExpr(y,R);this.unify(R,C,y.pos,`argument ${m+1} of \`${d}\` has type \`${w}\``)}return f(c.ret)}let p=Dt(e.callee);if(p!==null){let c=Re[p],d=`crypto::${p}`;if(e.args.length!==c.params.length){let m=c.params.length;throw _("E0303",`\`${d}\` takes ${m} ${m===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,d.length,`the signature is \`${d}(${c.params.join(", ")}) -> ${c.ret}\``)}let f=m=>m==="Int"?N:m==="List<Int>"?re(N):m==="Result<List<Int>, String>"?se("Result",[re(N),A]):ee;for(let m=0;m<e.args.length;m++){let y=e.args[m],w=c.params[m],R=f(w),C=this.checkExpr(y,R);this.unify(R,C,y.pos,`argument ${m+1} of \`${d}\` has type \`${w}\``)}return f(c.ret)}let n=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!n){let c=this.lookup(e.callee)??this.lookupCapture(e.callee);if(c){let d=T(c.type);if(d.kind!=="Fn")throw _("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`\`${e.callee}\` is a variable of type \`${x(c.type)}\``);if(e.args.length!==d.params.length){let f=d.params.length;throw _("E0303",`function value \`${e.callee}\` takes ${f} ${f===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the type is \`${x(d)}\``)}this.valueCalls.set(e,c.type),this.ctx&&this.exprOwners.set(e,this.ctx.sig);for(let f=0;f<e.args.length;f++){let m=e.args[f],y=d.params[f],w=this.checkExpr(m,y);this.unify(y,w,m.pos,`argument ${f+1} of \`${e.callee}\` has type \`${x(y)}\``)}return d.ret}throw _("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}this.callTargets.set(e,n),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let h;if(e.typeArgs){if(n.typeParams.length===0)throw _("E0323",`function \`${n.name}\` does not take type arguments`,e.pos,e.callee.length);if(e.typeArgs.length!==n.typeParams.length)throw _("E0323",`generic function \`${n.name}\` needs ${n.typeParams.length} type argument${n.typeParams.length===1?"":"s"}, but ${e.typeArgs.length} ${e.typeArgs.length===1?"was":"were"} given`,e.pos,e.callee.length,`write \`${n.name}::<${n.typeParams.map(()=>"Int").join(", ")}>\``);let c=this.ctx?.sig.typeParams??[];h=e.typeArgs.map(d=>this.resolveTypeExpr(d,c)),this.callTypeArgs.set(e,h)}if(e.args.length!==n.params.length){let c=n.params.length,d=`${n.name}${n.typeParams.length?`<${n.typeParams.join(", ")}>`:""}(${n.params.map(x).join(", ")})`;throw _("E0303",`function \`${n.name}\` takes ${c} ${c===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${d}\``)}if(n.typeParams.length>0){let c=new Map;if(h)n.typeParams.forEach((f,m)=>c.set(f,h[m]));else for(let f of n.typeParams)c.set(f,J());for(let f=0;f<e.args.length;f++){let m=e.args[f],y=Z(n.params[f],c),w=this.checkExpr(m,y);this.unify(y,w,m.pos,`argument ${f+1} of \`${n.name}\` has type \`${x(y)}\``)}if(t&&!h){let f=T(t);f.kind!=="Var"&&f.kind!=="Error"&&n.typeParams.some(m=>T(c.get(m)).kind==="Var")&&this.unify(Z(n.returnType,c),t,e.pos,`the expected type is \`${x(f)}\``,e.callee.length)}for(let f of n.typeParams){let m=c.get(f);if(T(m).kind==="Var")throw _("E0323",`cannot infer type parameter \`${f}\` of \`${n.name}\``,e.calleePos,e.callee.length,`use \`${f}\` in a parameter type so it can be inferred from the arguments, or write \`${n.name}::<...>\` with explicit type arguments`)}h||this.callTypeArgs.set(e,n.typeParams.map(f=>c.get(f)));let d=J();return this.constraints.push({kind:"callReturn",result:d,sig:n,map:c,pos:e.pos}),d}for(let c=0;c<e.args.length;c++){let d=e.args[c],f=n.params[c],m=this.checkExpr(d,f);this.unify(f,m,d.pos,`argument ${c+1} of \`${n.name}\` has type \`${x(f)}\``)}return this.inferTensorCall(e,n.returnType),n.returnType}checkBuiltin(e,t){let s=e.callee;if(s==="panic"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n,A);return this.unify(A,h,n.pos,"the message of `panic` needs a `String`"),t??J()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1];this.unify(A,this.checkExpr(n,A),n.pos,`\`${s}\` needs a \`String\` as its first argument`);let c=s==="parse_int_or"?N:K;return this.unify(c,this.checkExpr(h,c),h.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),c}if(s==="print"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n);return this.constraints.push({kind:"print",arg:h,pos:n.pos}),ee}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n),c=s==="to_string"?"str":s;return this.constraints.push({kind:c,arg:h,pos:n.pos}),s==="len"||s==="int"?N:s==="float"?K:A}if(s==="assert"){if(e.args.length<1||e.args.length>2)throw _("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let n=e.args[0],h=this.checkExpr(n,z);if(this.unify(z,h,n.pos,`\`assert\` needs a \`Bool\`, found \`${x(h)}\``),e.args.length===2){let c=e.args[1],d=this.checkExpr(c,A);this.unify(A,d,c.pos,`the \`assert\` message needs a \`String\`, found \`${x(d)}\``)}return ee}if(s==="map"||s==="filter"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c);if(d.kind!=="List")throw _("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${x(c)}\``,n.pos,1,`call it as \`${s}(list, function)\``);let f=s==="map"?J():z,m={kind:"Fn",params:[d.elem],ret:f},y=this.checkExpr(h,m);return this.unify(m,y,h.pos,s==="map"?`\`map\` needs a function from \`${x(d.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${x(d.elem)}) -> Bool\``),s==="map"?re(f):re(d.elem)}if(s==="fold"){this.expectArgs(e,3);let n=e.args[0],h=e.args[1],c=e.args[2],d=this.checkExpr(n),f=T(d);if(f.kind!=="List")throw _("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${x(d)}\``,n.pos,1,"call it as `fold(list, initial, function)`");let m=this.checkExpr(h),y={kind:"Fn",params:[m,f.elem],ret:m},w=this.checkExpr(c,y);return this.unify(y,w,c.pos,`\`fold\` needs a function \`fn(${x(m)}, ${x(f.elem)}) -> ${x(m)}\``),m}if(s==="split"||s==="replace"){this.expectArgs(e,s==="split"?2:3);for(let n of e.args)this.unify(A,this.checkExpr(n,A),n.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?re(A):A}if(s==="join"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1];return this.unify(re(A),this.checkExpr(n,re(A)),n.pos,"`join` needs a `List<String>` as its first argument"),this.unify(A,this.checkExpr(h,A),h.pos,"the separator of `join` has type `String`"),A}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(e,1);let n=e.args[0];return this.unify(A,this.checkExpr(n,A),n.pos,`\`${s}\` needs a \`String\``),A}if(s==="starts_with"||s==="ends_with"){this.expectArgs(e,2);for(let n of e.args)this.unify(A,this.checkExpr(n,A),n.pos,`\`${s}\` needs \`String\` arguments`);return z}if(s==="parse_int"||s==="parse_float"){this.expectArgs(e,1);let n=e.args[0];return this.unify(A,this.checkExpr(n,A),n.pos,`\`${s}\` needs a \`String\``),se("Result",[s==="parse_int"?N:K,A])}if(s==="from_int"||s==="from_float"){this.expectArgs(e,1);let n=e.args[0],h=s==="from_int"?N:K;return this.unify(h,this.checkExpr(n,h),n.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),A}if(s==="from_codepoint"){this.expectArgs(e,1);let n=e.args[0];return this.unify(N,this.checkExpr(n,N),n.pos,"`from_codepoint` needs an `Int` code point"),A}if(s==="char_at"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1];return this.unify(A,this.checkExpr(n,A),n.pos,"`char_at` needs a `String` as its first argument"),this.unify(N,this.checkExpr(h,N),h.pos,"the index of `char_at` has type `Int`"),A}if(s==="byte_at"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1];return this.unify(A,this.checkExpr(n,A),n.pos,"`byte_at` needs a `String` as its first argument"),this.unify(N,this.checkExpr(h,N),h.pos,"the index of `byte_at` has type `Int`"),N}if(s==="contains"||s==="index_of"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c);if(d.kind==="String")return this.unify(A,this.checkExpr(h,A),h.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?z:N;if(d.kind==="List"){let f=this.checkExpr(h,d.elem);this.unify(d.elem,f,h.pos,`the list contains \`${x(d.elem)}\``);let m=T(d.elem);if(m.kind!=="Var"&&m.kind!=="IntLit"&&!Gt.has(m.kind))throw _("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${x(m)}\``,n.pos,1,"use `find` with a predicate for other element types");return s==="contains"?z:N}throw _("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${x(c)}\``,n.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(e,3);let n=e.args[0],h=e.args[1],c=e.args[2],d=this.checkExpr(n),f=T(d);if(f.kind==="String")return this.unify(N,this.checkExpr(h,N),h.pos,"the start of `slice` has type `Int`"),this.unify(N,this.checkExpr(c,N),c.pos,"the end of `slice` has type `Int`"),A;if(f.kind==="List")return this.unify(N,this.checkExpr(h,N),h.pos,"the start of `slice` has type `Int`"),this.unify(N,this.checkExpr(c,N),c.pos,"the end of `slice` has type `Int`"),d;throw _("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${x(d)}\``,n.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n),c=T(h);if(c.kind!=="List")throw _("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${x(h)}\``,n.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return c.elem;if(s==="sort"){let d=T(c.elem);if(d.kind!=="Var"&&d.kind!=="IntLit"&&!Gt.has(d.kind))throw _("E0324",`\`sort\` supports Int, Float and String elements, found \`${x(d)}\``,n.pos,1,"use `sort_by` with a comparator for other element types")}return h}if(s==="insert"){this.expectArgs(e,3);let n=e.args[0],h=e.args[1],c=e.args[2],d=this.checkExpr(n),f=T(d);if(f.kind!=="List")throw _("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${x(d)}\``,n.pos,1,"call it as `insert(list, index, value)`");this.unify(N,this.checkExpr(h,N),h.pos,"the index of `insert` has type `Int`");let m=this.checkExpr(c,f.elem);return this.unify(f.elem,m,c.pos,`the list contains \`${x(f.elem)}\``),ee}if(s==="remove_at"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c);if(d.kind!=="List")throw _("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${x(c)}\``,n.pos,1,"call it as `remove_at(list, index)`");return this.unify(N,this.checkExpr(h,N),h.pos,"the index of `remove_at` has type `Int`"),d.elem}if(s==="find"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c);if(d.kind!=="List")throw _("E0324",`\`find\` needs a \`List\` as its first argument, found \`${x(c)}\``,n.pos,1,"call it as `find(list, predicate)`");let f={kind:"Fn",params:[d.elem],ret:z},m=this.checkExpr(h,f);return this.unify(f,m,h.pos,`\`find\` needs a function \`fn(${x(d.elem)}) -> Bool\``),N}if(s==="sort_by"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c);if(d.kind!=="List")throw _("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${x(c)}\``,n.pos,1,"call it as `sort_by(list, less)`");let f={kind:"Fn",params:[d.elem,d.elem],ret:z},m=this.checkExpr(h,f);return this.unify(f,m,h.pos,`\`sort_by\` needs a comparator \`fn(${x(d.elem)}, ${x(d.elem)}) -> Bool\``),c}if(s==="abs"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n),c=T(h);if(c.kind==="Int"||c.kind==="IntLit")return N;if(c.kind==="Float")return K;throw _("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${x(h)}\``,n.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(e,1);let n=e.args[0];return this.unify(K,this.checkExpr(n,K),n.pos,`\`${s}\` needs a \`Float\``),K}if(s==="min"||s==="max"){this.expectArgs(e,2);let n=e.args[0],h=e.args[1],c=this.checkExpr(n),d=T(c),f=d.kind==="Float"?K:d.kind==="Int"||d.kind==="IntLit"?void 0:null;if(f===null)throw _("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${x(c)}\``,n.pos,1,"pass two numbers of the same type");let m=this.checkExpr(h,f??void 0),y=this.unify(c,m,h.pos,`\`${s}\` needs both arguments to have the same numeric type`),w=T(y);if(w.kind==="Float")return K;if(w.kind==="Int"||w.kind==="IntLit")return N;throw _("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${x(y)}\``,h.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(e,s==="pow"?2:1);for(let n of e.args)this.unify(K,this.checkExpr(n,K),n.pos,`\`${s}\` needs \`Float\` arguments`);return K}if(s==="random"){this.expectArgs(e,1);let n=e.args[0];return this.unify(N,this.checkExpr(n,N),n.pos,"`random` needs an `Int` seed"),K}if(s==="hash"){this.expectArgs(e,1);let n=e.args[0],h=this.checkExpr(n),c=T(h);if(c.kind==="Var"||c.kind==="Error")return N;if(c.kind==="Int"||c.kind==="IntLit"||c.kind==="Float"||c.kind==="Bool"||c.kind==="String"||c.kind==="List"||c.kind==="Map"||c.kind==="Set"||c.kind==="Tuple")return N;if(c.kind==="Struct"){if(this.methods.get(c.name)?.has("hash"))return N;throw _("E0324",`\`hash\` needs a hashable value; struct \`${c.name}\` has no \`hash\` method`,n.pos,1,`declare \`fn (k: ${c.name}) hash() -> Int\` and \`fn (k: ${c.name}) eq(other: ${c.name}) -> Bool\``)}throw c.kind==="Param"?_("E0324",`\`hash\` cannot hash the type parameter \`${c.name}\``,n.pos,1,"a generic function body cannot hash a type parameter"):_("E0324",`\`hash\` needs a hashable value, found \`${x(c)}\``,n.pos,1,"hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method")}if(s==="__time__now_ms"||s==="__time__now_secs")return this.expectArgs(e,0),N;if(s==="__time__sleep_ms"){this.expectArgs(e,1);let n=e.args[0];return this.unify(N,this.checkExpr(n,N),n.pos,"`time::sleep_ms` needs an `Int` number of milliseconds"),ee}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(e,2);let r=e.args[0],i=e.args[1],a=this.checkExpr(r),p=T(a);if(p.kind==="List"){let n=this.checkExpr(i,p.elem);return this.unify(p.elem,n,i.pos,`the list contains \`${x(p.elem)}\``),ee}if(p.kind==="Var"){let n=this.checkExpr(i);return this.constraints.push({kind:"push",list:a,value:n,pos:r.pos}),ee}throw p.kind==="Param"?_("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${p.name}\``,r.pos,1,"a generic function body can only push to a value typed `List<T>`"):_("E0324",`\`push\` needs a \`List\` as its first argument, found \`${x(p)}\``,r.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let t=[];for(let s of e.elems){if(s.kind!=="int")return null;t.push(Number(s.value))}return t}if(e.kind==="ident"){let t=this.lookup(e.name);if(t&&t.intList)return t.intList}return null}validateStaticShape(e,t,s){for(let r of e)if(r<=0)throw _("E0325",`tensor \`${t}\` shape mismatch: ${de(e)} has a non-positive dimension`,s,t.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,t){let s=e.callee;if(!s.startsWith(tn))return;let r=s.slice(tn.length),i=e.args;if((r==="zeros"||r==="ones"||r==="filled")&&i.length===1){let a=this.staticShapeList(i[0]);a&&(this.validateStaticShape(a,r,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="variable"&&i.length===3){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="from_list"&&i.length===2){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p&&!Qt(a,p))throw _("E0325",`tensor \`${r}\` shape mismatch: ${de(a)} and ${de(p)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");a?this.tensorShapes.set(e,a):p&&this.tensorShapes.set(e,p);return}if(r==="scale"&&i.length===2){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="matmul"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p){if(a.length!==2||p.length!==2)throw _("E0325",`tensor \`matmul\` shape mismatch: ${de(a)} and ${de(p)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(a[1]!==p[0])throw _("E0325",`tensor \`matmul\` shape mismatch: ${de(a)} and ${de(p)} (inner dimensions ${a[1]} and ${p[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[a[0],p[1]])}return}if(r==="transpose"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw _("E0325",`tensor \`transpose\` shape mismatch: ${de(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[a[1],a[0]])}return}if(r==="reshape"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeList(i[1]);if(p&&this.validateStaticShape(p,r,i[1].pos),a&&p){let n=nt(a),h=nt(p);if(n!==h)throw _("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${de(a)} (${n} elements) to ${de(p)} (${h} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}p&&this.tensorShapes.set(e,p);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&i.length===1){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="augment"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw _("E0325",`tensor \`augment\` shape mismatch: ${de(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[a[0],a[1]+1])}return}if((r==="sum"||r==="mean")&&i.length===1){this.staticShapeOf(i[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,t,s,r){if(t.kind!=="list")return;let i=nt(s);if(t.elems.length!==i)throw _("E0325",`tensor \`${e}\` shape mismatch: list has ${t.elems.length} elements and shape ${de(s)} needs ${i}`,r,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,t){let s=e.op,r=t!==void 0&&T(t).kind==="Float";if(s==="&&"||s==="||"){let n=this.checkExpr(e.left,z);this.unify(z,n,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${x(n)}\` on the left`);let h=this.checkExpr(e.right,z);return this.unify(z,h,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${x(h)}\` on the right`),z}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let n=this.checkExpr(e.left,r?K:void 0),h=this.checkExpr(e.right,r?K:void 0),c=Xt(n),d=Xt(h);if(c||d){if(s==="%")throw _("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(c&&d){let R=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",C=this.staticShapeOf(e.left),B=this.staticShapeOf(e.right);if(C&&B&&!Qt(C,B))throw _("E0325",`tensor \`${R}\` shape mismatch: ${de(C)} and ${de(B)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let S=this.unify(n,h,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,R),C?this.tensorShapes.set(e,C):B&&this.tensorShapes.set(e,B),S}if(s==="*"){if(c){let C=T(h);if(C.kind==="Float"||C.kind==="IntLit"){C.kind==="IntLit"&&this.unify(K,h,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let B=this.staticShapeOf(e.left);return B&&this.tensorShapes.set(e,B),n}throw _("E0307",`\`*\` between a Tensor and \`${x(h)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let R=T(n);if(R.kind==="Float"||R.kind==="IntLit"){R.kind==="IntLit"&&this.unify(K,n,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let C=this.staticShapeOf(e.right);return C&&this.tensorShapes.set(e,C),h}throw _("E0307",`\`*\` between \`${x(n)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let y=c?"left":"right";throw _("E0307",`\`${s}\` is not defined between a Tensor and \`${x(c?h:n)}\` on the ${y}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(K,n,e.left.pos),this.unify(K,h,e.right.pos));let f=this.unify(n,h,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${x(n)}\` and the right side is \`${x(h)}\``),m=T(f);if(m.kind==="Param")throw _("E0307",`\`${s}\` is not available for the type parameter \`${m.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:f,pos:e.opPos}),s==="%"?N:f}let i=this.checkExpr(e.left),a=this.checkExpr(e.right,i),p=this.unify(i,a,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${x(i)}\` and the right side is \`${x(a)}\``);return this.constraints.push({kind:"binary",op:s,operand:p,pos:e.opPos}),z}checkConstraint(e){switch(e.kind){case"binary":{let t=T(e.operand);if(t.kind==="Error")return;let s=x(t),r=e.op;if(t.kind==="Param")throw _("E0307",`\`${r}\` is not available for the type parameter \`${t.name}\``,e.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit"||r==="+"&&t.kind==="String")return;let i=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw _("E0307",`\`${r}\` is not defined for \`${s}\``,e.pos,r.length,i)}if(r==="%"){if(t.kind==="Int"||t.kind==="IntLit")return;throw _("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit")return;throw _("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit"||t.kind==="Bool"||t.kind==="String"||t.kind==="List"||t.kind==="Map"||t.kind==="Set"||t.kind==="Tuple")return;throw _("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${s}\``,e.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let t=T(e.operand);if(t.kind==="Param")throw _("E0307",`unary \`-\` is not available for the type parameter \`${t.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit"||t.kind==="Var"||t.kind==="Error")return;throw _("E0307",`unary \`-\` is not defined for \`${x(t)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let t=T(e.arg);if(t.kind==="Var"||t.kind==="Error"||t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit"||t.kind==="Bool"||t.kind==="String"||t.kind==="Tuple"&&this.isPrintableTuple(t))return;let s=t.kind==="Param"?`the type parameter \`${t.name}\``:`\`${x(t)}\``;throw _("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool, String and printable tuples")}case"len":{let t=T(e.arg);if(t.kind==="String"||t.kind==="List"||t.kind==="Var"||t.kind==="Error")return;throw t.kind==="Param"?_("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${t.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):_("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${x(t)}\``,e.pos,3)}case"str":{let t=T(e.arg);if(t.kind==="Int"||t.kind==="Float"||t.kind==="IntLit"||t.kind==="Bool"||t.kind==="String"||t.kind==="Var"||t.kind==="Error"||t.kind==="Tuple"&&this.isPrintableTuple(t))return;throw t.kind==="Param"?_("E0324",`\`str\` cannot convert the type parameter \`${t.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):_("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${x(t)}\``,e.pos,3)}case"int":{let t=T(e.arg);if(t.kind==="Float"||t.kind==="String"||t.kind==="Var"||t.kind==="Error")return;throw t.kind==="Param"?_("E0324",`\`int\` cannot convert the type parameter \`${t.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):_("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${x(t)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let t=T(e.arg);if(t.kind==="Int"||t.kind==="IntLit"||t.kind==="String"||t.kind==="Var"||t.kind==="Error")return;throw t.kind==="Param"?_("E0324",`\`float\` cannot convert the type parameter \`${t.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):_("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${x(t)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let t=T(e.list);if(t.kind==="List"){this.unify(t.elem,e.value,e.pos,`the list contains \`${x(t.elem)}\``);return}if(t.kind==="Var"||t.kind==="Error")return;throw _("E0324",`\`push\` needs a \`List\` as its first argument, found \`${x(t)}\``,e.pos,1)}case"varUnit":{if(T(e.type).kind==="Unit")throw _("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let t=T(e.sig.returnType);if(t.kind!=="Unit"&&t.kind!=="Error"&&!Nn(e.sig.decl.body))throw _("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${x(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let t=T(e.base);if(t.kind==="Error"||t.kind==="Var")return;if(t.kind==="Param")throw _("E0320",`cannot access field \`${e.field}\` on the type parameter \`${t.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(t.kind!=="Struct")throw _("E0320",`cannot access field \`${e.field}\` on a value of type \`${x(t)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(t.name,e.field);if(s===null)throw _("E0320",`struct \`${t.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${t.name}\`: ${this.fieldNames(t.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let t=T(e.base);if(t.kind==="Error"||t.kind==="Var")return;if(t.kind==="Param")throw _("E0320",`cannot assign to a field on the type parameter \`${t.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(t.kind!=="Struct")throw _("E0320",`cannot assign to a field: \`${x(t)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(t.name,e.field);if(s===null)throw _("E0320",`struct \`${t.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${t.name}\`: ${this.fieldNames(t.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${x(s)}\``);return}case"indexRead":{let t=T(e.base);if(t.kind==="Error"||t.kind==="Var")return;if(t.kind==="Param")throw _("E0323",`cannot index into a value of the type parameter \`${t.name}\``,e.pos,1,"indexing works on `List` values only");if(t.kind!=="List")throw _("E0323",`only a \`List\` can be indexed, found \`${x(t)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,t.elem,e.pos);return}case"callReturn":{let t=Z(e.sig.returnType,e.map);this.unify(e.result,t,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let r=this.program.items[0];throw _("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw _("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw _("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let t=T(e.returnType);t.kind==="Var"&&(t.instance=ee);let s=T(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw _("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${x(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function Nn(u){for(let e of u.stmts)if(Zt(e))return!0;return!1}function Zt(u){return u.kind==="return"?!0:u.kind==="if"&&u.else?"stmts"in u.else?Nn(u.then)&&Nn(u.else):Nn(u.then)&&Zt(u.else):!1}function Xt(u){let e=T(u);return e.kind==="Struct"&&Ft(e.name)}function Qt(u,e){if(u.length!==e.length)return!1;for(let t=0;t<u.length;t++)if(u[t]!==e[t])return!1;return!0}function de(u){return"["+u.join(", ")+"]"}function nt(u){let e=1;for(let t of u)e*=t;return e}function es(u){return u.startsWith("List<")}function te(u){return!u.startsWith("List<")||!u.endsWith(">")?null:u.slice(5,-1)}function Vs(u){let e=[],t=0,s=0;for(let r=0;r<u.length;r++){let i=u[r];i==="<"||i==="("?t++:i===">"||i===")"?t--:i===","&&t===0&&(e.push(u.slice(s,r)),s=r+1)}return e.push(u.slice(s)),e}function fe(u){return u.startsWith("Map<")&&u.endsWith(">")}function ve(u){return u.startsWith("Set<")&&u.endsWith(">")}function Be(u){if(!fe(u))return null;let e=Vs(u.slice(4,-1));return e.length!==2?null:{key:e[0],value:e[1]}}function un(u){return ve(u)?u.slice(4,-1):null}function ns(u){return u==="Int"?0:u==="Float"?1:u==="String"?2:3}function Ee(u){return u.startsWith("fn(")}function ze(u){if(!Ee(u))throw new Error(`internal error: ${u} is not a function type`);let e=(p,n)=>{let h=[],c=0,d=0;for(let f=0;f<p.length;f++){let m=p[f];m==="("||m==="<"?c++:m===")"||m===">"?c--:c===0&&p.startsWith(n,f)&&(h.push(p.slice(d,f)),f+=n.length-1,d=f+1)}return h.push(p.slice(d)),h},t=0,s=-1;for(let p=3;p<u.length;p++){let n=u[p];if(n==="("||n==="<")t++;else if(n===")"||n===">"){if(n===">"&&u[p-1]==="-")continue;if(n===")"&&t===0){s=p;break}t>0&&t--}}if(s<0||!u.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${u}`);let r=u.slice(3,s),i=r===""?[]:e(r,",").map(p=>p.trim()),a=u.slice(s+3).trim();return{params:i,ret:a}}function $(u){switch(u.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return u.type;case"call":return u.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return u.type;case"push":case"list_set":return"Unit"}}var g=127,v=126,X=124,ue=16,G=8,Ke=16,Ve=512,As={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",byte_at:"str_byte_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64","math.pow":"pow_f64","math.round":"round_f64","math.exp":"exp_f64","math.log":"log_f64","math.log10":"log10_f64","math.sin":"sin_f64","math.cos":"cos_f64","math.tan":"tan_f64","math.hypot":"hypot_f64",__time__now_ms:"time_now_ms",__time__now_secs:"time_now_secs"},st={str_split:{params:[g,g],results:[g]},str_join:{params:[g,g],results:[g]},str_trim:{params:[g],results:[g]},str_replace:{params:[g,g,g],results:[g]},str_contains:{params:[g,g],results:[g]},str_index_of:{params:[g,g],results:[v]},str_starts_with:{params:[g,g],results:[g]},str_ends_with:{params:[g,g],results:[g]},str_upper:{params:[g],results:[g]},str_lower:{params:[g],results:[g]},str_char_at:{params:[g,v],results:[g]},str_byte_at:{params:[g,v],results:[v]},from_codepoint:{params:[v],results:[g]},str_slice:{params:[g,v,v],results:[g]},list_index_of:{params:[g,v,g],results:[v]},list_sort:{params:[g,g],results:[g]},pow_f64:{params:[X,X],results:[X]},exp_f64:{params:[X],results:[X]},log_f64:{params:[X],results:[X]},log10_f64:{params:[X],results:[X]},sin_f64:{params:[X],results:[X]},cos_f64:{params:[X],results:[X]},tan_f64:{params:[X],results:[X]},hypot_f64:{params:[X,X],results:[X]},round_f64:{params:[X],results:[X]},random_f64:{params:[v],results:[X]},time_now_ms:{params:[],results:[v]},time_now_secs:{params:[],results:[v]},web_on_closure:{params:[v,g,g,g],results:[]},web_fetch:{params:[g,v,g,g],results:[]},web_set_timeout:{params:[v,g],results:[v]},web_set_interval:{params:[v,g],results:[v]},web_clear_timeout:{params:[v],results:[]},web_clear_interval:{params:[v],results:[]},web_paste_text:{params:[g],results:[]},web_ws_open:{params:[g,g,g,g,g,g],results:[v]},web_ws_send_binary:{params:[v,g],results:[g]},io_args:{params:[],results:[g]}},qs={Int:{name:"print_i64",params:[v],results:[]},Float:{name:"print_f64",params:[X],results:[]},Bool:{name:"print_bool",params:[g],results:[]},String:{name:"print_str",params:[g],results:[]}},oe=class{constructor(){P(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let t of e)this.byte(t)}uleb(e){let t=e;do{let s=t%128;t=Math.floor(t/128),t>0&&(s|=128),this.byte(s)}while(t>0)}sleb(e,t){let s=BigInt.asIntN(t,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}f64(e){let t=new ArrayBuffer(8);new DataView(t).setFloat64(0,e,!0);let s=new Uint8Array(t);for(let r of s)this.byte(r)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let t=new TextEncoder().encode(e);this.uleb(t.length);for(let s of t)this.byte(s)}vec(e){this.uleb(e.length);for(let t of e)this.raw(t)}},H=class{constructor(){P(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let t of e)this.byte(t)}uleb(e){let t=e;do{let s=t%128;t=Math.floor(t/128),t>0&&(s|=128),this.byte(s)}while(t>0)}sleb(e,t){let s=BigInt.asIntN(t,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},Fn=["alloc","free_raw","retain","drop_string","str_hash","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function M(u,e){let t=[],s=0;for(;s<u.length;){let a=u[s],p=1;for(;s+p<u.length&&u[s+p]===a;)p++;let n=new oe;n.uleb(p),n.byte(a),t.push(n.bytes),s+=p}let r=new oe;r.vec(t),r.raw(e.b),r.byte(11);let i=new oe;return i.uleb(r.bytes.length),i.raw(r.bytes),i.bytes}function Ms(u,e,t,s,r,i,a=!1){let p=[];{let n=new H;n.lget(0),n.i32(ue+7),n.op(106),n.i32(-8),n.op(113),n.lset(1),n.gget(2),n.lget(1),n.op(106),n.gset(2),a&&(n.gget(4),n.i64(1n),n.op(124),n.gset(4),n.gget(5),n.lget(1),n.op(173),n.op(124),n.gset(5)),n.lget(1),n.i32(3),n.op(118),n.lset(2),n.lget(2),n.i32(Ve-1),n.op(75),n.ifVoid(),n.i32(Ve-1),n.lset(2),n.end(),n.lget(2),n.lset(7),n.i32(0),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(7),n.i32(Ve),n.op(79),n.brIf(1),n.i32(Ke),n.lget(7),n.i32(2),n.op(116),n.op(106),n.load32(0),n.lset(8),n.i32(0),n.lset(3),n.blockVoid(),n.loopVoid(),n.lget(8),n.op(69),n.brIf(1),n.lget(8),n.load32(4),n.lget(1),n.op(79),n.ifVoid(),n.lget(8),n.lset(4),n.lget(3),n.op(69),n.ifVoid(),n.i32(Ke),n.lget(7),n.i32(2),n.op(116),n.op(106),n.lget(8),n.load32(12),n.store32(0),n.elseOp(),n.lget(3),n.lget(8),n.load32(12),n.store32(12),n.end(),n.br(4),n.end(),n.lget(8),n.lset(3),n.lget(8),n.load32(12),n.lset(8),n.br(0),n.end(),n.end(),n.lget(7),n.i32(1),n.op(106),n.lset(7),n.br(0),n.end(),n.end(),n.lget(4),n.op(69),n.ifVoid(),n.gget(0),n.lset(4),n.lget(4),n.lget(1),n.op(106),n.gset(0),n.gget(0),n.op(63,0),n.i32(16),n.op(116),n.op(75),n.ifVoid(),n.gget(0),n.op(63,0),n.i32(16),n.op(116),n.op(107),n.i32(65535),n.op(106),n.i32(16),n.op(118),n.op(64,0),n.op(26),n.end(),n.lget(4),n.i32(1),n.store32(0),n.lget(4),n.lget(1),n.store32(4),n.lget(4),n.i32(0),n.store32(8),n.lget(4),n.i32(0),n.store32(12),n.lget(4),n.i32(ue),n.op(106),n.op(15),n.end(),n.lget(4),n.load32(4),n.lget(1),n.op(107),n.lset(5),n.lget(5),n.i32(32),n.op(79),n.ifVoid(),n.lget(4),n.lget(1),n.store32(4),n.lget(4),n.lget(1),n.op(106),n.lset(6),n.lget(6),n.lget(5),n.store32(4),n.lget(6),n.i32(-1),n.store32(8),n.lget(5),n.i32(3),n.op(118),n.lset(7),n.lget(7),n.i32(Ve-1),n.op(75),n.ifVoid(),n.i32(Ve-1),n.lset(7),n.end(),n.lget(6),n.i32(Ke),n.lget(7),n.i32(2),n.op(116),n.op(106),n.load32(0),n.store32(12),n.i32(Ke),n.lget(7),n.i32(2),n.op(116),n.op(106),n.lget(6),n.store32(0),n.end(),n.lget(4),n.i32(1),n.store32(0),n.lget(4),n.i32(0),n.store32(8),n.lget(4),n.i32(0),n.store32(12),n.lget(4),n.i32(ue),n.op(106),p.push(M([g,g,g,g,g,g,g,g],n))}{let n=new H;n.lget(0),n.i32(ue),n.op(107),n.lset(1),n.lget(1),n.i32(-1),n.store32(8),n.lget(1),n.load32(4),n.i32(3),n.op(118),n.lset(2),n.lget(2),n.i32(Ve-1),n.op(75),n.ifVoid(),n.i32(Ve-1),n.lset(2),n.end(),n.lget(1),n.i32(Ke),n.lget(2),n.i32(2),n.op(116),n.op(106),n.load32(0),n.store32(12),n.i32(Ke),n.lget(2),n.i32(2),n.op(116),n.op(106),n.lget(1),n.store32(0),p.push(M([g,g],n))}{let n=new H;n.lget(0),n.op(69),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.lget(0),n.i32(ue),n.op(107),n.load32(0),n.lset(1),n.lget(1),n.i32(0),n.op(72),n.ifVoid(),n.lget(0),n.op(15),n.end(),n.lget(0),n.i32(ue),n.op(107),n.lget(1),n.i32(1),n.op(106),n.store32(0),n.lget(0),p.push(M([g],n))}{let n=new H;n.lget(0),n.op(69),n.ifVoid(),n.op(15),n.end(),n.lget(0),n.i32(ue),n.op(107),n.load32(0),n.lset(1),n.lget(1),n.i32(0),n.op(72),n.ifVoid(),n.op(15),n.end(),n.lget(1),n.i32(1),n.op(107),n.lset(1),n.lget(0),n.i32(ue),n.op(107),n.lget(1),n.store32(0),n.lget(1),n.op(69),n.ifVoid(),n.lget(0),n.call(u.free_raw),n.end(),p.push(M([g,g],n))}{let n=new H;n.lget(0),n.load32(0),n.op(173),n.lset(2),n.i64(0x14650fb0739d0383n),n.lset(3),n.i64(0n),n.lset(1),n.blockVoid(),n.loopVoid(),n.lget(1),n.lget(2),n.op(89),n.brIf(1),n.lget(3),n.lget(0),n.i32(4),n.op(106),n.lget(1),n.op(167),n.op(106),n.load8u(0),n.op(173),n.op(133),n.i64(0x100000001b3n),n.op(126),n.lset(3),n.lget(1),n.i64(1n),n.op(124),n.lset(1),n.br(0),n.end(),n.end(),n.lget(3),p.push(M([v,v,v],n))}{let n=new H;n.i32(0),n.lset(3),n.blockVoid(),n.loopVoid(),n.lget(3),n.lget(2),n.op(79),n.brIf(1),n.lget(0),n.lget(3),n.op(106),n.lget(1),n.lget(3),n.op(106),n.load8u(0),n.store8(0),n.lget(3),n.i32(1),n.op(106),n.lset(3),n.br(0),n.end(),n.end(),p.push(M([g],n))}{let n=new H;n.lget(0),n.load32(0),n.lset(2),n.lget(1),n.load32(0),n.lset(3),n.lget(2),n.lget(3),n.op(106),n.lset(5),a&&(n.gget(7),n.lget(5),n.op(173),n.op(124),n.gset(7)),n.lget(5),n.i32(5),n.op(106),n.call(u.alloc),n.lset(4),n.lget(4),n.i32(-8),n.op(106),n.i32(1),n.store32(0),n.lget(4),n.lget(5),n.store32(0),n.lget(4),n.i32(4),n.op(106),n.lget(0),n.i32(4),n.op(106),n.lget(2),n.call(u.memcpy),n.lget(4),n.i32(4),n.op(106),n.lget(2),n.op(106),n.lget(1),n.i32(4),n.op(106),n.lget(3),n.call(u.memcpy),n.lget(4),n.i32(4),n.op(106),n.lget(5),n.op(106),n.i32(0),n.store8(0),n.lget(4),p.push(M([g,g,g,g],n))}{let n=new H;n.lget(0),n.load32(0),n.lset(2),n.lget(1),n.load32(0),n.lset(3),n.lget(2),n.lget(3),n.op(71),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.i32(0),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(2),n.op(79),n.brIf(1),n.lget(0),n.lget(4),n.op(106),n.load8u(4),n.lget(1),n.lget(4),n.op(106),n.load8u(4),n.op(71),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.lget(4),n.i32(1),n.op(106),n.lset(4),n.br(0),n.end(),n.end(),n.i32(1),p.push(M([g,g,g],n))}{let n=new H;n.lget(0),n.i64(0n),n.op(83),n.lset(1),n.lget(1),n.ifResult(v),n.i64(0n),n.lget(0),n.op(125),n.op(5),n.lget(0),n.end(),n.lset(2),n.i32(1),n.lset(3),n.lget(2),n.lset(7),n.blockVoid(),n.loopVoid(),n.lget(7),n.i64(10n),n.op(90),n.op(69),n.brIf(1),n.lget(7),n.i64(10n),n.op(128),n.lset(7),n.lget(3),n.i32(1),n.op(106),n.lset(3),n.br(0),n.end(),n.end(),n.lget(3),n.lget(1),n.op(106),n.lset(5),n.lget(5),n.i32(5),n.op(106),n.call(u.alloc),n.lset(4),n.lget(4),n.i32(-8),n.op(106),n.i32(1),n.store32(0),n.lget(4),n.lget(5),n.store32(0),n.lget(5),n.i32(3),n.op(106),n.lset(6),n.lget(2),n.lset(7),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(6),n.op(106),n.lget(7),n.i64(10n),n.op(130),n.op(167),n.i32(48),n.op(106),n.store8(0),n.lget(7),n.i64(10n),n.op(128),n.lset(7),n.lget(6),n.i32(1),n.op(107),n.lset(6),n.lget(7),n.op(80),n.op(69),n.brIf(0),n.end(),n.end(),n.lget(1),n.ifVoid(),n.lget(4),n.i32(4),n.op(106),n.i32(45),n.store8(0),n.end(),n.lget(4),n.i32(4),n.op(106),n.lget(5),n.op(106),n.i32(0),n.store8(0),n.lget(4),p.push(M([g,v,g,g,g,g,v],n))}{let n=new H;n.lget(0),n.ifResult(g),n.i32(e),n.op(5),n.i32(t),n.end(),p.push(M([],n))}{let n=new H;n.i32(24),n.call(u.alloc),n.lset(1),n.lget(1),n.i32(-8),n.op(106),n.lget(0),n.store32(0),n.lget(1),n.i64(0n),n.store64(0),n.lget(1),n.i64(0n),n.store64(8),n.lget(1),n.i32(0),n.store32(16),n.lget(1),p.push(M([g],n))}{let n=new H;n.lget(0),n.load64(0),n.lset(2),n.lget(0),n.load64(8),n.lset(3),n.lget(2),n.lget(3),n.op(81),n.ifVoid(),n.lget(3),n.i64(0n),n.op(81),n.ifResult(v),n.i64(4n),n.elseOp(),n.lget(3),n.i64(2n),n.op(126),n.end(),n.lset(4),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.call(u.alloc),n.lset(5),n.lget(2),n.i64(0n),n.op(85),n.ifVoid(),n.lget(5),n.lget(0),n.load32(16),n.lget(2),n.i64(8n),n.op(126),n.op(167),n.call(u.memcpy),n.end(),n.lget(0),n.load32(16),n.op(69),n.op(69),n.ifVoid(),n.lget(0),n.load32(16),n.call(u.free_raw),n.end(),n.lget(0),n.lget(5),n.store32(16),n.lget(0),n.lget(4),n.store64(8),n.end(),n.lget(0),n.load32(16),n.lget(2),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(1),n.store64(0),n.lget(0),n.lget(2),n.i64(1n),n.op(124),n.store64(0),p.push(M([v,v,v,g],n))}{let n=new H;n.lget(0),n.load64(0),p.push(M([],n))}{let n=new H;n.lget(1),n.i64(0n),n.op(83),n.ifVoid(),n.op(0),n.end(),n.lget(1),n.lget(0),n.load64(0),n.op(89),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.load32(16),n.lget(1),n.i64(8n),n.op(126),n.op(167),n.op(106),p.push(M([],n))}{let n=new H;n.lget(0),n.load64(0),n.op(80),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.lget(0),n.load64(0),n.i64(1n),n.op(125),n.store64(0),n.lget(0),n.load32(16),n.lget(0),n.load64(0),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),p.push(M([],n))}{let n=new H;n.lget(1),n.i64(0n),n.op(83),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.load64(0),n.lset(3),n.lget(1),n.lget(3),n.op(85),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.i64(0n),n.call(u.list_push),n.lget(3),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(1),n.lget(4),n.op(83),n.op(69),n.brIf(1),n.lget(0),n.load32(16),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lset(5),n.lget(5),n.lget(5),n.i32(8),n.op(107),n.load64(0),n.store64(0),n.lget(4),n.i64(1n),n.op(125),n.lset(4),n.br(0),n.end(),n.end(),n.lget(0),n.load32(16),n.lget(1),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lset(5),n.lget(5),n.lget(2),n.store64(0),p.push(M([v,v,g],n))}{let n=new H;n.lget(1),n.i64(0n),n.op(83),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.load64(0),n.lset(3),n.lget(1),n.lget(3),n.op(89),n.ifVoid(),n.op(0),n.end(),n.lget(0),n.load32(16),n.lget(1),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lset(4),n.lget(4),n.load64(0),n.lset(2),n.lget(3),n.lget(1),n.op(125),n.i64(1n),n.op(125),n.i64(8n),n.op(126),n.op(167),n.i32(0),n.op(75),n.ifVoid(),n.lget(4),n.lget(4),n.i32(8),n.op(106),n.lget(3),n.lget(1),n.op(125),n.i64(1n),n.op(125),n.i64(8n),n.op(126),n.op(167),n.call(u.memcpy),n.end(),n.lget(0),n.lget(3),n.i64(1n),n.op(125),n.store64(0),n.lget(2),p.push(M([v,v,g],n))}{let n=new H;rs(n),n.lget(0),n.lget(0),n.load32(G),n.op(17),n.uleb(s),n.uleb(0),n.lget(0),n.call(u.free_raw),p.push(M([g],n))}{let n=new H;n.i32(96),n.call(u.alloc),n.lset(4);for(let h of[0,8,16,24,32,40,48,56,64,72,80,88])n.lget(4),n.i64(0n),n.store64(h);n.lget(4),n.i32(-8),n.op(106),n.lget(3),n.store32(0),n.lget(4),n.lget(0),n.store64(48),n.lget(4),n.lget(1),n.store32(80),n.lget(4),n.lget(2),n.store32(84),n.lget(4),p.push(M([g],n))}{let n=new H;n.lget(0),n.load64(48),n.i64(3n),n.op(81),n.ifVoid(),n.lget(1),n.op(167),n.lget(0),n.load32(80),n.op(17),n.uleb(r),n.uleb(0),n.op(15),n.end(),n.lget(0),n.load64(48),n.i64(2n),n.op(81),n.ifVoid(),n.lget(1),n.op(167),n.load32(0),n.op(173),n.lset(5),n.i64(0x14650fb0739d0383n),n.lset(2),n.i64(0n),n.lset(4),n.blockVoid(),n.loopVoid(),a&&(n.gget(9),n.i64(1n),n.op(124),n.gset(9)),n.lget(4),n.lget(5),n.op(89),n.brIf(1),n.lget(2),n.lget(1),n.op(167),n.i32(4),n.op(106),n.lget(4),n.op(167),n.op(106),n.load8u(0),n.op(173),n.op(133),n.i64(0x100000001b3n),n.op(126),n.lset(2),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.lget(2),n.op(15),n.end(),n.lget(1),n.lset(2),n.lget(0),n.load64(48),n.i64(1n),n.op(81),n.ifVoid(),n.lget(2),n.i64(-9223372036854775808n),n.op(81),n.ifVoid(),n.i64(0n),n.lset(2),n.end(),n.end(),n.lget(2),n.lget(2),n.i64(30n),n.op(136),n.op(133),n.lset(2),n.lget(2),n.i64(0xbf58476d1ce4e5b9n),n.op(126),n.lset(2),n.lget(2),n.lget(2),n.i64(27n),n.op(136),n.op(133),n.lset(2),n.lget(2),n.i64(0x94d049bb133111ebn),n.op(126),n.lset(2),n.lget(2),n.lget(2),n.i64(31n),n.op(136),n.op(133),n.lset(2),n.lget(2),p.push(M([v,v,v,v],n))}{let n=new H;a&&(n.gget(10),n.i64(1n),n.op(124),n.gset(10));let h=(c,d)=>{n.lget(0),n.load64(16),n.op(167),n.lget(c),d&&(n.i64(1n),n.op(125)),n.i64(8n),n.op(126),n.op(167),n.op(106)};n.lget(0),n.load64(40),n.i64(0n),n.op(81),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.lget(0),n.load64(40),n.i64(1n),n.op(125),n.lset(2),n.lget(0),n.lget(1),n.call(u.map_hash),n.lget(2),n.op(131),n.lset(3),n.blockVoid(),n.loopVoid(),a&&(n.gget(8),n.i64(1n),n.op(124),n.gset(8)),n.lget(0),n.load64(32),n.op(167),n.lget(3),n.op(167),n.i32(4),n.op(108),n.op(106),n.load32(0),n.op(173),n.lset(4),n.lget(4),n.i64(0n),n.op(81),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.lget(0),n.load64(48),n.i64(3n),n.op(81),n.ifResult(g),h(4,!0),n.load64(0),n.op(167),n.lget(1),n.op(167),n.lget(0),n.load32(84),n.op(17),n.uleb(i),n.uleb(0),n.elseOp(),n.lget(0),n.load64(48),n.i64(2n),n.op(81),n.ifResult(g),h(4,!0),n.load64(0),n.op(167),n.lget(1),n.op(167),n.call(u.eq),n.elseOp(),n.lget(0),n.load64(48),n.i64(1n),n.op(81),n.ifResult(g),h(4,!0),n.loadF64(0),n.lget(1),n.op(191),n.op(97),n.elseOp(),h(4,!0),n.load64(0),n.lget(1),n.op(81),n.end(),n.end(),n.end(),n.ifVoid(),n.lget(4),n.op(167),n.op(15),n.end(),n.lget(3),n.i64(1n),n.op(124),n.lget(2),n.op(131),n.lset(3),n.br(0),n.end(),n.end(),n.i32(0),p.push(M([v,v,v],n))}{let n=new H;n.lget(0),n.load64(40),n.i64(0n),n.op(81),n.lget(0),n.load64(0),n.i64(1n),n.op(124),n.lget(0),n.load64(40),n.i64(3n),n.op(126),n.i64(4n),n.op(127),n.op(85),n.op(114),n.ifVoid(),n.lget(0),n.load64(40),n.i64(0n),n.op(81),n.ifResult(v),n.i64(8n),n.elseOp(),n.lget(0),n.load64(40),n.i64(2n),n.op(126),n.end(),n.lset(1),n.lget(1),n.i64(4n),n.op(126),n.op(167),n.call(u.alloc),n.lset(2),n.i64(0n),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(1),n.op(89),n.brIf(1),n.lget(2),n.lget(4),n.op(167),n.i32(4),n.op(108),n.op(106),n.i32(0),n.store32(0),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.lget(1),n.i64(1n),n.op(125),n.lset(9),n.i64(0n),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(0),n.load64(0),n.op(89),n.brIf(1),n.lget(0),n.lget(0),n.load64(16),n.op(167),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.call(u.map_hash),n.lget(9),n.op(131),n.lset(8),n.blockVoid(),n.loopVoid(),n.lget(2),n.lget(8),n.op(167),n.i32(4),n.op(108),n.op(106),n.load32(0),n.op(69),n.ifVoid(),n.lget(2),n.lget(8),n.op(167),n.i32(4),n.op(108),n.op(106),n.lget(4),n.i64(1n),n.op(124),n.op(167),n.store32(0),n.br(2),n.elseOp(),n.lget(8),n.i64(1n),n.op(124),n.lget(9),n.op(131),n.lset(8),n.br(1),n.end(),n.end(),n.end(),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.lget(0),n.load64(32),n.op(167),n.lset(3),n.lget(3),n.ifVoid(),n.lget(3),n.call(u.free_raw),n.end(),n.lget(0),n.lget(2),n.op(173),n.store64(32),n.lget(0),n.lget(1),n.store64(40),a&&(n.lget(1),n.gget(11),n.op(85),n.ifVoid(),n.lget(1),n.gset(11),n.end()),n.end(),n.lget(0),n.load64(0),n.lget(0),n.load64(8),n.op(81),n.ifVoid(),n.lget(0),n.load64(8),n.i64(0n),n.op(81),n.ifResult(v),n.i64(4n),n.elseOp(),n.lget(0),n.load64(8),n.i64(2n),n.op(126),n.end(),n.lset(5),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.call(u.alloc),n.lset(6),n.lget(0),n.load64(16),n.op(167),n.lset(3),n.lget(3),n.ifVoid(),n.lget(6),n.lget(3),n.lget(0),n.load64(0),n.i64(8n),n.op(126),n.op(167),n.call(u.memcpy),n.lget(3),n.call(u.free_raw),n.end(),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.call(u.alloc),n.lset(7),n.lget(0),n.load64(24),n.op(167),n.lset(3),n.lget(3),n.ifVoid(),n.lget(7),n.lget(3),n.lget(0),n.load64(0),n.i64(8n),n.op(126),n.op(167),n.call(u.memcpy),n.lget(3),n.call(u.free_raw),n.end(),n.lget(0),n.lget(6),n.op(173),n.store64(16),n.lget(0),n.lget(7),n.op(173),n.store64(24),n.lget(0),n.lget(5),n.store64(8),n.end(),p.push(M([v,g,g,v,v,g,g,v,v],n))}{let n=new H;n.lget(0),n.call(u.map_grow),n.lget(0),n.lget(1),n.call(u.map_find),n.lset(4),n.lget(4),n.ifVoid(),n.lget(4),n.op(173),n.i64(1n),n.op(125),n.lset(5),n.lget(0),n.load64(24),n.op(167),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(8),n.lget(0),n.lget(8),n.store64(64),n.lget(0),n.load64(24),n.op(167),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(2),n.store64(0),n.i32(1),n.op(15),n.elseOp(),n.lget(0),n.load64(0),n.lset(5),n.lget(0),n.load64(16),n.op(167),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(1),n.store64(0),n.lget(0),n.load64(24),n.op(167),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(2),n.store64(0),n.lget(0),n.lget(5),n.i64(1n),n.op(124),n.store64(0),n.lget(0),n.load64(40),n.i64(1n),n.op(125),n.lset(7),n.lget(0),n.lget(1),n.call(u.map_hash),n.lget(7),n.op(131),n.lset(6),n.blockVoid(),n.loopVoid(),n.lget(0),n.load64(32),n.op(167),n.lget(6),n.op(167),n.i32(4),n.op(108),n.op(106),n.load32(0),n.op(69),n.ifVoid(),n.lget(0),n.load64(32),n.op(167),n.lget(6),n.op(167),n.i32(4),n.op(108),n.op(106),n.lget(5),n.i64(1n),n.op(124),n.op(167),n.store32(0),n.br(2),n.elseOp(),n.lget(6),n.i64(1n),n.op(124),n.lget(7),n.op(131),n.lset(6),n.br(1),n.end(),n.end(),n.end(),n.i32(0),n.op(15),n.end(),n.i32(0),p.push(M([v,g,v,v,v,v],n))}{let n=new H;n.lget(0),n.lget(1),n.call(u.map_find),n.lset(2),n.lget(2),n.ifVoid(),n.lget(2),n.op(173),n.i64(1n),n.op(125),n.lset(3),n.lget(0),n.load64(24),n.op(167),n.lget(3),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(4),n.lget(0),n.lget(4),n.store64(72),n.i32(1),n.op(15),n.end(),n.i32(0),p.push(M([g,v,v],n))}{let n=new H;n.lget(0),n.lget(1),n.call(u.map_find),n.lset(2),n.lget(2),n.op(69),n.ifVoid(),n.i32(0),n.op(15),n.end(),n.lget(2),n.op(173),n.i64(1n),n.op(125),n.lset(3),n.lget(0),n.load64(16),n.op(167),n.lget(3),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(7),n.lget(0),n.lget(7),n.store64(56),n.lget(0),n.load64(24),n.op(167),n.lget(3),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(7),n.lget(0),n.lget(7),n.store64(64),n.lget(3),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.i64(1n),n.op(124),n.lget(0),n.load64(0),n.op(89),n.brIf(1),n.lget(0),n.load64(16),n.op(167),n.lget(4),n.i64(1n),n.op(124),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(7),n.lget(0),n.load64(16),n.op(167),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(7),n.store64(0),n.lget(0),n.load64(24),n.op(167),n.lget(4),n.i64(1n),n.op(124),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(7),n.lget(0),n.load64(24),n.op(167),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.op(106),n.lget(7),n.store64(0),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.lget(0),n.lget(0),n.load64(0),n.i64(1n),n.op(125),n.store64(0),n.lget(0),n.load64(40),n.lset(8),n.lget(8),n.i64(0n),n.op(85),n.ifVoid(),n.lget(8),n.i64(1n),n.op(125),n.lset(6),n.i64(0n),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(8),n.op(89),n.brIf(1),n.lget(0),n.load64(32),n.op(167),n.lget(4),n.op(167),n.i32(4),n.op(108),n.op(106),n.i32(0),n.store32(0),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.i64(0n),n.lset(4),n.blockVoid(),n.loopVoid(),n.lget(4),n.lget(0),n.load64(0),n.op(89),n.brIf(1),n.lget(0),n.lget(0),n.load64(16),n.op(167),n.lget(4),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.call(u.map_hash),n.lget(6),n.op(131),n.lset(5),n.blockVoid(),n.loopVoid(),n.lget(0),n.load64(32),n.op(167),n.lget(5),n.op(167),n.i32(4),n.op(108),n.op(106),n.load32(0),n.op(69),n.ifVoid(),n.lget(0),n.load64(32),n.op(167),n.lget(5),n.op(167),n.i32(4),n.op(108),n.op(106),n.lget(4),n.i64(1n),n.op(124),n.op(167),n.store32(0),n.br(2),n.elseOp(),n.lget(5),n.i64(1n),n.op(124),n.lget(6),n.op(131),n.lset(5),n.br(1),n.end(),n.end(),n.end(),n.lget(4),n.i64(1n),n.op(124),n.lset(4),n.br(0),n.end(),n.end(),n.end(),n.i32(1),p.push(M([g,v,v,v,v,v,v],n))}{let n=new H;n.lget(0),n.load64(0),p.push(M([],n))}{let n=new H;n.i32(0),n.call(u.list_new),n.lset(3),n.lget(0),n.load64(0),n.lset(4),n.i64(0n),n.lset(5),n.blockVoid(),n.loopVoid(),n.lget(5),n.lget(4),n.op(89),n.brIf(1),n.lget(1),n.ifResult(v),n.lget(0),n.load64(24),n.elseOp(),n.lget(0),n.load64(16),n.end(),n.op(167),n.lget(5),n.i64(8n),n.op(126),n.op(167),n.op(106),n.load64(0),n.lset(6),n.lget(2),n.ifVoid(),n.lget(6),n.i64(0n),n.op(82),n.ifVoid(),n.lget(6),n.op(167),n.call(u.retain),n.op(173),n.lset(6),n.end(),n.end(),n.lget(3),n.lget(6),n.call(u.list_push),n.lget(5),n.i64(1n),n.op(124),n.lset(5),n.br(0),n.end(),n.end(),n.lget(3),p.push(M([g,v,v,v],n))}return p}function me(u,e){return e.structs.some(t=>t.name===u)}function ke(u,e){return e.enums.some(t=>t.name===u)}function he(u,e){return u==="String"||u.startsWith("List<")||fe(u)||ve(u)||me(u,e)||ke(u,e)||Ee(u)}function cn(u,e){switch(u){case"Int":return v;case"Float":return X;case"Bool":return g;case"String":return g;case"Unit":return null;default:return he(u,e)?g:null}}function Le(u,e){return u.structs.find(t=>t.name===e)??null}function We(u,e){return u.enums.find(t=>t.name===e)??null}function ss(u,e){let t=Le(u,e);if(!t)throw new Error(`internal error: unknown struct ${e}`);return Math.max(G,t.fields.length*G)}function xn(u,e,t){let s=Le(u,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.findIndex(i=>i.name===t);if(r<0)throw new Error(`internal error: unknown field ${e}.${t}`);return r*G}function js(u,e,t){let s=Le(u,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.find(i=>i.name===t);if(!r)throw new Error(`internal error: unknown field ${e}.${t}`);return r.type}function Bn(u,e){let t=We(u,e);if(!t)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...t.variants.map(r=>r.fields.length));return G*(1+s)}function vn(u,e){if(u==="Int"||u==="Float"||u==="Bool"||u==="Unit"||u==="String")return null;if(u.startsWith("List<")){let t=te(u);return t===null?`the Wasm back end does not support the type \`${u}\``:vn(t,e)}if(fe(u)){let t=Be(u);return t?vn(t.key,e)??vn(t.value,e):`the Wasm back end does not support the type \`${u}\``}if(ve(u)){let t=un(u);return t===null?`the Wasm back end does not support the type \`${u}\``:vn(t,e)}return me(u,e)||ke(u,e)||Ee(u)?null:`the Wasm back end does not support \`${u}\``}function Us(u){let e=(i,a)=>{throw _("E0401",a,i,1,"use only defined types; this is a compiler bug if it happens for checked code")},t=(i,a)=>{let p=vn(i,u);p&&e(a,p)},s=i=>{switch(i.kind){case"string":case"int":case"float":case"bool":return;case"var":t(i.type,i.pos);return;case"call":t(i.type,i.pos);for(let a of i.args)s(a);return;case"closure":t(i.fnType,i.pos),t(i.type,i.pos);for(let a of i.captures)t(a.type,i.pos),s(a.value);return;case"call_fn":t(i.fnType,i.pos),t(i.type,i.pos),s(i.callee);for(let a of i.args)s(a);return;case"map":case"filter":t(i.fnType,i.pos),t(i.elemType,i.pos),t(i.type,i.pos),i.kind==="map"&&t(i.outType,i.pos),s(i.list),s(i.fn);return;case"fold":t(i.fnType,i.pos),t(i.elemType,i.pos),t(i.accType,i.pos),t(i.type,i.pos),s(i.list),s(i.init),s(i.fn);return;case"print":t(i.argType,i.pos),s(i.arg);return;case"unary":t(i.type,i.pos),t(i.operandType,i.pos),s(i.operand);return;case"binary":t(i.type,i.pos),t(i.operandType,i.pos),s(i.left),s(i.right);return;case"builtin":if(i.name==="__time__sleep_ms")throw _("E0401","the `time::sleep_ms` function works only in native builds",i.pos,1,"build or run this program with the default native target (std/time::sleep_ms uses nanosleep; the Wasm backend supports now_ms, now_secs and the pure date helpers)");if(i.name.startsWith("__net__")){let a=i.name.slice(7);throw _("E0401",`the \`net::${a}\` function works only in native builds: TLS networking and std/net need the native target`,i.pos,1,"build or run this program with the default native target (std/net and std/tls_client use POSIX sockets; the Wasm backend has no TCP sockets, so `import std::net` compiles but calling it is refused)")}if(i.name.startsWith("__crypto__")){let a=i.name.slice(10);throw _("E0401",`the \`crypto::${a}\` function works only in native builds`,i.pos,1,"build or run this program with the default native target (crypto::random_bytes reads the operating system; the pure sha256, hmac_sha256, base64 and hex functions work on Wasm, so `import std::crypto` compiles there)")}t(i.type,i.pos);for(let a of i.argTypes)t(a,i.pos);for(let a of i.args)s(a);return;case"struct_lit":t(i.type,i.pos);for(let a of i.fields)t(a.type,i.pos),s(a.value);return;case"field":t(i.type,i.pos),s(i.base);return;case"variant":t(i.type,i.pos);for(let a of i.args)s(a);return;case"try":t(i.enumName,i.pos),t(i.type,i.pos),s(i.expr);return;case"match":t(i.scrutineeType,i.pos),t(i.type,i.pos),s(i.scrutinee);for(let a of i.arms){for(let p of a.bindings)t(p.type,i.pos);s(a.body)}return;case"list":t(i.type,i.pos),t(i.elemType,i.pos);for(let a of i.elems)s(a);return;case"index":t(i.baseType,i.pos),t(i.elemType,i.pos),t(i.type,i.pos),s(i.base),s(i.index);return;case"list_set":t($(i.list),i.pos),t(i.elemType,i.pos),s(i.list),s(i.index),s(i.value);return;case"if_expr":t(i.type,i.pos),s(i.cond),s(i.thenExpr),s(i.elseExpr);return;case"push":t($(i.list),i.pos),t(i.elemType,i.pos),s(i.list),s(i.value);return;case"collection":t(i.type,i.pos),t(i.keyType,i.pos),t(i.valueType,i.pos),i.base&&s(i.base);for(let a of i.args)s(a);return;case"web":t(i.type,i.pos);for(let a of i.args)s(a);return;case"io":if(i.op==="args"){t(i.type,i.pos);for(let a of i.args)s(a);return}throw _("E0401","the `io` module works only in native builds",i.pos,1,"build or run this program with the default native target (std/io reads files, stdin and environment variables; the Wasm backend supports only io::args)")}},r=i=>{for(let a of i.stmts)switch(a.kind){case"let":t(a.type,a.pos),s(a.init);break;case"assign":t(a.type,a.pos),s(a.value);break;case"field_assign":t(a.fieldType,a.pos),s(a.target),s(a.value);break;case"if":s(a.cond),r(a.then),a.else&&r(a.else);break;case"while":s(a.cond),r(a.body);break;case"for":t($(a.iterable),a.pos),s(a.iterable),r(a.body);break;case"return":t(a.valueType,a.pos),a.value&&s(a.value);break;case"expr":s(a.expr);break;default:break}};for(let i of u.functions){t(i.returnType,i.pos);for(let a of i.params)t(a.type,i.pos);r(i.body)}}var rt=class{constructor(e,t){P(this,"fn");P(this,"w",new oe);P(this,"locals",[]);P(this,"paramCount");P(this,"scopes",[]);P(this,"scopeVars",[]);P(this,"labels",[]);P(this,"ctx");P(this,"mod");this.fn=e;let r=(e.captures?.length??0)>0?1:0;this.paramCount=r+e.params.length,this.ctx=t,this.mod=t.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let i=0;i<e.params.length;i++)this.scopes[0].set(e.params[i].name,r+i);if(e.captures)for(let i=0;i<e.captures.length;i++){let a=e.captures[i],p=this.declareTemp(a.type);this.getLocal(0);let n=G*(2+i);a.type==="Int"?this.w.load64(n):a.type==="Float"?this.w.loadF64(n):this.w.load32(n),this.setLocal(p),this.scopes[0].set(a.name,p)}}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let t=cn(e,this.mod);if(t===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(t),s}bind(e,t){let s=cn(t,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${t}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,r),r}bindVar(e,t){let s=this.bind(e,t);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:t}),s}lookup(e){for(let t=this.scopes.length-1;t>=0;t--){let s=this.scopes[t].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let t=this.labels.length-1;t>=0;t--)if(this.labels[t].kind===e)return this.labels.length-1-t;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let t=this.labels.length-1;t>=0;t--)if(this.labels[t].kind===e)return this.labels[t].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}i32(e){this.op(65),this.w.sleb(BigInt(e),32)}i64(e){this.op(66),this.w.sleb(e,64)}brIf(e){this.op(13),this.w.uleb(e)}br(e){this.op(12),this.w.uleb(e)}ifResult(e){this.op(4,e)}elseOp(){this.op(5)}isHeap(e){return he(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(me(e,this.mod)||ke(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let t=e.length-1;t>=0;t--){let s=e[t];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let t=this.scopeVars.length-1;t>=e;t--)this.releaseVars(this.scopeVars[t])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let t of e.stmts)this.stmt(t);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let t=$(e.base);this.w.load32(xn(this.mod,t,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}stampKind(e,t){t&&(this.getLocal(e),this.op(65),this.w.sleb(-8n,32),this.op(106),this.op(65),this.w.sleb(BigInt(t),32),this.w.store32(0))}gcMaybe(){this.op(16),this.w.uleb(this.ctx.gcMaybeIndex())}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let t=$(e.base),s=xn(this.mod,t,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let t=$(e.base),s=xn(this.mod,t,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,t,s=!0){s&&(this.getLocal(t),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(t),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end()),this.getLocal(e),this.w.load32(16),this.getLocal(t),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let t=this.bindVar(e.name,e.type);this.setLocal(t);return}case"assign":{let t=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(t),this.dropTop(e.type),this.getLocal(s),this.setLocal(t)}else this.expr(e.value),this.setLocal(t);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let t=this.declareTemp(e.fieldType);this.setLocal(t),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(t),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let t=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:t}),this.op(3,64),this.labels.push({kind:"loop",boundary:t}),this.gcMaybe(),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let t=this.bindVar(`$for_list${this.locals.length}`,$(e.iterable));this.setLocal(t);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.gcMaybe(),this.getLocal(s),this.getLocal(t),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(t),this.getLocal(s),this.callHelper("list_at");let i=e.varType;this.isHeap(i)?(this.w.load32(0),this.cloneTop(i)):this.emitLoadAt(i);let a=this.bindVar(e.varName,e.varType);this.setLocal(a);for(let p of e.body.stmts)this.stmt(p);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let t=this.declareTemp(e.valueType);this.setLocal(t),this.releaseAllScopes(),this.getLocal(t),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let t=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){t=s;break}}if(t<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[t].boundary),this.op(12),this.w.uleb(this.labels.length-1-t);return}case"expr":{this.expr(e.expr),$(e.expr)!=="Unit"&&(this.isHeap($(e.expr))?this.dropTop($(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let t=e.op;if(t==="&&"){this.expr(e.left),this.op(4,g),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(t==="||"){this.expr(e.left),this.op(4,g,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(e.right);let i=this.declareTemp("String");if(this.setLocal(i),this.getLocal(r),this.getLocal(i),t==="+"){this.callHelper("concat");let a=this.declareTemp("String");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}if(t==="=="||t==="!="){this.callHelper("eq"),t==="!="&&this.op(69);let a=this.declareTemp("Bool");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}throw new Error(`internal error: Wasm binary operator ${t} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[t]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[t]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[t]);return}throw new Error(`internal error: Wasm binary operator ${t} on ${s}`)}match(e){this.expr(e.scrutinee);let t=this.declareTemp(e.scrutineeType);this.setLocal(t);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let r of e.arms){this.getLocal(t),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let a=0;a<r.bindings.length;a++){let p=r.bindings[a];if(p.name==="_")continue;this.getLocal(t);let n=G*(1+a);this.isHeap(p.type)?(this.w.load32(n),this.cloneTop(p.type)):(n!==0&&(this.op(65),this.w.sleb(BigInt(n),32),this.op(106)),this.emitLoadAt(p.type));let h=this.bindVar(p.name,p.type);this.setLocal(h)}let i=$(r.body);this.expr(r.body),s===null?(i!=="Unit"&&(this.isHeap(i)?this.dropTop(i):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(t),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(e){let t=e.name,s=e.args,r=e.argTypes,i=c=>{this.expr(s[c]);let d=this.declareTemp("String");return this.setLocal(d),d},a=c=>{this.expr(s[c]);let d=this.declareTemp("Int");return this.setLocal(d),d},p=c=>{this.expr(s[c]);let d=this.declareTemp("Float");return this.setLocal(d),d},n=c=>{this.getLocal(c),this.dropTop("String")},h=(c,d)=>{let f=[];for(let y=0;y<d;y++)f.push(i(y));for(let y of f)this.getLocal(y);this.callImport(c);let m=this.declareTemp(e.type);this.setLocal(m);for(let y=f.length-1;y>=0;y--)n(f[y]);this.getLocal(m)};if(t==="split")return h("str_split",2),!0;if(t==="join"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=i(1);this.getLocal(c),this.getLocal(d),this.callImport("str_join");let f=this.declareTemp("String");return this.setLocal(f),n(d),this.getLocal(c),this.dropTop(r[0]),this.getLocal(f),!0}if(t==="trim"||t==="upper"||t==="lower")return h(t==="trim"?"str_trim":t==="upper"?"str_upper":"str_lower",1),!0;if(t==="replace")return h("str_replace",3),!0;if(t==="starts_with"||t==="ends_with"){let c=i(0),d=i(1);this.getLocal(c),this.getLocal(d),this.callImport(t==="starts_with"?"str_starts_with":"str_ends_with");let f=this.declareTemp("Bool");return this.setLocal(f),n(d),n(c),this.getLocal(f),!0}if(t==="parse_int"||t==="parse_float"){let c=t==="parse_int",d=i(0);this.getLocal(d),this.callImport(c?"parse_i64_ok":"parse_f64_ok");let f=this.declareTemp("Bool");this.setLocal(f);let m=e.type;this.op(65),this.w.sleb(BigInt(Bn(this.mod,m)),32),this.callHelper("alloc");let y=this.declareTemp(m);return this.setLocal(y),this.stampKind(y,this.ctx.typeKind(m)),this.getLocal(y),this.getLocal(f),this.op(69),this.w.store32(0),this.getLocal(f),this.ifVoid(),this.getLocal(y),this.i32(G),this.op(106),this.getLocal(d),this.callImport(c?"parse_i64":"parse_f64"),c?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(y),this.i32(G),this.op(106),this.i32(this.ctx.literalPtr(c?"invalid integer":"invalid float")),this.w.store32(0),this.end(),n(d),this.getLocal(y),!0}if(t==="parse_int_or"||t==="parse_float_or"){let c=t==="parse_int_or",d=i(0);this.getLocal(d),this.callImport(c?"parse_i64_ok":"parse_f64_ok");let f=this.declareTemp("Bool");this.setLocal(f),this.getLocal(f),this.ifResult(c?v:X),this.getLocal(d),this.callImport(c?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let m=this.declareTemp(c?"Int":"Float");return this.setLocal(m),n(d),this.getLocal(m),!0}if(t==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(t==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(t==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(t==="char_at"){let c=i(0),d=a(1);this.getLocal(c),this.getLocal(d),this.callImport("str_char_at");let f=this.declareTemp("String");return this.setLocal(f),n(c),this.getLocal(f),!0}if(t==="byte_at"){let c=i(0),d=a(1);this.getLocal(c),this.getLocal(d),this.callImport("str_byte_at");let f=this.declareTemp("Int");return this.setLocal(f),n(c),this.getLocal(f),!0}if(t==="contains"||t==="index_of"){if(r[0]==="String"){let w=i(0),R=i(1);this.getLocal(w),this.getLocal(R),this.callImport(t==="contains"?"str_contains":"str_index_of");let C=t==="contains"?"Bool":"Int",B=this.declareTemp(C);return this.setLocal(B),n(R),n(w),this.getLocal(B),!0}this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]);this.expr(s[1]);let f=this.declareTemp(d);this.setLocal(f),this.getLocal(c),this.getLocal(f),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173);let m=d==="Int"||d==="IntLit"?0:d==="Float"?1:d==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(m),32),this.callImport("list_index_of");let y=this.declareTemp("Int");return this.setLocal(y),this.isHeap(d)&&(this.getLocal(f),this.dropTop(d)),this.getLocal(c),this.dropTop(r[0]),t==="index_of"?(this.getLocal(y),!0):(this.getLocal(y),this.i64(0n),this.op(89),!0)}if(t==="slice"){if(r[0]==="String"){let C=i(0),B=a(1),S=a(2);this.getLocal(C),this.getLocal(B),this.getLocal(S),this.callImport("str_slice");let k=this.declareTemp("String");return this.setLocal(k),n(C),this.getLocal(k),!0}this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]),f=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[1]),this.setLocal(f);let m=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[2]),this.setLocal(m),this.getLocal(f),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(f),this.end(),this.getLocal(m),this.getLocal(c),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(c),this.callHelper("list_len"),this.setLocal(m),this.end(),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let y=this.declareTemp(r[0]);this.setLocal(y);let w=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(f),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(m),this.op(89),this.brIf(1);let R=this.emitLoadListElem(c,w,d);return this.emitPushListElem(y,R,d),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(r[0]),this.getLocal(y),!0}if(t==="pop"||t==="insert"||t==="remove_at"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]);if(t==="pop")this.getLocal(c),this.callHelper("list_pop");else{let m=a(1);if(t==="remove_at")this.getLocal(c),this.getLocal(m),this.callHelper("list_remove");else{this.expr(s[2]);let y=this.declareTemp(d);return this.setLocal(y),this.getLocal(c),this.getLocal(m),this.getLocal(y),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173),this.callHelper("list_insert"),this.getLocal(c),this.dropTop(r[0]),!0}}d==="Float"?this.op(191):(d==="Bool"||this.isHeap(d))&&this.op(167);let f=this.declareTemp(d);return this.setLocal(f),this.getLocal(c),this.dropTop(r[0]),this.getLocal(f),!0}if(t==="reverse"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let f=this.declareTemp(r[0]);this.setLocal(f);let m=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(c),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(m),this.blockVoid(),this.loopVoid(),this.getLocal(m),this.i64(0n),this.op(83),this.brIf(1);let y=this.emitLoadListElem(c,m,d);return this.emitPushListElem(f,y,d),this.getLocal(m),this.i64(1n),this.op(125),this.setLocal(m),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(r[0]),this.getLocal(f),!0}if(t==="sort"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]),f=d==="Int"||d==="IntLit"?0:d==="Float"?1:2;this.getLocal(c),this.op(65),this.w.sleb(BigInt(f),32),this.callImport("list_sort");let m=this.declareTemp(r[0]);return this.setLocal(m),this.getLocal(c),this.dropTop(r[0]),this.getLocal(m),!0}if(t==="find"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]);this.expr(s[1]);let f=r[1],m=this.declareTemp(f);this.setLocal(m);let y=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(-1n),this.setLocal(y);let w=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let R=this.emitLoadListElem(c,w,d);this.callClosure(m,f,[{idx:R,type:d}]);let C=this.declareTemp("Bool");return this.setLocal(C),this.isHeap(d)&&(this.getLocal(R),this.dropTop(d)),this.getLocal(C),this.ifVoid(),this.getLocal(w),this.setLocal(y),this.br(2),this.end(),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end(),this.getLocal(m),this.dropTop(f),this.getLocal(c),this.dropTop(r[0]),this.getLocal(y),!0}if(t==="sort_by"){this.expr(s[0]);let c=this.declareTemp(r[0]);this.setLocal(c);let d=te(r[0]);this.expr(s[1]);let f=r[1],m=this.declareTemp(f);this.setLocal(m),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let y=this.declareTemp(r[0]);this.setLocal(y);let w=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let R=this.emitLoadListElem(c,w,d);this.emitPushListElem(y,R,d),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end();let C=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(y),this.callHelper("list_len"),this.setLocal(C);let B=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let S=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let k=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let E=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let q=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let O=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let Q=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let D=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let U=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let V=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let ne=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let Ae=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let we=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let ae=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let In=this.declareTemp("Bool"),Te=we,Ce=ae;d==="Float"?(Te=this.declareTemp("Float"),Ce=this.declareTemp("Float")):(d==="Bool"||this.isHeap(d))&&(Te=this.declareTemp(d),Ce=this.declareTemp(d));let qe=(Y,ce,Rn)=>{this.getLocal(Rn),this.getLocal(ce),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(Ae),this.getLocal(Ae),this.getLocal(Y),this.w.load64(0),this.w.store64(0)},Me=(Y,ce)=>{this.getLocal(B),this.getLocal(Y),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(ce)};return this.getLocal(C),this.i64(1n),this.op(85),this.ifVoid(),this.getLocal(y),this.w.load32(16),this.setLocal(B),this.getLocal(C),this.i64(8n),this.op(126),this.op(167),this.callHelper("alloc"),this.setLocal(S),this.i64(1n),this.setLocal(k),this.blockVoid(),this.loopVoid(),this.getLocal(k),this.getLocal(C),this.op(89),this.brIf(1),this.i64(0n),this.setLocal(E),this.blockVoid(),this.loopVoid(),this.getLocal(E),this.getLocal(C),this.op(89),this.brIf(1),this.getLocal(E),this.getLocal(k),this.op(124),this.setLocal(q),this.getLocal(q),this.getLocal(C),this.op(85),this.ifVoid(),this.getLocal(C),this.setLocal(q),this.end(),this.getLocal(E),this.getLocal(k),this.getLocal(k),this.op(124),this.op(124),this.setLocal(O),this.getLocal(O),this.getLocal(C),this.op(85),this.ifVoid(),this.getLocal(C),this.setLocal(O),this.end(),this.getLocal(E),this.setLocal(Q),this.getLocal(q),this.setLocal(D),this.getLocal(E),this.setLocal(U),this.blockVoid(),this.loopVoid(),this.getLocal(Q),this.getLocal(q),this.op(89),this.brIf(1),this.getLocal(D),this.getLocal(O),this.op(89),this.brIf(1),Me(Q,V),Me(D,ne),this.getLocal(V),this.w.load64(0),this.setLocal(we),this.getLocal(ne),this.w.load64(0),this.setLocal(ae),d==="Float"?(this.getLocal(we),this.op(191),this.setLocal(Te),this.getLocal(ae),this.op(191),this.setLocal(Ce)):d==="Bool"||this.isHeap(d)?(this.getLocal(we),this.op(167),this.setLocal(Te),this.getLocal(ae),this.op(167),this.setLocal(Ce)):(this.getLocal(we),this.setLocal(Te),this.getLocal(ae),this.setLocal(Ce)),this.callClosure(m,f,[{idx:Ce,type:d},{idx:Te,type:d}]),this.setLocal(In),this.getLocal(In),this.ifVoid(),qe(ne,U,S),this.getLocal(D),this.i64(1n),this.op(124),this.setLocal(D),this.elseOp(),qe(V,U,S),this.getLocal(Q),this.i64(1n),this.op(124),this.setLocal(Q),this.end(),this.getLocal(U),this.i64(1n),this.op(124),this.setLocal(U),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(Q),this.getLocal(q),this.op(89),this.brIf(1),Me(Q,V),qe(V,U,S),this.getLocal(Q),this.i64(1n),this.op(124),this.setLocal(Q),this.getLocal(U),this.i64(1n),this.op(124),this.setLocal(U),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(D),this.getLocal(O),this.op(89),this.brIf(1),Me(D,ne),qe(ne,U,S),this.getLocal(D),this.i64(1n),this.op(124),this.setLocal(D),this.getLocal(U),this.i64(1n),this.op(124),this.setLocal(U),this.br(0),this.end(),this.end(),this.getLocal(E),this.getLocal(k),this.getLocal(k),this.op(124),this.op(124),this.setLocal(E),this.br(0),this.end(),this.end(),this.getLocal(B),this.getLocal(S),this.getLocal(C),this.i64(8n),this.op(126),this.op(167),this.callHelper("memcpy"),this.getLocal(k),this.i64(2n),this.op(126),this.setLocal(k),this.br(0),this.end(),this.end(),this.getLocal(S),this.callHelper("free_raw"),this.end(),this.getLocal(m),this.dropTop(f),this.getLocal(c),this.dropTop(r[0]),this.getLocal(y),!0}if(t.startsWith("math.")){let c=t.slice(5);if(c==="sqrt"||c==="floor"||c==="ceil"||c==="trunc")return this.expr(s[0]),this.op(c==="sqrt"?159:c==="floor"?156:c==="ceil"?155:157),!0;if(c==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(c==="pow"||c==="hypot"||c==="exp"||c==="log"||c==="log10"||c==="sin"||c==="cos"||c==="tan"){let d=p(0);if(c==="pow"||c==="hypot"){let f=p(1);this.getLocal(d),this.getLocal(f)}else this.getLocal(d);return this.callImport(`${c}_f64`),!0}if(c==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let d=this.declareTemp("Int");this.setLocal(d),this.getLocal(d),this.i64(0n),this.op(83),this.ifResult(v),this.i64(0n),this.getLocal(d),this.op(125),this.elseOp(),this.getLocal(d),this.end()}return!0}if(c==="min"||c==="max"){let d=r[0]==="Float"?"Float":"Int",f=d==="Float"?p(0):a(0),m=d==="Float"?p(1):a(1);return this.getLocal(f),this.getLocal(m),this.getLocal(f),this.getLocal(m),d==="Float"?this.op(c==="min"?99:100):this.op(c==="min"?83:85),this.op(27),!0}if(c==="clamp"){let d=r[0]==="Float"?"Float":"Int",f=d==="Float"?p(0):a(0),m=d==="Float"?p(1):a(1),y=d==="Float"?p(2):a(2),w=d==="Float"?X:v;return this.getLocal(f),this.getLocal(m),this.op(d==="Float"?99:83),this.ifResult(w),this.getLocal(m),this.elseOp(),this.getLocal(f),this.getLocal(y),this.op(d==="Float"?100:85),this.ifResult(w),this.getLocal(y),this.elseOp(),this.getLocal(f),this.end(),this.end(),!0}if(c==="sign"){if(r[0]==="Float"){this.expr(s[0]);let d=this.declareTemp("Float");this.setLocal(d),this.getLocal(d),this.op(68),this.w.f64(0),this.op(99),this.ifResult(X),this.op(68),this.w.f64(-1),this.elseOp(),this.getLocal(d),this.op(68),this.w.f64(0),this.op(100),this.ifResult(X),this.op(68),this.w.f64(1),this.elseOp(),this.op(68),this.w.f64(0),this.end(),this.end()}else{this.expr(s[0]);let d=this.declareTemp("Int");this.setLocal(d),this.getLocal(d),this.i64(0n),this.op(83),this.ifResult(v),this.i64(-1n),this.elseOp(),this.getLocal(d),this.i64(0n),this.op(85),this.ifResult(v),this.i64(1n),this.elseOp(),this.i64(0n),this.end(),this.end()}return!0}return!1}if(t==="__time__now_ms"||t==="__time__now_secs")return this.callImport(t==="__time__now_ms"?"time_now_ms":"time_now_secs"),!0;if(t==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let c=this.declareTemp("Int");this.setLocal(c),this.getLocal(c),this.i64(0n),this.op(83),this.ifResult(v),this.i64(0n),this.getLocal(c),this.op(125),this.elseOp(),this.getLocal(c),this.end()}return!0}if(t==="floor"||t==="ceil")return this.expr(s[0]),this.op(t==="floor"?156:155),!0;if(t==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(t==="min"||t==="max"){let c=r[0]==="Float"?"Float":"Int",d=c==="Float"?p(0):a(0),f=c==="Float"?p(1):a(1);return this.getLocal(d),this.getLocal(f),this.getLocal(d),this.getLocal(f),c==="Float"?this.op(t==="min"?99:100):this.op(t==="min"?83:85),this.op(27),!0}if(t==="pow"){let c=p(0),d=p(1);return this.getLocal(c),this.getLocal(d),this.callImport("pow_f64"),!0}return t==="sqrt"?(this.expr(s[0]),this.op(159),!0):t==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(e){if(e.name==="panic"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(e.name==="eq"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),this.expr(e.args[1]);let i=this.declareTemp(s);this.setLocal(i),this.getLocal(r),this.getLocal(i),s==="Int"?this.op(81):s==="Float"?this.op(97):s==="Bool"?this.op(70):s==="String"?this.callHelper("eq"):s==="Unit"?this.i32(1):(this.op(16),this.w.uleb(this.ctx.eqIndex(s)));let a=this.declareTemp("Bool");this.setLocal(a),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s),this.getLocal(i),this.dropTop(s)),this.getLocal(a);return}if(e.name==="hash"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),s==="Int"?this.getLocal(r):s==="Float"?(this.getLocal(r),this.op(189)):s==="Bool"?(this.getLocal(r),this.op(173)):s==="String"?(this.getLocal(r),this.callHelper("str_hash")):s==="Unit"?this.i64(0n):(this.getLocal(r),this.op(16),this.w.uleb(this.ctx.hashIndex(s)));let i=this.declareTemp("Int");this.setLocal(i),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s)),this.getLocal(i);return}if(this.extendedBuiltin(e))return;let t=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){let s=this.isBorrowableBase(e.args[0]);s?this.emitBorrowedHeapPtr(e.args[0]):this.expr(e.args[0]);let r=this.declareTemp(t);this.setLocal(r),this.getLocal(r),t==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),s||(this.getLocal(r),this.dropTop(t)),this.getLocal(i);return}if(e.name==="str"){if(t==="String"){this.expr(e.args[0]);return}if(t==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(t==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(t==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${t}`)}if(e.name==="float"){if(t==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(t==="String"){this.expr(e.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}callClosure(e,t,s){this.getLocal(e);for(let r of s)this.getLocal(r.idx);this.getLocal(e),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(t)),this.w.uleb(0)}inlineNamedClosure(e){return e.kind!=="closure"||e.captures.length>0||(this.mod.functions.find(s=>s.name===e.fnName)?.captures?.length??0)>0||this.ctx.closureDirect(e.fnName)===null?null:e}callNamedClosure(e,t){let s=this.ctx.closureDirect(e);if(s===null)throw new Error(`internal error: no direct closure wrapper for ${e}`);this.op(65),this.w.sleb(0n,32);for(let r of t)this.getLocal(r.idx);this.op(16),this.w.uleb(s)}emitLoadListElem(e,t,s){this.getLocal(e),this.getLocal(t),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(r);let i=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(i),i}emitPushListElem(e,t,s){this.getLocal(e),this.getLocal(t),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(e){this.expr(e.list);let t=this.declareTemp($(e.list));this.setLocal(t);let s=-1;e.kind==="fold"&&(s=this.declareTemp(e.accType),this.expr(e.init),this.setLocal(s)),this.expr(e.fn);let r=this.declareTemp(e.fnType);if(this.setLocal(r),e.kind==="map"||e.kind==="filter"){this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);let h=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(h),this.blockVoid(),this.loopVoid(),this.getLocal(h),this.getLocal(t),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let c=this.emitLoadListElem(t,h,e.elemType);if(this.callClosure(r,e.fnType,[{idx:c,type:e.elemType}]),e.kind==="map"){let d=this.declareTemp(e.outType);this.setLocal(d),this.isHeap(e.elemType)&&(this.getLocal(c),this.dropTop(e.elemType)),this.emitPushListElem(n,d,e.outType)}else{let d=this.declareTemp("Bool");this.setLocal(d),this.getLocal(d),this.ifVoid(),this.emitPushListElem(n,c,e.elemType),this.isHeap(e.elemType)&&(this.op(5),this.getLocal(c),this.dropTop(e.elemType)),this.end()}this.getLocal(h),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(h),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(t),this.dropTop($(e.list)),this.getLocal(n);return}let i=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(i),this.blockVoid(),this.loopVoid(),this.getLocal(i),this.getLocal(t),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let a=this.emitLoadListElem(t,i,e.elemType);this.callClosure(r,e.fnType,[{idx:s,type:e.accType},{idx:a,type:e.elemType}]);let p=this.declareTemp(e.accType);this.setLocal(p),this.isHeap(e.accType)&&(this.getLocal(s),this.dropTop(e.accType)),this.getLocal(p),this.setLocal(s),this.isHeap(e.elemType)&&(this.getLocal(a),this.dropTop(e.elemType)),this.getLocal(i),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(i),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(t),this.dropTop($(e.list)),this.getLocal(s)}collection(e){let t=e.keyType,s=e.valueType,r=this.isHeap(t),i=this.isHeap(s);if(e.op==="new"){let S=ns(t);if(this.i64(BigInt(S)),S===3){let k=this.ctx.keyTablePos(t);if(!k)throw new Error(`internal error: missing key table entry for ${t}`);this.op(65),this.w.sleb(BigInt(k.hashTablePos),32),this.op(65),this.w.sleb(BigInt(k.eqTablePos),32)}else this.op(65),this.w.sleb(0n,32),this.op(65),this.w.sleb(0n,32);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("map_new");return}let a=$(e.base);this.expr(e.base);let p=this.declareTemp(a);this.setLocal(p);let n=(S,k)=>{this.expr(S);let E=this.declareTemp(k==="Unit"?"Int":k);return k==="Unit"&&this.i64(0n),this.setLocal(E),E},h=(S,k)=>{k==="Unit"?this.i64(0n):k==="Int"?this.getLocal(S):k==="Float"?(this.getLocal(S),this.op(189)):k==="Bool"||k==="String"||this.isHeap(k)?(k==="Bool"||k==="String"||this.isHeap(k))&&(k==="Bool"?(this.getLocal(S),this.op(173)):(k==="String"||this.isHeap(k))&&(this.getLocal(S),this.op(173))):this.i64(0n)},c=(S,k)=>{let E=n(S,k),q=this.declareTemp("Int");return h(E,k),this.setLocal(q),{typed:E,bits:q}},d=(S,k)=>{k!=="Unit"&&this.isHeap(k)&&(this.getLocal(S),this.dropTop(k))},f=(S,k,E)=>{if(k==="Unit"){let O=this.declareTemp("Int");return this.i64(0n),this.setLocal(O),O}let q=this.declareTemp(k);return this.getLocal(p),this.w.load64(S),k==="Int"||(k==="Float"?this.op(191):(k==="Bool"||this.isHeap(k))&&(this.op(167),E&&this.isHeap(k)&&this.cloneTop(k))),this.setLocal(q),q},m=()=>{if(r){let S=this.declareTemp(t);this.getLocal(p),this.w.load64(56),this.op(167),this.setLocal(S),this.getLocal(S),this.dropTop(t)}},y=(S,k,E)=>{let q=this.declareTemp(e.type);this.i32(Bn(this.mod,e.type)),this.callHelper("alloc"),this.setLocal(q),this.stampKind(q,this.ctx.typeKind(e.type)),this.getLocal(S),this.ifVoid(),this.getLocal(q),this.i32(0),this.w.store32(0);let O=k();return this.getLocal(q),this.i32(G),this.op(106),E==="Unit"?this.i64(0n):this.getLocal(O),E==="Unit"?this.w.store64(0):this.emitStoreAt(E),this.elseOp(),this.getLocal(q),this.i32(1),this.w.store32(0),this.getLocal(q),this.i32(G),this.op(106),this.i64(0n),this.w.store64(0),this.end(),q},w=()=>{this.getLocal(p),this.dropTop(a)};if(e.op==="insert"||e.op==="add"){let S=c(e.args[0],t),k=0,E=0;if(e.op==="insert"){let O=c(e.args[1],s);k=O.bits,E=O.typed}else k=this.declareTemp("Int"),this.i64(1n),this.setLocal(k);this.getLocal(p),this.getLocal(S.bits),this.getLocal(k),this.callHelper("map_insert");let q=this.declareTemp("Bool");if(this.setLocal(q),this.getLocal(q),this.ifVoid(),d(S.typed,t),e.op==="insert"&&i){let O=f(64,s,!1);d(O,s)}this.end(),e.op,w();return}if(e.op==="get"){let S=c(e.args[0],t);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_get");let k=this.declareTemp("Bool");this.setLocal(k),d(S.typed,t);let E=y(k,()=>f(72,s,!0),s);w(),this.getLocal(E);return}if(e.op==="get_or"){let S=c(e.args[0],t),k=n(e.args[1],s);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_get");let E=this.declareTemp("Bool");this.setLocal(E);let q=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(E),this.ifVoid();let O=f(72,s,!0);this.getLocal(O),this.setLocal(q),d(k,s),this.elseOp(),this.getLocal(k),this.setLocal(q),this.end(),d(S.typed,t),w(),this.getLocal(q);return}let R=(S,k,E)=>{k==="Unit"?this.i64(0n):k==="Int"?this.getLocal(S):k==="Float"?(this.getLocal(S),this.op(189)):k==="Bool"?(this.getLocal(S),this.op(173)):this.isHeap(k)?(this.getLocal(S),E&&this.cloneTop(k),this.op(173)):this.i64(0n)},C=(S,k,E)=>{let q=this.declareTemp(k==="Unit"?"Int":k);return k==="Unit"?this.i64(0n):k==="Int"?(this.getLocal(S),this.w.load64(0)):k==="Float"?(this.getLocal(S),this.w.load64(0),this.op(191)):k==="Bool"?(this.getLocal(S),this.w.load32(0)):(this.getLocal(S),this.w.load32(0),E&&this.isHeap(k)&&this.cloneTop(k)),this.setLocal(q),q},B=S=>{let k=this.declareTemp("Int");return this.locals[this.locals.length-1]=g,this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(S),this.i32(1),this.op(107),this.i32(3),this.op(116),this.op(106),this.setLocal(k),k};if(e.op==="get_or_insert"){let S=c(e.args[0],t),k=n(e.args[1],s);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_find");let E=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(E);let q=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(E),this.ifVoid();let O=B(E),Q=C(O,s,!0);this.getLocal(Q),this.setLocal(q),d(k,s),d(S.typed,t),this.elseOp(),this.getLocal(p),this.getLocal(S.bits),R(k,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(k),this.setLocal(q),this.end(),w(),this.getLocal(q);return}if(e.op==="update"){let S=c(e.args[0],t),k=n(e.args[1],s),E=$(e.args[2]),q=this.inlineNamedClosure(e.args[2]),O=q?-1:n(e.args[2],E);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_find");let Q=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(Q);let D=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(Q),this.ifVoid();let U=B(Q),V=C(U,s,!0);if(q?this.callNamedClosure(q.fnName,[{idx:V,type:s}]):this.callClosure(O,E,[{idx:V,type:s}]),s==="Unit")d(V,s),this.i64(0n),this.setLocal(D),d(S.typed,t),d(k,s);else{let ne=this.declareTemp(s);this.setLocal(ne),d(V,s),i&&(this.getLocal(U),this.w.load32(0),this.dropTop(s)),this.getLocal(U),R(ne,s,i),this.w.store64(0),this.getLocal(ne),this.setLocal(D),d(S.typed,t),d(k,s)}if(this.elseOp(),q?this.callNamedClosure(q.fnName,[{idx:k,type:s}]):this.callClosure(O,E,[{idx:k,type:s}]),s==="Unit")d(k,s),this.getLocal(p),this.getLocal(S.bits),this.i64(0n),this.callHelper("map_insert"),this.op(26),this.i64(0n),this.setLocal(D);else{let ne=this.declareTemp(s);this.setLocal(ne),d(k,s),this.getLocal(p),this.getLocal(S.bits),R(ne,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(ne),this.setLocal(D)}this.end(),q||d(O,E),w(),this.getLocal(D);return}if(e.op==="remove"){let S=c(e.args[0],t);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_remove");let k=this.declareTemp("Bool");if(this.setLocal(k),d(S.typed,t),e.container==="map"){let E=y(k,()=>(m(),f(64,s,!1)),s);w(),this.getLocal(E)}else this.getLocal(k),this.ifVoid(),m(),this.end(),w(),this.getLocal(k);return}if(e.op==="contains"){let S=c(e.args[0],t);this.getLocal(p),this.getLocal(S.bits),this.callHelper("map_find"),this.op(69),this.op(69);let k=this.declareTemp("Bool");this.setLocal(k),d(S.typed,t),w(),this.getLocal(k);return}if(e.op==="length"){this.getLocal(p),this.callHelper("map_len");let S=this.declareTemp("Int");this.setLocal(S),w(),this.getLocal(S);return}if(e.op==="is_empty"){this.getLocal(p),this.callHelper("map_len"),this.i64(0n),this.op(81);let S=this.declareTemp("Bool");this.setLocal(S),w(),this.getLocal(S);return}if(e.op==="clear"){let S=this.declareTemp("Int"),k=this.declareTemp("Int");this.getLocal(p),this.w.load64(0),this.setLocal(S),r&&(this.i64(0n),this.setLocal(k),this.blockVoid(),this.loopVoid(),this.getLocal(k),this.getLocal(S),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(16),this.op(167),this.getLocal(k),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(t),this.getLocal(k),this.i64(1n),this.op(124),this.setLocal(k),this.br(0),this.end(),this.end()),e.container==="map"&&i&&(this.i64(0n),this.setLocal(k),this.blockVoid(),this.loopVoid(),this.getLocal(k),this.getLocal(S),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(k),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(k),this.i64(1n),this.op(124),this.setLocal(k),this.br(0),this.end(),this.end());for(let E of[16,24,32]){let q=this.declareTemp("Bool");this.getLocal(p),this.w.load64(E),this.op(167),this.setLocal(q),this.getLocal(q),this.ifVoid(),this.getLocal(q),this.callHelper("free_raw"),this.end()}for(let E of[0,8,16,24,32,40])this.getLocal(p),this.i64(0n),this.w.store64(E);w();return}if(e.op==="keys"||e.op==="values"||e.op==="to_list"){let S=e.op==="values"?1:0,k=e.op==="values"?s:t;this.getLocal(p),this.i32(S),this.i32(this.isHeap(k)?1:0),this.callHelper("map_collect");let E=this.declareTemp(e.type);this.setLocal(E),this.stampKind(E,this.ctx.typeKind(e.type)),w(),this.getLocal(E);return}throw new Error(`internal error: unknown collection op ${e.op}`)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let t=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(t),32);return}case"var":{let t=this.lookup(e.name);this.getLocal(t),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let t=[];for(let r of e.args){let i=$(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),t.push({idx:a,type:i})}for(let r of t)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=t.length-1;r>=0;r--){let i=t[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let t=this.ctx.importNames.get(e.argType);if(!t)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(t));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"collection":this.collection(e);return;case"struct_lit":{let t=[];for(let i of e.fields){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),t.push({ft:i.type,vt:a})}let s=ss(this.mod,e.name);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type));for(let i=0;i<e.fields.length;i++){let a=e.fields[i],p=a.type,n=t[i].vt;this.getLocal(r);let h=xn(this.mod,e.name,a.name);h!==0&&(this.op(65),this.w.sleb(BigInt(h),32),this.op(106)),this.getLocal(n),this.emitStoreAt(p)}this.getLocal(r);return}case"field":{let t=$(e.base),s=js(this.mod,t,e.field),r=xn(this.mod,t,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let i=this.declareTemp(t);this.setLocal(i),this.isHeap(s)?(this.getLocal(i),this.w.load32(r),this.cloneTop(s)):(this.getLocal(i),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let a=this.declareTemp(s);this.setLocal(a),this.getLocal(i),this.dropTop(t),this.getLocal(a);return}case"variant":{let t=[];for(let i of e.args){let a=$(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),t.push({at:a,vt:p})}let s=Bn(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type)),this.getLocal(r),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let i=0;i<t.length;i++){let a=t[i].at,p=t[i].vt;this.getLocal(r);let n=G*(1+i);this.op(65),this.w.sleb(BigInt(n),32),this.op(106),this.getLocal(p),this.emitStoreAt(a)}this.getLocal(r);return}case"match":this.match(e);return;case"try":{this.expr(e.expr);let t=this.declareTemp(e.enumName);this.setLocal(t),this.getLocal(t),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(t),this.op(15),this.end(),this.isHeap(e.type)?(this.getLocal(t),this.w.load32(G),this.cloneTop(e.type)):e.type==="Int"?(this.getLocal(t),this.w.load64(G)):e.type==="Float"?(this.getLocal(t),this.w.loadF64(G)):(this.getLocal(t),this.w.load32(G));let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(t),this.dropTop(e.enumName),this.getLocal(s);return}case"if_expr":{this.expr(e.cond);let t=e.type==="Int"?v:e.type==="Float"?X:e.type==="Unit"?64:g;this.op(4,t),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let t=this.declareTemp(e.type);this.setLocal(t);for(let s of e.elems){let r=e.elemType;this.expr(s);let i=this.declareTemp(r);this.setLocal(i),this.getLocal(t),this.getLocal(i),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(t);return}case"index":{let t=this.isBorrowableBase(e.base);t?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.setLocal(r),this.emitIndexAddress(s,r,e.unchecked!==!0);let i=this.declareTemp("Int");if(this.locals[this.locals.length-1]=g,this.setLocal(i),this.isHeap(e.elemType)){this.getLocal(i),this.w.load32(0),this.cloneTop(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),t||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}else{this.getLocal(i),this.emitLoadAt(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),t||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}return}case"list_set":{let t=$(e.list);this.expr(e.list);let s=this.declareTemp(t);this.locals[this.locals.length-1]=g,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.setLocal(r),this.expr(e.value);let i=this.declareTemp(e.elemType);this.setLocal(i),this.isHeap(e.elemType)&&(this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.w.load32(0),this.op(16),this.w.uleb(this.ctx.dropIndex(e.elemType))),this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.getLocal(i),e.elemType==="Float"?this.op(189):(e.elemType==="Bool"||this.isHeap(e.elemType))&&this.op(173),this.w.store64(0),this.getLocal(s),this.dropTop(t);return}case"io":if(e.op==="args"){this.callImport("io_args");return}throw new Error("internal error: io call reached the Wasm back end");case"web":{if(e.op==="fetch"){let r=[];for(let i of e.args){let a=$(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),r.length===4?this.getLocal(r[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(r[1].idx),this.getLocal(r[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(r[0].idx),this.dropTop("String");return}if(e.op==="paste_text"){let r=[];for(let i of e.args){let a=$(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_paste_text"));return}if(e.op==="set_timeout"||e.op==="set_interval"){let r=[];for(let a of e.args){let p=$(a);this.expr(a);let n=this.declareTemp(p);this.setLocal(n),r.push({idx:n,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(pn(e.op)));let i=this.declareTemp(e.type);this.setLocal(i),this.getLocal(i);return}if(e.op==="on_closure"){let r=[];for(let a of e.args){let p=$(a);this.expr(a);let n=this.declareTemp(p);this.setLocal(n),r.push({idx:n,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.getLocal(r[2].idx);let i=ze(r[2].type).params.length;this.op(65),this.w.sleb(BigInt(i),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(r[1].idx),this.dropTop("String");return}if(e.op==="ws_open"){let r=[];for(let a of e.args){let p=$(a);this.expr(a);let n=this.declareTemp(p);this.setLocal(n),r.push({idx:n,type:p})}for(let a of r)this.getLocal(a.idx);this.op(16),this.w.uleb(this.ctx.importIndex("web_ws_open"));let i=this.declareTemp(e.type);this.setLocal(i),this.getLocal(r[0].idx),this.dropTop("String"),this.getLocal(r[1].idx),this.dropTop("String"),this.getLocal(i);return}if(e.op==="ws_send_binary"){let r=[];for(let a of e.args){let p=$(a);this.expr(a);let n=this.declareTemp(p);this.setLocal(n),r.push({idx:n,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_ws_send_binary"));let i=this.declareTemp(e.type);this.setLocal(i),this.getLocal(r[1].idx),this.dropTop(r[1].type),this.getLocal(i);return}let t=[];for(let r of e.args){let i=$(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),t.push({idx:a,type:i})}for(let r of t)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(pn(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=t.length-1;r>=0;r--){let i=t[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"closure":{let t=[];for(let i of e.captures){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),t.push({idx:a,type:i.type})}this.op(65),this.w.sleb(BigInt(G*(2+e.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.stampKind(s,this.ctx.closureKind(e.fnName));let r=this.ctx.closureInfo(e.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(G);for(let i=0;i<t.length;i++){let a=e.captures[i];this.getLocal(s);let p=G*(2+i);p!==0&&(this.op(65),this.w.sleb(BigInt(p),32),this.op(106)),this.getLocal(t[i].idx),this.emitStoreAt(a.type)}this.getLocal(s);return}case"call_fn":{this.expr(e.callee);let t=this.declareTemp(e.fnType);this.setLocal(t);let s=[];for(let i of e.args){let a=$(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),s.push({idx:p,type:a})}this.callClosure(t,e.fnType,s);let r=null;e.type!=="Unit"&&(r=this.declareTemp(e.type),this.setLocal(r));for(let i=s.length-1;i>=0;i--){let a=s[i];this.isHeap(a.type)&&(this.getLocal(a.idx),this.dropTop(a.type))}this.getLocal(t),this.dropTop(e.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(e);return;case"push":{let t=$(e.list);this.expr(e.list);let s=this.declareTemp(t);this.setLocal(s),this.expr(e.value);let r=this.declareTemp(e.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(t);return}}}finish(){let e=[],t=0;for(;t<this.locals.length;){let i=this.locals[t],a=1;for(;t+a<this.locals.length&&this.locals[t+a]===i;)a++;let p=new oe;p.uleb(a),p.byte(i),e.push(p.bytes),t+=a}let s=new oe;s.vec(e),s.raw(this.w.bytes),s.byte(11);let r=new oe;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function rs(u){u.lget(0),u.op(69),u.ifVoid(),u.op(15),u.end(),u.lget(0),u.i32(ue),u.op(107),u.load32(0),u.lset(1),u.lget(1),u.i32(0),u.op(72),u.ifVoid(),u.op(15),u.end(),u.lget(1),u.i32(1),u.op(107),u.lset(1),u.lget(0),u.i32(ue),u.op(107),u.lget(1),u.store32(0),u.lget(1),u.ifVoid(),u.op(15),u.end()}function ts(u,e,t,s,r,i,a,p){t==="Int"||t==="Float"?(u.lget(r),u.lget(s),u.load64(i),u.store64(i)):t==="Bool"?(u.lget(r),u.lget(s),u.load32(i),u.store32(i)):me(t,e)||ke(t,e)?(u.lget(r),u.lget(s),u.load32(i),u.call(a(t)),u.store32(i)):(t==="String"||t.startsWith("List<")||Ee(t)||fe(t)||ve(t))&&(u.lget(r),u.lget(s),u.load32(i),u.call(p),u.store32(i))}function is(u,e={}){let t=e.profile===!0;Us(u);let s=new Set,r=!1,i=!1,a=!1,p=!1,n=!1,h=!1,c=!1,d=new Set,f=new Set,m=new Map,y=[],w=Ke+Ve*4,R=o=>{let l=m.get(o);if(l!==void 0)return l;let L=new TextEncoder().encode(o),b=4+L.length+1,I=w,F=I+ue,j=[];j.push(255,255,255,255),j.push(b&255,b>>>8&255,b>>>16&255,b>>>24&255),j.push(0,0,0,0,0,0,0,0);let W=L.length;j.push(W&255,W>>>8&255,W>>>16&255,W>>>24&255);for(let pe of L)j.push(pe);return j.push(0),m.set(o,F),y.push({ptr:I,bytes:j}),w=I+j.length+7&-8,F},C=R("true"),B=R("false"),S=new Set,k=new Set,E=o=>{if(k.has(o))return;k.add(o),he(o,u)&&S.add(o);let l=te(o);if(l!==null&&E(l),fe(o)){let F=Be(o);F&&(E(F.key),E(F.value))}let L=un(o);if(L!==null&&E(L),Ee(o)){let F=ze(o);for(let j of F.params)E(j);E(F.ret)}let b=Le(u,o);if(b)for(let F of b.fields)E(F.type);let I=We(u,o);if(I)for(let F of I.variants)for(let j of F.fields)E(j)},q=new Map,O=o=>{switch(o.kind){case"closure":{let l=u.functions.find(L=>L.name===o.fnName);if(!l)throw new Error(`internal error: closure target ${o.fnName} not found`);q.set(o.fnName,l),E(o.fnType),E(o.type);for(let L of o.captures)E(L.type),O(L.value);return}case"call_fn":E(o.fnType),E(o.type),O(o.callee);for(let l of o.args)O(l);return;case"map":case"filter":E(o.type),E(o.fnType),E(o.elemType),o.kind==="map"&&E(o.outType),O(o.list),O(o.fn);return;case"fold":E(o.type),E(o.fnType),E(o.elemType),E(o.accType),O(o.list),O(o.init),O(o.fn);return;case"string":R(o.value),E("String");return;case"int":E("Int");return;case"float":E("Float");return;case"bool":E("Bool");return;case"var":E(o.type);return;case"print":s.add(o.argType),E(o.argType),O(o.arg);return;case"call":E(o.type),o.args.forEach(O);return;case"unary":E(o.type),E(o.operandType),O(o.operand);return;case"binary":E(o.type),E(o.operandType),O(o.left),O(o.right);return;case"builtin":{o.name==="str"&&o.argTypes[0]==="Float"&&(r=!0),o.name==="int"&&o.argTypes[0]==="String"&&(i=!0),o.name==="float"&&o.argTypes[0]==="String"&&(a=!0),(o.name==="parse_int"||o.name==="parse_int_or")&&(i=!0,p=!0,R("invalid integer")),(o.name==="parse_float"||o.name==="parse_float_or")&&(a=!0,n=!0,R("invalid float")),o.name==="panic"&&(h=!0),o.name==="from_float"&&(r=!0),o.name==="assert"&&(c=!0);let l=As[o.name];l&&d.add(l),o.name==="slice"&&o.argTypes[0]==="String"&&d.add("str_slice"),(o.name==="contains"||o.name==="index_of")&&(o.argTypes[0]==="String"?d.add(o.name==="contains"?"str_contains":"str_index_of"):d.add("list_index_of")),E(o.type);for(let L of o.argTypes)E(L);o.args.forEach(O);return}case"web":f.add(o.op),E(o.type);for(let l of o.args)O(l);return;case"io":o.op==="args"&&d.add("io_args"),E(o.type);for(let l of o.args)O(l);return;case"struct_lit":E(o.type);for(let l of o.fields)E(l.type),O(l.value);return;case"field":E(o.type),O(o.base);return;case"variant":E(o.type);for(let l of o.args)O(l);return;case"try":E(o.enumName),E(o.type),O(o.expr);return;case"match":E(o.scrutineeType),E(o.type),O(o.scrutinee);for(let l of o.arms){for(let L of l.bindings)E(L.type);O(l.body)}return;case"list":E(o.type),E(o.elemType);for(let l of o.elems)O(l);return;case"index":E(o.baseType),E(o.elemType),E(o.type),O(o.base),O(o.index);return;case"list_set":E($(o.list)),E(o.elemType),O(o.list),O(o.index),O(o.value);return;case"if_expr":E(o.type),O(o.cond),O(o.thenExpr),O(o.elseExpr);return;case"push":E($(o.list)),E(o.elemType),O(o.list),O(o.value);return;case"collection":E(o.type),E(o.keyType),E(o.valueType),o.base&&O(o.base);for(let l of o.args)O(l);return}},Q=o=>{for(let l of o.stmts)switch(l.kind){case"let":E(l.type),O(l.init);break;case"assign":E(l.type),O(l.value);break;case"field_assign":E(l.fieldType),O(l.target),O(l.value);break;case"if":O(l.cond),Q(l.then),l.else&&Q(l.else);break;case"while":O(l.cond),Q(l.body);break;case"for":E($(l.iterable)),E(l.varType),O(l.iterable),Q(l.body);break;case"return":E(l.valueType),l.value&&O(l.value);break;case"expr":O(l.expr);break;default:break}};for(let o of u.structs)for(let l of o.fields)E(l.type);for(let o of u.enums)for(let l of o.variants)for(let L of l.fields)E(L);for(let o of u.functions){E(o.returnType);for(let l of o.params)E(l.type);if(o.captures)for(let l of o.captures)E(l.type);Q(o.body)}let D=[],U=new Map,V=(o,l)=>{let L=`${o.join(",")}=>${l.join(",")}`,b=U.get(L);if(b!==void 0)return b;let I=D.length;return D.push({params:o,results:l}),U.set(L,I),I},ne=[],Ae=new Map,we=new Map,ae=(o,l,L)=>{let b=V(l,L);we.set(o,ne.length),ne.push({mod:"env",name:o,typeIdx:b})};for(let o of["Int","Float","Bool","String"]){if(!s.has(o))continue;let l=qs[o];ae(l.name,l.params,l.results),Ae.set(o,l.name)}r&&ae("str_f64",[X],[g]),i&&ae("parse_i64",[g],[v]),a&&ae("parse_f64",[g],[X]),p&&ae("parse_i64_ok",[g],[g]),n&&ae("parse_f64_ok",[g],[g]),h&&ae("panic",[g],[]),c&&ae("assert_fail",[g,v],[]);for(let o of d){let l=st[o];ae(o,l.params,l.results)}let In=new Set(Zn);for(let o of Kt){if(!f.has(o)||In.has(o))continue;let l=Fe[o],L=F=>F==="String"||F==="Bool"?g:F==="Node"||F==="Int"?v:0,b=l.params.map(L),I=l.ret==="Unit"?[]:[L(l.ret)];ae(pn(o),b,I)}if(f.has("on_closure")){let o=st.web_on_closure;ae("web_on_closure",o.params,o.results)}for(let o of Zn){if(!f.has(o))continue;let l=st[pn(o)];ae(pn(o),l.params,l.results)}t&&(ae("profile_gc_start",[],[]),ae("profile_gc_end",[],[]));let Te=t?we.get("profile_gc_start"):-1,Ce=t?we.get("profile_gc_end"):-1,qe=ne.length,Me={alloc:V([g],[g]),free_raw:V([g],[]),retain:V([g],[g]),drop_string:V([g],[]),str_hash:V([g],[v]),memcpy:V([g,g,g],[]),concat:V([g,g],[g]),eq:V([g,g],[g]),from_i64:V([v],[g]),from_bool:V([g],[g]),list_new:V([g],[g]),list_push:V([g,v],[]),list_len:V([g],[v]),list_at:V([g,v],[g]),list_pop:V([g],[v]),list_insert:V([g,v,v],[]),list_remove:V([g,v],[v]),drop_closure:V([g],[]),map_new:V([v,g,g,g],[g]),map_hash:V([g,v],[v]),map_find:V([g,v],[g]),map_grow:V([g],[]),map_insert:V([g,v,v],[g]),map_get:V([g,v],[g]),map_remove:V([g,v],[g]),map_len:V([g],[v]),map_collect:V([g,g,g],[g])},Y={};Fn.forEach((o,l)=>{Y[o]=qe+l});let ce=[...S].filter(o=>o!=="String"&&!Ee(o)).sort(),Rn=qe+Fn.length,Un=new Map;Un.set("String",Y.drop_string),ce.forEach((o,l)=>Un.set(o,Rn+l));let Ge=o=>{if(Ee(o))return Y.drop_closure;let l=Un.get(o);if(l===void 0)throw new Error(`internal error: no drop function for ${o}`);return l},_n=[...u.structs.map(o=>o.name),...u.enums.map(o=>o.name)],ct=Rn+ce.length,dt=new Map;_n.forEach((o,l)=>dt.set(o,ct+l));let Hn=o=>{let l=dt.get(o);if(l===void 0)throw new Error(`internal error: no clone function for ${o}`);return l},Oe=[...S].filter(o=>o!=="String").sort(),ht=ct+_n.length,_t=ht+Oe.length,Dn=new Map,zn=new Map;Oe.forEach((o,l)=>{Dn.set(o,ht+l),zn.set(o,_t+l)});let xs=V([g,g],[g]),vs=V([g],[v]),Sn=_t+Oe.length,fn=Sn+1,ft=fn+1,mt=ft+1,gt=mt+1,yt=V([g,g],[]),ks=V([g],[]),bt=V([],[]),ws=ce.length+_n.length+Oe.length*2+5,xt=gt+1,vt=new Map,Ie=new Map;for(let o=0;o<u.functions.length;o++){let l=u.functions[o],L=[];(l.captures?.length??0)>0&&L.push(g);for(let I of l.params){let F=cn(I.type,u);if(F===null)throw new Error(`internal error: bad parameter type in ${l.name}`);L.push(F)}let b=cn(l.returnType,u);vt.set(l.name,V(L,b===null?[]:[b])),Ie.set(l.name,xt+o)}let je=[],kt=new Map,wt=new Map,Et=new Map,_e=[],Pe=xt+u.functions.length,Es=V([g],[]);for(let o of q.values()){let l=`fn(${o.params.map(xe=>xe.type).join(",")})->${o.returnType}`,L=[g];for(let xe of o.params){let en=cn(xe.type,u);if(en===null)throw new Error(`internal error: bad closure parameter type in ${o.name}`);L.push(en)}let b=cn(o.returnType,u);Et.set(l,V(L,b===null?[]:[b]));let I=null,F=null;(o.captures?.length??0)===0&&(I=Pe++,F=V(L,b===null?[]:[b]));let j=Pe++,W=(o.captures?.length??0)>0?Ie.get(o.name):I;I!==null&&wt.set(o.name,I);let pe=_e.length;_e.push(W);let be=_e.length;_e.push(j),kt.set(o.name,{call:pe,drop:be}),je.push({target:o,wrapperIdx:I,dropIdx:j,wrapperTypeIdx:F,fnType:l})}let Is=f.has("on_closure"),$e=f.has("fetch"),It=f.has("paste_text"),Xe=$e||It||f.has("ws_open"),Qe=Is||$e||It||f.has("set_timeout")||f.has("set_interval")||f.has("ws_open"),Kn=-1,Wn=-1,Rt=null,St=null;Qe&&(Kn=V([g],[]),Wn=V([g,v],[]),Rt=Pe++,St=Pe++);let Jn=-1,Gn=-1,Lt=null,Tt=null;$e&&(Jn=V([g,v,g],[]),Lt=Pe++),Xe&&(Gn=V([g,g],[]),Tt=Pe++);let Ct=V([g],[v]),Ot=V([g,g],[g]),Ue=[];for(let o of S){let l=Be(o),L=l?l.key:un(o);L!=null&&me(L,u)&&!Ue.includes(L)&&Ue.push(L)}Ue.sort();let Pt=new Map;for(let o of Ue){let l=Pe++,L=Pe++,b=_e.length;_e.push(l);let I=_e.length;_e.push(L),Pt.set(o,{hashTablePos:b,eqTablePos:I,hashIdx:l,eqIdx:L})}let He=new Map;He.set("String",1),ce.forEach((o,l)=>He.set(o,2+l));let $t=new Map;je.forEach((o,l)=>$t.set(o.target.name,2+ce.length+l));let Rs=o=>He.get(o)??0,Xn=w+7&-8,Ss=Math.max(1,Math.ceil((Xn+4096)/65536)),ye=[];{let o=new oe;o.uleb(D.length);for(let l of D){o.byte(96),o.uleb(l.params.length);for(let L of l.params)o.byte(L);o.uleb(l.results.length);for(let L of l.results)o.byte(L)}ye.push({id:1,data:o.bytes})}if(ne.length>0){let o=new oe;o.uleb(ne.length);for(let l of ne)o.str(l.mod),o.str(l.name),o.byte(0),o.uleb(l.typeIdx);ye.push({id:2,data:o.bytes})}{let o=new oe,l=je.reduce((I,F)=>I+(F.wrapperIdx!==null?1:0)+1,0);o.uleb(Fn.length+ws+u.functions.length+l+(Qe?2:0)+($e?1:0)+(Xe?1:0)+Ue.length*2);for(let I of Fn)o.uleb(Me[I]);let L=V([g],[]);for(let I=0;I<ce.length;I++)o.uleb(L);let b=V([g],[g]);for(let I=0;I<_n.length;I++)o.uleb(b);for(let I=0;I<Oe.length;I++)o.uleb(xs);for(let I=0;I<Oe.length;I++)o.uleb(vs);o.uleb(yt),o.uleb(yt),o.uleb(ks),o.uleb(bt),o.uleb(bt);for(let I of u.functions)o.uleb(vt.get(I.name));for(let I of je)I.wrapperIdx!==null&&o.uleb(I.wrapperTypeIdx),o.uleb(L);Qe&&(o.uleb(Kn),o.uleb(Wn)),$e&&o.uleb(Jn),Xe&&o.uleb(Gn);for(let I=0;I<Ue.length;I++)o.uleb(Ct),o.uleb(Ot);ye.push({id:3,data:o.bytes})}{let o=new oe;o.uleb(1),o.byte(112),o.byte(0),o.uleb(_e.length),ye.push({id:4,data:o.bytes})}{let o=new oe;o.uleb(1),o.byte(0),o.uleb(Ss),ye.push({id:5,data:o.bytes})}{let o=new oe;o.uleb(t?12:4),o.byte(g),o.byte(1),o.byte(65),o.sleb(BigInt(Xn),32),o.byte(11);for(let l=1;l<=2;l++)o.byte(g),o.byte(1),o.byte(65),o.sleb(0n,32),o.byte(11);if(o.byte(g),o.byte(1),o.byte(65),o.sleb(65536n,32),o.byte(11),t)for(let l=4;l<=11;l++)o.byte(v),o.byte(1),o.byte(66),o.sleb(0n,64),o.byte(11);ye.push({id:6,data:o.bytes})}{let o=u.functions.filter(L=>!L.name.includes("$")&&!L.name.startsWith("__mod")),l=new oe;l.uleb(o.length+2+(Qe?3:0)+($e?1:0)+(Xe?1:0)+(t?8:0));for(let L of o)l.str(L.name),l.byte(0),l.uleb(Ie.get(L.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(Y.alloc),t&&["__vel_profile_alloc_count","__vel_profile_alloc_bytes","__vel_profile_gc_runs","__vel_profile_str_copy_bytes","__vel_profile_map_probes","__vel_profile_map_hash_bytes","__vel_profile_map_finds","__vel_profile_max_bucket_cap"].forEach((b,I)=>{l.str(b),l.byte(3),l.uleb(4+I)}),Qe&&(l.str("__vel_drop_closure"),l.byte(0),l.uleb(Y.drop_closure),l.str("__vel_call_closure0"),l.byte(0),l.uleb(Rt),l.str("__vel_call_closure1"),l.byte(0),l.uleb(St)),$e&&(l.str("__vel_call_closure2is"),l.byte(0),l.uleb(Lt)),Xe&&(l.str("__vel_call_closure1s"),l.byte(0),l.uleb(Tt)),ye.push({id:7,data:l.bytes})}if(_e.length>0){let o=new oe;o.uleb(1),o.uleb(0),o.byte(65),o.sleb(0n,32),o.byte(11),o.uleb(_e.length);for(let l of _e)o.uleb(l);ye.push({id:9,data:o.bytes})}let le=[];for(let o of ce){let l=new H;if(rs(l),me(o,u))Le(u,o).fields.forEach((W,pe)=>{he(W.type,u)&&(l.lget(0),l.load32(pe*G),l.call(Ge(W.type)))}),l.lget(0),l.call(Y.free_raw);else if(ke(o,u)){let j=We(u,o);l.lget(0),l.load32(0),l.lset(2),j.variants.forEach((W,pe)=>{W.fields.length!==0&&(l.lget(2),l.i32(pe),l.op(70),l.ifVoid(),W.fields.forEach((be,xe)=>{he(be,u)&&(l.lget(0),l.load32(G*(1+xe)),l.call(Ge(be)))}),l.end())}),l.lget(0),l.call(Y.free_raw)}else if(fe(o)||ve(o)){let j=Be(o),W=j?j.key:un(o),pe=j?j.value:null,be=(xe,en)=>{he(en,u)&&(l.i64(0n),l.lset(2),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(0),l.load64(0),l.op(89),l.brIf(1),l.lget(0),l.load64(xe),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.op(167),l.call(Ge(en)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end())};be(16,W),pe!==null&&be(24,pe);for(let xe of[16,24,32])l.lget(0),l.load64(xe),l.op(167),l.lset(3),l.lget(3),l.ifVoid(),l.lget(3),l.call(Y.free_raw),l.end();l.lget(0),l.call(Y.free_raw)}else{let j=te(o);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),he(j,u)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(Ge(j)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(Y.free_raw),l.end(),l.lget(0),l.call(Y.free_raw)}let L=ke(o,u),b=fe(o)||ve(o),I=!me(o,u)&&!ke(o,u)&&!b,F=[g];L&&F.push(g),b&&F.push(v,g),I&&F.push(v,g,v),le.push(M(F,l))}for(let o of _n){let l=new H;if(me(o,u)){let L=Le(u,o);l.i32(ss(u,o)),l.call(Y.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(He.get(o)),l.store32(0),L.fields.forEach((b,I)=>{ts(l,u,b.type,0,1,I*G,Hn,Y.retain)}),l.lget(1),le.push(M([g],l))}else{let L=We(u,o);l.i32(Bn(u,o)),l.call(Y.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(He.get(o)),l.store32(0),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),L.variants.forEach((b,I)=>{b.fields.length!==0&&(l.lget(2),l.i32(I),l.op(70),l.ifVoid(),b.fields.forEach((F,j)=>{ts(l,u,F,0,1,G*(1+j),Hn,Y.retain)}),l.end())}),l.lget(1),le.push(M([g,g],l))}}let Ye=(o,l,L,b)=>{o.lget(L),l==="Int"?o.load64(b):l==="Float"?o.loadF64(b):o.load32(b)},Ls=(o,l,L,b)=>{L(),b(),l==="Int"?o.op(81):l==="Float"?o.op(97):l==="Bool"?o.op(70):l==="String"?o.call(Y.eq):o.call(Dn.get(l))},Ne=(o,l,L,b)=>{Ls(o,l,L,b),o.op(69),o.ifVoid(),o.i32(0),o.op(15),o.end()},Ln=(o,l,L,b)=>{o.lget(L),l==="Int"?o.load64(b):l==="Float"?(o.loadF64(b),o.op(189)):l==="Bool"?(o.load32(b),o.op(173)):l==="String"?(o.load32(b),o.call(Y.str_hash)):l==="Unit"?(o.op(26),o.i64(0n)):(o.load32(b),o.call(zn.get(l)))},mn=(o,l)=>{o.lget(1),l(),o.op(133),o.i64(0x100000001b3n),o.op(126),o.lset(1)};for(let o of Oe){let l=new H;if(me(o,u)){let L=Le(u,o),b=Ie.get(`${o}$eq`);b!==void 0?(l.lget(0),l.lget(1),l.call(b)):(L.fields.forEach((I,F)=>{let j=F*G;Ne(l,I.type,()=>Ye(l,I.type,0,j),()=>Ye(l,I.type,1,j))}),l.i32(1)),le.push(M([],l))}else if(ke(o,u)){let L=We(u,o);l.lget(0),l.load32(0),l.lget(1),l.load32(0),l.op(70),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),L.variants.forEach((b,I)=>{b.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(I),l.op(70),l.ifVoid(),b.fields.forEach((F,j)=>{let W=G*(1+j);Ne(l,F,()=>Ye(l,F,0,W),()=>Ye(l,F,1,W))}),l.end())}),l.i32(1),le.push(M([],l))}else if(fe(o)||ve(o)){let L=Be(o),b=L?L.value:"Bool";l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(1),l.lget(4),l.call(Y.map_find),l.lset(5),l.lget(5),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),l.lget(1),l.load64(24),l.op(167),l.lget(5),l.i32(1),l.op(107),l.op(173),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(7),b==="Int"?Ne(l,"Int",()=>{l.lget(6),l.load64(0)},()=>{l.lget(7),l.load64(0)}):b==="Float"?Ne(l,"Float",()=>{l.lget(6),l.loadF64(0)},()=>{l.lget(7),l.loadF64(0)}):b==="Bool"?Ne(l,"Bool",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):b==="String"?Ne(l,"String",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):Ne(l,b,()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),le.push(M([v,v,v,g,g,g],l))}else if(Ee(o))l.lget(0),l.lget(1),l.op(70),le.push(M([],l));else{let L=te(o);l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.lget(1),l.load32(16),l.lset(5),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),Ne(l,L,()=>Ye(l,L,4,0),()=>Ye(l,L,5,0)),l.lget(4),l.i32(8),l.op(106),l.lset(4),l.lget(5),l.i32(8),l.op(106),l.lset(5),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),le.push(M([v,v,g,g],l))}}for(let o of Oe){let l=new H;if(me(o,u)){let L=Le(u,o),b=Ie.get(`${o}$hash`);b!==void 0?(l.lget(0),l.call(b)):(l.i64(0x14650fb0739d0383n),l.lset(1),L.fields.forEach((I,F)=>{mn(l,()=>Ln(l,I.type,0,F*G))}),l.lget(1)),le.push(M([v],l))}else if(ke(o,u)){let L=We(u,o);l.i64(0x14650fb0739d0383n),l.lset(1),mn(l,()=>{l.lget(0),l.load32(0),l.op(173)}),L.variants.forEach((b,I)=>{b.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(I),l.op(70),l.ifVoid(),b.fields.forEach((F,j)=>{mn(l,()=>Ln(l,F,0,G*(1+j)))}),l.end())}),l.lget(1),le.push(M([v],l))}else if(fe(o)||ve(o)){let L=Be(o),b=L?L.value:"Bool";l.i64(0n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),Ln(l,b,6,0),l.lset(5),l.lget(1),l.lget(0),l.lget(4),l.call(Y.map_hash),l.lget(5),l.i64(0x9e3779b97f4a7c15n),l.op(126),l.op(133),l.op(124),l.lset(1),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.lget(1),l.lget(3),l.op(133),le.push(M([v,v,v,v,v,g],l))}else if(Ee(o))l.lget(0),l.op(173),le.push(M([],l));else{let L=te(o);l.i64(0x14650fb0739d0383n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(4),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(5),mn(l,()=>Ln(l,L,5,0)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),mn(l,()=>l.lget(3)),l.lget(1),le.push(M([v,v,v,g,g],l))}}{{let o=new H;o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(-ue),o.op(106),o.lset(2),o.lget(2),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(2),o.load32(8),o.lset(4),o.lget(4),o.i32(0),o.op(76),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(0),o.op(70),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(1),o.op(107),o.store32(12),o.end(),o.lget(1),o.i32(1),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(1),o.call(fn),o.end(),o.end(),o.lget(1),o.i32(2),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.ifVoid(),o.lget(2),o.lget(2),o.load32(0),o.i32(1),o.op(107),o.store32(0),o.end(),o.end(),le.push(M([g,g,g],o))}{let o=new H,l=(b,I)=>{o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.i32(b),o.op(70),o.ifVoid(),I(),o.op(15),o.end()},L=(b,I,F=!1)=>{o.lget(b),I&&(o.i32(I),o.op(106)),F?(o.load64(0),o.op(167)):o.load32(0),o.lget(1),o.call(Sn)};l(1,()=>{});for(let b of ce){let I=He.get(b);if(me(b,u)){let F=Le(u,b);l(I,()=>{F.fields.forEach((j,W)=>{he(j.type,u)&&L(0,W*G)})})}else if(ke(b,u)){let F=We(u,b);l(I,()=>{o.lget(0),o.load32(0),o.lset(2),F.variants.forEach((j,W)=>{j.fields.every(pe=>!he(pe,u))||(o.lget(2),o.i32(W),o.op(70),o.ifVoid(),j.fields.forEach((pe,be)=>{he(pe,u)&&L(0,G*(1+be))}),o.end())})})}else if(fe(b)||ve(b)){let F=Be(b),j=F?F.key:un(b),W=F?F.value:null;l(I,()=>{o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(0),o.load64(0),o.op(89),o.brIf(1);let pe=(be,xe)=>{he(xe,u)&&(o.lget(0),o.load64(be),o.op(167),o.lset(4),o.lget(4),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(Sn))};pe(16,j),W!==null&&pe(24,W),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end()})}else{let F=te(b);l(I,()=>{o.lget(0),o.load64(0),o.lset(5),o.lget(0),o.load32(16),o.lset(6),he(F,u)&&(o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(5),o.op(89),o.brIf(1),o.lget(6),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(Sn),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end())})}}je.forEach((b,I)=>{let F=2+ce.length+I;l(F,()=>{(b.target.captures??[]).forEach((W,pe)=>{he(W.type,u)&&L(0,G*(2+pe))})})}),le.push(M([g,v,g,v,g],o))}{let o=new H;o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.lset(1);let l=b=>{o.lget(b),o.call(Y.free_raw)},L=(b,I)=>{o.lget(1),o.i32(b),o.op(70),o.ifVoid(),I(),o.op(15),o.end()};L(1,()=>l(0));for(let b of ce){let I=He.get(b);me(b,u)||ke(b,u)?L(I,()=>l(0)):fe(b)||ve(b)?L(I,()=>{for(let F of[16,24,32])o.lget(0),o.load64(F),o.op(167),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end();l(0)}):L(I,()=>{o.lget(0),o.load32(16),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end(),l(0)})}je.forEach((b,I)=>{L(2+ce.length+I,()=>l(0))}),l(0),le.push(M([g,g],o))}{let o=new H;t&&(o.gget(6),o.i64(1n),o.op(124),o.gset(6),o.call(Te)),o.i32(0),o.lset(4);let l=L=>{o.i32(Xn),o.lset(0),o.blockVoid(),o.loopVoid(),o.lget(0),o.gget(0),o.op(79),o.brIf(1),o.lget(0),o.lset(1),o.lget(1),o.load32(4),o.lset(1),o.lget(1),o.op(69),o.brIf(1),o.lget(0),o.load32(8),o.lset(2),o.lget(2),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(78),o.ifVoid(),L(),o.end(),o.end(),o.lget(0),o.lget(1),o.op(106),o.lset(0),o.br(0),o.end(),o.end()};l(()=>{o.lget(0),o.lget(3),o.store32(12)}),l(()=>{o.lget(0),o.i32(ue),o.op(106),o.i32(0),o.call(fn)}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.lget(3),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(ue),o.op(106),o.i32(1),o.call(fn),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(ue),o.op(106),o.i32(2),o.call(fn),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(ue),o.op(106),o.call(ft),o.elseOp(),o.lget(4),o.lget(1),o.op(106),o.lset(4),o.end()}),o.lget(4),o.i32(1),o.op(116),o.gset(3),o.gget(3),o.i32(65536),o.op(73),o.ifVoid(),o.i32(65536),o.gset(3),o.end(),o.i32(0),o.gset(2),t&&o.call(Ce),le.push(M([g,g,g,g,g],o))}{let o=new H;o.gget(2),o.gget(3),o.op(78),o.ifVoid(),o.call(mt),o.end(),le.push(M([],o))}}{let o=new oe,l=[];l.push(...Ms(Y,C,B,Me.free_raw,Ct,Ot,t)),l.push(...le);let L={mod:u,fnIndex:b=>{let I=Ie.get(b);if(I===void 0)throw new Error(`internal error: unknown function ${b}`);return I},importIndex:b=>{let I=we.get(b);if(I===void 0)throw new Error(`internal error: missing import ${b}`);return I},helperIndex:b=>Y[b],dropIndex:Ge,cloneIndex:Hn,literalPtr:b=>{let I=m.get(b);if(I===void 0)throw new Error("internal error: missing string literal");return I},importNames:Ae,fnTypeIndex:b=>{let I=Et.get(b);if(I===void 0)throw new Error(`internal error: no closure type for ${b}`);return I},closureInfo:b=>{let I=kt.get(b);if(!I)throw new Error(`internal error: no closure entry for ${b}`);return I},closureDirect:b=>wt.get(b)??null,eqIndex:b=>{let I=Dn.get(b);if(I===void 0)throw new Error(`internal error: no eq helper for ${b}`);return I},hashIndex:b=>{let I=zn.get(b);if(I===void 0)throw new Error(`internal error: no hash helper for ${b}`);return I},keyTablePos:b=>{let I=Pt.get(b);return I?{hashTablePos:I.hashTablePos,eqTablePos:I.eqTablePos}:null},typeKind:Rs,closureKind:b=>$t.get(b)??0,gcMaybeIndex:()=>gt};for(let b of u.functions){let I=new rt(b,L);I.gcMaybe(),I.block(b.body),l.push(I.finish())}for(let b of je){if(b.wrapperIdx!==null){let j=new H;for(let W=0;W<b.target.params.length;W++)j.lget(1+W);j.call(Ie.get(b.target.name)),l.push(M([],j))}let I=new H,F=b.target.captures??[];for(let j=0;j<F.length;j++){let W=F[j];he(W.type,u)&&(I.lget(0),I.load32(G*(2+j)),I.call(Ge(W.type)))}l.push(M([],I))}if(Qe){let b=new H;b.lget(0),b.lget(0),b.load32(0),b.op(17),b.uleb(Kn),b.uleb(0),l.push(M([],b));let I=new H;I.lget(0),I.lget(1),I.lget(0),I.load32(0),I.op(17),I.uleb(Wn),I.uleb(0),l.push(M([],I))}if($e){let b=new H;b.lget(0),b.lget(1),b.lget(2),b.lget(0),b.load32(0),b.op(17),b.uleb(Jn),b.uleb(0),b.lget(2),b.call(Y.drop_string),l.push(M([],b))}if(Xe){let b=new H;b.lget(0),b.lget(1),b.lget(0),b.load32(0),b.op(17),b.uleb(Gn),b.uleb(0),b.lget(1),b.call(Y.drop_string),l.push(M([],b))}for(let b of Ue){let I=new H;I.lget(0),I.call(Ie.get(`${b}$hash`)),l.push(M([],I));let F=new H;F.lget(0),F.lget(1),F.call(Ie.get(`${b}$eq`)),l.push(M([],F))}o.vec(l),ye.push({id:10,data:o.bytes})}{let o=new oe;o.uleb(y.length);for(let l of y)o.byte(0),o.byte(65),o.sleb(BigInt(l.ptr),32),o.byte(11),o.vec(l.bytes.map(L=>[L]));ye.push({id:11,data:o.bytes})}let Ze=new oe;Ze.raw([0,97,115,109]),Ze.raw([1,0,0,0]);for(let o of ye)Ze.byte(o.id),Ze.uleb(o.data.length),Ze.raw(o.data);return new Uint8Array(Ze.bytes)}function Hs(u){return u.kind==="int"&&u.value===0n}function as(u){return u.kind==="int"&&u.value===1n}function it(u,e){return u.kind==="var"&&u.name===e}function at(u){if(u.kind==="binary"&&u.op==="&&"){let e=at(u.left),t=at(u.right);return!e||!t||e.indexName!==t.indexName?null:{indexName:e.indexName,lists:new Set([...e.lists,...t.lists])}}return u.kind!=="binary"||u.op!=="<"||u.left.kind!=="var"||u.right.kind!=="builtin"||u.right.name!=="len"||u.right.args.length!==1||u.right.args[0].kind!=="var"?null:{indexName:u.left.name,lists:new Set([u.right.args[0].name])}}function Ds(u,e){return u.kind!=="binary"||u.op!=="+"?!1:!!(it(u.left,e)&&as(u.right)||it(u.right,e)&&as(u.left))}function os(u,e){switch(u.kind){case"int":case"float":case"bool":case"string":case"var":return;case"call":case"variant":case"builtin":case"web":case"io":for(let t of u.args)e(t);return;case"print":e(u.arg);return;case"unary":e(u.operand);return;case"binary":e(u.left),e(u.right);return;case"struct_lit":for(let t of u.fields)e(t.value);return;case"field":e(u.base);return;case"match":e(u.scrutinee);for(let t of u.arms)e(t.body);return;case"list":for(let t of u.elems)e(t);return;case"index":e(u.base),e(u.index);return;case"if_expr":e(u.cond),e(u.thenExpr),e(u.elseExpr);return;case"push":e(u.list),e(u.value);return;case"closure":for(let t of u.captures)e(t.value);return;case"call_fn":e(u.callee);for(let t of u.args)e(t);return;case"map":case"filter":e(u.list),e(u.fn);return;case"fold":e(u.list),e(u.init),e(u.fn);return;case"try":e(u.expr);return;case"collection":u.base&&e(u.base);for(let t of u.args)e(t);return}}function An(u,e){switch(u.kind){case"let":return u.name===e;case"for":return u.varName===e||Vn(u.body,e);case"assign":return u.name===e;case"field_assign":return!1;case"if":return Vn(u.then,e)||u.else!==null&&Vn(u.else,e);case"while":return Vn(u.body,e);case"return":case"break":case"continue":case"expr":return!1}}function Vn(u,e){return u.stmts.some(t=>An(t,e))}function zs(u,e){let t=s=>{if(s.kind==="index"&&s.base.kind==="var"&&e.has(s.base.name))return t(s.index);if(s.kind==="builtin"&&s.name==="len"&&s.args.length===1){let i=s.args[0];if(i.kind==="var"&&e.has(i.name))return!0}if(s.kind==="var"&&e.has(s.name))return!1;let r=!0;return os(s,i=>{r&&!t(i)&&(r=!1)}),r};switch(u.kind){case"let":return!e.has(u.name)&&t(u.init);case"for":return!e.has(u.varName)&&t(u.iterable)&&kn(u.body,e);case"assign":return e.has(u.name)?!1:t(u.value);case"field_assign":return u.target.kind==="var"&&e.has(u.target.name)?!1:t(u.target)&&t(u.value);case"if":return t(u.cond)&&kn(u.then,e)&&(u.else===null||kn(u.else,e));case"while":return t(u.cond)&&kn(u.body,e);case"return":return u.value===null||t(u.value);case"break":case"continue":return!0;case"expr":return t(u.expr)}}function kn(u,e){return u.stmts.every(t=>zs(t,e))}function wn(u,e){let t=s=>{switch(s.kind){case"let":return e.has(s.name);case"for":return e.has(s.varName)||wn(s.body,e);case"if":return wn(s.then,e)||s.else!==null&&wn(s.else,e);case"while":return wn(s.body,e);default:return!1}};return u.stmts.some(t)}function En(u,e,t){let s=i=>{i.kind==="index"&&i.base.kind==="var"&&e.has(i.base.name)&&it(i.index,t)&&(i.unchecked=!0),os(i,s)},r=i=>{switch(i.kind){case"let":s(i.init);return;case"assign":s(i.value);return;case"field_assign":s(i.target),s(i.value);return;case"if":s(i.cond),En(i.then,e,t),i.else&&En(i.else,e,t);return;case"while":s(i.cond),En(i.body,e,t);return;case"for":s(i.iterable),En(i.body,e,t);return;case"return":i.value&&s(i.value);return;case"break":case"continue":return;case"expr":s(i.expr);return}};for(let i of u.stmts)r(i)}function qn(u){for(let e=0;e<u.stmts.length;e++){let t=u.stmts[e];t.kind==="while"&&Ws(u,e,t),Ks(t)}}function Ks(u){u.kind==="if"?(qn(u.then),u.else&&qn(u.else)):(u.kind==="while"||u.kind==="for")&&qn(u.body)}function Ws(u,e,t){let s=at(t.cond);if(!s)return;let r=s.indexName,i=s.lists,a=-1;for(let c=e-1;c>=0;c--){let d=u.stmts[c];if(d.kind==="let"&&d.name===r){a=c;break}if(An(d,r))return}if(a<0)return;let p=u.stmts[a];if(p.kind!=="let"||!p.mutable||p.type!=="Int"||!Hs(p.init)||i.has(p.name))return;for(let c=a+1;c<e;c++)if(An(u.stmts[c],r))return;let n=t.body;if(n.stmts.length===0)return;let h=n.stmts[n.stmts.length-1];if(!(h.kind!=="assign"||h.name!==r||!Ds(h.value,r))){for(let c=0;c<n.stmts.length-1;c++)if(An(n.stmts[c],r))return;wn(n,new Set([r,...i]))||kn(n,i)&&En(n,i,r)}}function ls(u){for(let e of u.functions)qn(e.body)}var Js=new Set(["__time__now_ms","__time__now_secs","__time__sleep_ms",...Object.keys(Se).map(Pn),...Object.keys(Re).map(On),"len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),ot=class{constructor(e){P(this,"res");P(this,"functions",[]);P(this,"instances",new Set);P(this,"extraEnums",[]);P(this,"enumNames",new Map);P(this,"enumShapes",new Map);P(this,"extraStructs",new Map);P(this,"tupleParts",new Map);P(this,"tupleStrFns",new Map);P(this,"builtinWrapperCount",0);P(this,"methodRefCount",0);P(this,"freshBind",0);P(this,"boxedNow",new Set);this.res=e}irTypeFrom(e){let t=ie(e);switch(t.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return t.name;case"Enum":return this.enumIrName(t);case"List":return`List<${this.irTypeFrom(t.elem)}>`;case"Map":return`Map<${this.irTypeFrom(t.key)},${this.irTypeFrom(t.value)}>`;case"Set":return`Set<${this.irTypeFrom(t.elem)}>`;case"Tuple":{let s=t.elems.map(i=>this.irTypeFrom(i)),r=`__Tuple_${s.map(i=>i.replace(/[^A-Za-z0-9]/g,"_")).join("__")}`;if(!this.extraStructs.has(r)){this.tupleParts.set(r,s);let i={name:r,fields:s.map((a,p)=>({name:`_${p}`,type:a}))};this.extraStructs.set(r,i)}return r}case"Fn":return`fn(${t.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(t.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${x(t)} to IR`)}}irType(e,t){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(Z(e,t))}typeKey(e){return x(ie(e))}mangleType(e){let t=ie(e);return t.kind==="List"?`List_${this.mangleType(t.elem)}`:t.kind==="Map"?`Map_${this.mangleType(t.key)}_${this.mangleType(t.value)}`:t.kind==="Set"?`Set_${this.mangleType(t.elem)}`:t.kind==="Tuple"?`Tuple_${t.elems.map(s=>this.mangleType(s)).join("_")}`:t.kind==="Enum"&&t.args.length>0?`${t.name}_${t.args.map(s=>this.mangleType(s)).join("_")}`:t.kind==="Enum"||t.kind==="Struct"?t.name.replace(/[^A-Za-z0-9]/g,"_"):t.kind==="Fn"?`Fn_${t.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(t.ret)}`:x(t).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(e){if(e.args.length===0)return e.name;let t=this.typeKey(e),s=this.enumNames.get(t);if(s)return s;let r=`${e.name}__${e.args.map(n=>this.mangleType(n)).join("__")}`;this.enumNames.set(t,r);let i=this.res.enums.get(e.name);if(!i||!i.typeParams)throw new Error(`internal error: cannot specialize enum ${e.name}`);let a=new Map;i.typeParams.forEach((n,h)=>a.set(n,e.args[h]??J()));let p=i.variants.map(n=>({name:n.name,fields:n.fields.map(h=>Z(h,a))}));return this.enumShapes.set(r,{base:e.name,variants:p}),this.extraEnums.push({name:r,variants:p.map(n=>({name:n.name,fields:n.fields.map(h=>this.irTypeFrom(h))}))}),r}enumShape(e){let t=this.enumShapes.get(e);if(t)return t;let s=this.res.enums.get(e);if(!s)throw new Error(`internal error: unknown enum ${e}`);return{base:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields}))}}matchPattern(e,t,s){let r=T(e),i=ie(t);if(r.kind==="Param"){s.set(r.name,i);return}if(r.kind==="List"&&i.kind==="List"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Map"&&i.kind==="Map"&&(this.matchPattern(r.key,i.key,s),this.matchPattern(r.value,i.value,s)),r.kind==="Set"&&i.kind==="Set"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Tuple"&&i.kind==="Tuple")for(let a=0;a<r.elems.length&&a<i.elems.length;a++)this.matchPattern(r.elems[a],i.elems[a],s);if(r.kind==="Fn"&&i.kind==="Fn"){for(let a=0;a<r.params.length&&a<i.params.length;a++)this.matchPattern(r.params[a],i.params[a],s);this.matchPattern(r.ret,i.ret,s)}}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let t=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||t.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(i=>this.irTypeFrom(i))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return e.push(...this.extraStructs.values()),{functions:this.functions,structs:e,enums:[...t,...this.extraEnums]}}buildFunction(e,t,s){let r=e.params.map((c,d)=>({name:e.paramNames[d],type:this.irType(c,s)})),i=this.irType(e.returnType,s),a=this.boxedNow,p=new Set(this.res.boxedLocals.get(e)??[]);for(let c of e.captures)c.boxed&&p.add(c.name);this.boxedNow=p;let n=this.block(e.decl.body,s);this.boxedNow=a;let h={name:t,params:r,returnType:i,body:n,pos:e.decl.name.pos};return e.captures.length>0&&(h.captures=e.captures.map(c=>{let d=this.irType(c.type,s);return{name:c.name,type:c.boxed?`List<${d}>`:d}})),h}instantiate(e,t,s){let r=`${e.name}$${t.map(p=>this.typeKey(p)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let i=new Map;e.typeParams.forEach((p,n)=>i.set(p,ie(t[n])));let a={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(a),Object.assign(a,this.buildFunction(e,r,i)),r}block(e,t){let s=[];for(let r of e.stmts)r.kind!=="nested_fn"&&s.push(...this.stmt(r,t));return{stmts:s}}ifStmt(e,t){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,t):s={stmts:[...this.stmt(e.else,t)]}),{kind:"if",cond:this.expr(e.cond,t),then:this.block(e.then,t),else:s,pos:e.pos}}destructurePattern(e,t,s,r){if(e.kind==="wildcard")return[];if(e.kind==="name")return[{kind:"let",name:e.name.name,mutable:s,type:$(t),init:t,pos:e.name.pos}];let i=$(t),a=this.tupleParts.get(i);if(!a)throw new Error(`internal error: cannot destructure non-tuple IR type ${i}`);let p=[];for(let n=0;n<e.elems.length;n++){let h={kind:"field",base:t,field:`_${n}`,type:a[n],pos:r};if(e.elems[n].kind==="tuple"){let c=`__pat_${this.freshBind++}`;p.push({kind:"let",name:c,mutable:!1,type:a[n],init:h,pos:r}),p.push(...this.destructurePattern(e.elems[n],{kind:"var",name:c,type:a[n],pos:r},s,r))}else p.push(...this.destructurePattern(e.elems[n],h,s,r))}return p}stmt(e,t){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,t),r=e.kind==="var";if(e.pattern.kind==="name"){let n=e.pattern.name.name;if(this.boxedNow.has(n)){let h=$(s),c=`List<${h}>`,d={kind:"list",elems:[s],elemType:h,type:c,pos:e.init.pos};return[{kind:"let",name:n,mutable:r,type:c,init:d,pos:e.pattern.name.pos}]}return[{kind:"let",name:e.pattern.name.name,mutable:r,type:$(s),init:s,pos:e.pattern.name.pos}]}if(e.pattern.kind==="wildcard")return[{kind:"expr",expr:s,pos:e.pos}];let i=`__pat_${this.freshBind++}`,a={kind:"let",name:i,mutable:!1,type:$(s),init:s,pos:e.pos},p={kind:"var",name:i,type:$(s),pos:e.pos};return[a,...this.destructurePattern(e.pattern,p,r,e.pos)]}case"assign":{let s=this.expr(e.value,t),r=e.target;if(r.kind==="field"){let i=this.expr(r,t);return[{kind:"field_assign",target:i,field:r.field.name,fieldType:$(i),value:s,pos:e.pos}]}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");if(this.boxedNow.has(r.name)){let i=$(s),a=`List<${i}>`,p={kind:"var",name:r.name,type:a,pos:r.pos},n={kind:"int",value:0n,pos:e.pos};return[{kind:"expr",expr:{kind:"list_set",list:p,index:n,value:s,elemType:i,pos:e.pos},pos:e.pos}]}return[{kind:"assign",name:r.name,type:$(s),value:s,pos:e.pos}]}case"if":return[this.ifStmt(e,t)];case"while":return[{kind:"while",cond:this.expr(e.cond,t),body:this.block(e.body,t),pos:e.pos}];case"for":{let s=this.expr(e.iterable,t),r=te($(s));if(r===null)throw new Error("internal error: for loop over a non-list");let i=this.block(e.body,t);if(e.pattern.kind==="name")return[{kind:"for",varName:e.pattern.name.name,varType:r,iterable:s,body:i,pos:e.pos}];let a=`__for_${this.freshBind++}`,p={kind:"var",name:a,type:r,pos:e.pos},n=e.pattern.kind==="tuple"?this.destructurePattern(e.pattern,p,!1,e.pos):[];return[{kind:"for",varName:a,varType:r,iterable:s,body:{stmts:[...n,...i.stmts]},pos:e.pos}]}case"return":{if(!e.value)return[{kind:"return",value:null,valueType:"Unit",pos:e.pos}];let s=this.expr(e.value,t);return[{kind:"return",value:s,valueType:$(s),pos:e.pos}]}case"break":return[{kind:"break",pos:e.pos}];case"continue":return[{kind:"continue",pos:e.pos}];case"expr_stmt":return[{kind:"expr",expr:this.expr(e.expr,t),pos:e.pos}];case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,t){return this.irType(this.res.exprTypes.get(e),t)}instantiateCall(e,t,s){let r=this.res.callTargets.get(e),i=this.res.callTypeArgs.get(e);if(i){let n=i.map(h=>ie(Z(h,s)));return this.instantiate(r,n,e.pos)}let a=new Map;for(let n=0;n<r.params.length;n++){let h=Z(this.res.exprTypes.get(e.args[n]),s);this.matchPattern(r.params[n],h,a)}let p=r.typeParams.map(n=>{let h=a.get(n);if(!h)throw new Error(`internal error: cannot infer type parameter ${n} of ${r.name}`);return ie(h)});return this.instantiate(r,p,e.pos)}makeClosure(e,t,s,r,i){let a=e.captures.map(p=>{let n=this.irType(p.type,r),h=p.boxed?`List<${n}>`:n;return{name:p.name,type:h,value:{kind:"var",name:p.name,type:h,pos:s}}});return{kind:"closure",fnName:i??e.name,fnType:t,captures:a,type:t,pos:s}}concatExpr(e,t,s){return{kind:"binary",op:"+",left:e,right:t,type:"String",operandType:"String",pos:s}}unwrapExpr(e,t,s){let r=this.expr(e.base,s),i=this.exprType(e,s),a=e.method.name;if(a!=="unwrap"&&a!=="expect")return this.optionResultMethod(e,t,r,i,s);let p=` at ${e.method.pos.file}:${e.method.pos.line}`,n=t.name==="Option",h=`__unwrap_${this.freshBind++}`,c={kind:"var",name:h,type:i,pos:e.pos},d;if(a==="unwrap")if(n)d={kind:"string",value:`called unwrap on Option::None${p}`,pos:e.pos};else if(this.irTypeFrom(t.args[1]??J())==="String"){let C={kind:"var",name:h,type:"String",pos:e.pos};d=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:e.pos},C,e.pos),{kind:"string",value:p,pos:e.pos},e.pos)}else d={kind:"string",value:`called unwrap on Result::Err${p}`,pos:e.pos};else{let R=this.expr(e.args[0],s);if(n)d=this.concatExpr(R,{kind:"string",value:p,pos:e.pos},e.pos);else if(this.irTypeFrom(t.args[1]??J())==="String"){let B={kind:"var",name:h,type:"String",pos:e.pos},S=this.concatExpr(R,{kind:"string",value:": ",pos:e.pos},e.pos);d=this.concatExpr(this.concatExpr(S,B,e.pos),{kind:"string",value:p,pos:e.pos},e.pos)}else d=this.concatExpr(R,{kind:"string",value:p,pos:e.pos},e.pos)}let f={kind:"builtin",name:"panic",args:[d],argTypes:["String"],type:i,pos:e.method.pos},m=n?"Some":"Ok",y=n?"None":"Err",w=n?"String":this.irTypeFrom(t.args[1]??J());return{kind:"match",scrutinee:r,scrutineeType:$(r),arms:[{variant:m,variantIndex:0,bindings:[{name:h,type:i}],body:c},{variant:y,variantIndex:1,bindings:n?[]:[{name:h,type:w}],body:f}],type:i,pos:e.pos}}irVariant(e,t,s,r,i,a){return{kind:"variant",enumName:e,variant:t,variantIndex:s,args:r,type:i,pos:a}}applyFn(e,t,s,r){let i=$(e);return{kind:"call_fn",callee:e,fnType:i,args:[t],type:s,pos:r}}optionResultMethod(e,t,s,r,i){let a=e.method.name,p=t.name==="Option",n=$(s),h=p?this.irTypeFrom(t.args[0]??J()):this.irTypeFrom(t.args[0]??J()),c=p?"Unit":this.irTypeFrom(t.args[1]??J()),d=p?"Some":"Ok",f=p?"None":"Err",m=ie(Z(this.res.exprTypes.get(e),i)),y=m.kind==="Enum"&&m.args.length>0?this.irTypeFrom(m.args[0]):r,w=m.kind==="Enum"&&m.args.length>1?this.irTypeFrom(m.args[1]):c,R=e.pos,C=(U,V,ne,Ae)=>({variant:U,variantIndex:V,bindings:ne,body:Ae}),B=`__or_${this.freshBind++}`,S=`__or_e_${this.freshBind++}`,k={kind:"var",name:B,type:h,pos:R},E={kind:"var",name:S,type:c,pos:R},q=U=>({kind:"bool",value:U,pos:R}),O=`__or_none_${this.freshBind++}`,Q={kind:"var",name:O,type:"Unit",pos:R},D=U=>({kind:"match",scrutinee:s,scrutineeType:n,arms:U,type:r,pos:R});if(a==="unwrap_or"){let U=this.expr(e.args[0],i);return D(p?[C(d,0,[{name:B,type:h}],k),C(f,1,[],U)]:[C(d,0,[{name:B,type:h}],k),C(f,1,[{name:S,type:c}],U)])}if(a==="is_some"||a==="is_none"){let U=a==="is_some";return D([C("Some",0,[{name:O,type:h}],q(U)),C("None",1,[],q(!U))])}if(a==="is_ok"||a==="is_err"){let U=a==="is_ok";return D([C("Ok",0,[{name:O,type:h}],q(U)),C("Err",1,[{name:O,type:c}],q(!U))])}if(a==="map"){let U=this.expr(e.args[0],i);if(p){let ne=this.applyFn(U,k,y,R);return D([C("Some",0,[{name:B,type:h}],this.irVariant(r,"Some",0,[ne],r,R)),C("None",1,[],this.irVariant(r,"None",1,[],r,R))])}let V=this.applyFn(U,k,y,R);return D([C("Ok",0,[{name:B,type:h}],this.irVariant(r,"Ok",0,[V],r,R)),C("Err",1,[{name:S,type:c}],this.irVariant(r,"Err",1,[E],r,R))])}if(a==="map_err"){let U=this.expr(e.args[0],i),V=this.applyFn(U,E,w,R);return D([C("Ok",0,[{name:B,type:h}],this.irVariant(r,"Ok",0,[k],r,R)),C("Err",1,[{name:S,type:c}],this.irVariant(r,"Err",1,[V],r,R))])}if(a==="and_then"){let U=this.expr(e.args[0],i);if(p){let ne=this.applyFn(U,k,r,R);return D([C("Some",0,[{name:B,type:h}],ne),C("None",1,[],this.irVariant(r,"None",1,[],r,R))])}let V=this.applyFn(U,k,r,R);return D([C("Ok",0,[{name:B,type:h}],V),C("Err",1,[{name:S,type:c}],this.irVariant(r,"Err",1,[E],r,R))])}if(a==="ok_or"){let U=this.expr(e.args[0],i);return D([C("Some",0,[{name:B,type:h}],this.irVariant(r,"Ok",0,[k],r,R)),C("None",1,[],this.irVariant(r,"Err",1,[U],r,R))])}throw new Error(`internal error: unknown Option/Result method ${a}`)}tupleStrFn(e,t){let s=this.tupleStrFns.get(e);if(s)return s;let r=this.tupleParts.get(e);if(!r)throw new Error(`internal error: ${e} is not a tuple struct`);let i=`__vel_tuple_str_${this.tupleStrFns.size}`;this.tupleStrFns.set(e,i);let a={kind:"var",name:"__t",type:e,pos:t},p=[{kind:"string",value:"(",pos:t}];for(let c=0;c<r.length;c++){c>0&&p.push({kind:"string",value:", ",pos:t});let d={kind:"field",base:a,field:`_${c}`,type:r[c],pos:t};this.tupleParts.has(r[c])?p.push(this.tupleStrCall(d,t)):p.push({kind:"builtin",name:"str",args:[d],argTypes:[r[c]],type:"String",pos:t})}p.push({kind:"string",value:")",pos:t});let n=p[0];for(let c=1;c<p.length;c++)n=this.concatExpr(n,p[c],t);let h={name:i,params:[{name:"__t",type:e}],returnType:"String",body:{stmts:[{kind:"return",value:n,valueType:"String",pos:t}]},pos:t};return this.functions.push(h),i}tupleStrCall(e,t){let s=$(e);return{kind:"call",name:this.tupleStrFn(s,t),args:[e],type:"String",pos:t}}makeBuiltinClosure(e,t,s){let{params:r,ret:i}=ze(t),a=r.map((d,f)=>`__bp${f}`),p=r.map((d,f)=>({kind:"var",name:a[f],type:d,pos:s})),n=`__vel_builtin_${e}_${this.builtinWrapperCount++}`,h;if(e==="print")h={kind:"print",arg:p[0],argType:r[0],pos:s};else if(e==="push"){let d=te(r[0]);if(d===null)throw new Error("internal error: push builtin value without a list");h={kind:"push",list:p[0],value:p[1],elemType:d,pos:s}}else if(e==="map"||e==="filter"){let d=te(r[0]);if(d===null)throw new Error(`internal error: ${e} builtin value without a list`);let f=r[1];if(e==="map"){let m=te(i);if(m===null)throw new Error("internal error: map builtin value without a list result");h={kind:"map",list:p[0],fn:p[1],fnType:f,elemType:d,outType:m,type:i,pos:s}}else h={kind:"filter",list:p[0],fn:p[1],fnType:f,elemType:d,type:i,pos:s}}else if(e==="fold"){let d=te(r[0]);if(d===null)throw new Error("internal error: fold builtin value without a list");h={kind:"fold",list:p[0],init:p[1],fn:p[2],fnType:r[2],elemType:d,accType:r[1],type:i,pos:s}}else h={kind:"builtin",name:e==="to_string"?"str":e,args:p,argTypes:r,type:i,pos:s};let c=i==="Unit"?[{kind:"expr",expr:h,pos:s}]:[{kind:"return",value:h,valueType:i,pos:s}];return this.functions.push({name:n,params:r.map((d,f)=>({name:a[f],type:d})),returnType:i,body:{stmts:c},pos:s}),{kind:"closure",fnName:n,fnType:t,captures:[],type:t,pos:s}}makeMethodRefClosure(e,t,s){let r=this.exprType(e,s),i=this.expr(e.base,s),a=$(i),p=t.params.slice(1).map((m,y)=>({name:`__mp${y}`,type:this.irType(m,s)})),n=this.irType(t.returnType,s),h=`__vel_mref_${this.methodRefCount++}`,c={kind:"var",name:"__self",type:a,pos:e.pos},d=p.map(m=>({kind:"var",name:m.name,type:m.type,pos:e.pos})),f={kind:"call",name:t.name,args:[c,...d],type:n,pos:e.pos};return this.functions.push({name:h,params:p,returnType:n,body:{stmts:[{kind:"return",value:f,valueType:n,pos:e.pos}]},captures:[{name:"__self",type:a}],pos:e.pos}),{kind:"closure",fnName:h,fnType:r,captures:[{name:"__self",type:a,value:i}],type:r,pos:e.pos}}expr(e,t){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":{if(this.res.builtinValues.get(e))return this.makeBuiltinClosure(e.name,this.exprType(e,t),e.pos);let r=this.res.genericRefs.get(e);if(r){let a=r.typeArgs.map(n=>ie(Z(n,t))),p=this.instantiate(r.sig,a,e.pos);return this.makeClosure(r.sig,this.exprType(e,t),e.pos,t,p)}let i=this.res.fnRefs.get(e);if(i)return this.makeClosure(i,this.exprType(e,t),e.pos,t);if(this.boxedNow.has(e.name)){let a=this.exprType(e,t),p=`List<${a}>`,n={kind:"var",name:e.name,type:p,pos:e.pos},h={kind:"int",value:0n,pos:e.pos};return{kind:"index",base:n,index:h,baseType:p,elemType:a,type:a,pos:e.pos}}return{kind:"var",name:e.name,type:this.exprType(e,t),pos:e.pos}}case"method_call":{let s=this.res.fieldCalls.get(e);if(s){let c={kind:"field",base:this.expr(e.base,t),field:e.method.name,type:this.irType(s,t),pos:e.method.pos},d=e.args.map(f=>this.expr(f,t));return{kind:"call_fn",callee:c,fnType:$(c),args:d,type:this.exprType(e,t),pos:e.pos}}let r=T(this.res.exprTypes.get(e.base));if(r.kind==="Enum"&&(r.name==="Result"||r.name==="Option"))return this.unwrapExpr(e,r,t);let i=ie(Z(this.res.exprTypes.get(e.base),t));if(i.kind==="List"&&(e.method.name==="map"||e.method.name==="filter"||e.method.name==="fold")){let h=this.expr(e.base,t),c=this.irTypeFrom(i.elem),d=this.exprType(e,t);if(e.method.name==="fold"){let y=this.expr(e.args[0],t),w=this.expr(e.args[1],t);return{kind:"fold",list:h,init:y,fn:w,fnType:$(w),elemType:c,accType:$(y),type:d,pos:e.pos}}let f=this.expr(e.args[0],t),m=$(f);if(e.method.name==="map"){let y=ze(m).ret;return{kind:"map",list:h,fn:f,fnType:m,elemType:c,outType:y,type:d,pos:e.pos}}return{kind:"filter",list:h,fn:f,fnType:m,elemType:c,type:d,pos:e.pos}}if(i.kind==="Map"||i.kind==="Set"){let h=i.kind==="Map"?"map":"set",c=i.kind==="Map"?this.irTypeFrom(i.key):this.irTypeFrom(i.elem),d=i.kind==="Map"?this.irTypeFrom(i.value):"Bool",f=e.method.name;return{kind:"collection",container:h,op:f,base:this.expr(e.base,t),args:e.args.map(m=>this.expr(m,t)),keyType:c,valueType:d,type:this.exprType(e,t),pos:e.pos}}let a=this.res.methodCalls.get(e),p=this.expr(e.base,t),n=e.args.map(h=>this.expr(h,t));return{kind:"call",name:a.name,args:[p,...n],type:this.exprType(e,t),pos:e.pos}}case"call":{if(e.calleeExpr){let c=e.args.map(m=>this.expr(m,t)),d=this.expr(e.calleeExpr,t),f=$(d);return{kind:"call_fn",callee:d,fnType:f,args:c,type:this.exprType(e,t),pos:e.pos}}if(e.callee==="print"){let c=this.expr(e.args[0],t);return this.tupleParts.has($(c))?{kind:"print",arg:this.tupleStrCall(c,e.pos),argType:"String",pos:e.pos}:{kind:"print",arg:c,argType:$(c),pos:e.pos}}if((e.callee==="str"||e.callee==="to_string")&&e.args.length===1){let c=this.expr(e.args[0],t);if(this.tupleParts.has($(c)))return this.tupleStrCall(c,e.pos)}if(e.callee==="push"){let c=this.expr(e.args[0],t),d=this.expr(e.args[1],t),f=te($(c));if(f===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:c,value:d,elemType:f,pos:e.pos}}if(Js.has(e.callee)){let c=e.args.map(d=>this.expr(d,t));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:c,argTypes:c.map(d=>$(d)),type:this.exprType(e,t),pos:e.pos}}if(e.callee==="map"||e.callee==="filter"){let c=this.expr(e.args[0],t),d=this.expr(e.args[1],t),f=$(d),m=te($(c));if(m===null)throw new Error("internal error: map/filter over a non-list");let y=this.exprType(e,t);if(e.callee==="map"){let w=ze(f).ret;return{kind:"map",list:c,fn:d,fnType:f,elemType:m,outType:w,type:y,pos:e.pos}}return{kind:"filter",list:c,fn:d,fnType:f,elemType:m,type:y,pos:e.pos}}if(e.callee==="fold"){let c=this.expr(e.args[0],t),d=this.expr(e.args[1],t),f=this.expr(e.args[2],t),m=$(f),y=te($(c));if(y===null)throw new Error("internal error: fold over a non-list");let w=$(d);return{kind:"fold",list:c,init:d,fn:f,fnType:m,elemType:y,accType:w,type:this.exprType(e,t),pos:e.pos}}let s=e.args.map(c=>this.expr(c,t)),r=this.res.mathCalls.get(e);if(r!==void 0)return r==="PI"||r==="E"?{kind:"float",value:r==="PI"?Math.PI:Math.E,pos:e.pos}:{kind:"builtin",name:`math.${r}`,args:s,argTypes:s.map(c=>$(c)),type:this.exprType(e,t),pos:e.pos};let i=this.res.webCalls.get(e);if(i!==void 0)return{kind:"web",op:i,args:s,type:this.exprType(e,t),pos:e.pos};let a=this.res.ioCalls.get(e);if(a!==void 0)return{kind:"io",op:a,args:s,type:this.exprType(e,t),pos:e.pos};let p=this.res.valueCalls.get(e);if(p!==void 0){let c=this.irType(p,t);return{kind:"call_fn",callee:{kind:"var",name:e.callee,type:c,pos:e.calleePos},fnType:c,args:s,type:this.exprType(e,t),pos:e.pos}}let n=this.res.callTargets.get(e);if(n.captures.length>0){let c=this.irType({kind:"Fn",params:n.params,ret:n.returnType},t);return{kind:"call_fn",callee:this.makeClosure(n,c,e.calleePos,t),fnType:c,args:s,type:this.exprType(e,t),pos:e.pos}}return{kind:"call",name:n.typeParams.length>0?this.instantiateCall(e,s,t):n.name,args:s,type:this.exprType(e,t),pos:e.pos}}case"unary":{let s=this.expr(e.operand,t);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,t),operandType:$(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,t),r=this.expr(e.right,t),i=this.res.tensorBinary.get(e);if(i!==void 0){let a=i==="scale_rev";return{kind:"call",name:tn+(a?"scale":i),args:a?[r,s]:[s,r],type:this.exprType(e,t),pos:e.pos}}if(e.op==="=="||e.op==="!="){let a=ie(Z(this.res.exprTypes.get(e.left),t));if(a.kind==="List"||a.kind==="Map"||a.kind==="Set"||a.kind==="Tuple"){let p={kind:"builtin",name:"eq",args:[s,r],argTypes:[$(s),$(r)],type:"Bool",pos:e.pos};return e.op==="=="?p:{kind:"unary",op:"!",operand:p,type:"Bool",operandType:"Bool",pos:e.pos}}}return{kind:"binary",op:e.op,left:s,right:r,type:this.exprType(e,t),operandType:$(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),r=e.fields.map(i=>{let a=s.fields.find(p=>p.name===i.name.name);return{name:i.name.name,type:this.irType(a.type,t),value:this.expr(i.value,t)}});return{kind:"struct_lit",name:e.structName,fields:r,type:e.structName,pos:e.pos}}case"field":{let s=this.res.methodRefs.get(e);if(s)return this.makeMethodRefClosure(e,s,t);let r=this.expr(e.base,t),i=/^[0-9]+$/.test(e.field.name)?`_${e.field.name}`:e.field.name;return{kind:"field",base:r,field:i,type:this.exprType(e,t),pos:e.pos}}case"tuple":{let s=this.exprType(e,t),r=this.tupleParts.get(s);if(!r)throw new Error(`internal error: tuple expression has non-tuple type ${s}`);let i=e.elems.map((a,p)=>({name:`_${p}`,type:r[p],value:this.expr(a,t)}));return{kind:"struct_lit",name:s,fields:i,type:s,pos:e.pos}}case"fn_expr":{let s=this.res.lambdaSigs.get(e);if(!s)throw new Error("internal error: anonymous function has no signature");let r=this.exprType(e,t);return this.makeClosure(s,r,e.pos,t)}case"variant":{let s=ie(Z(this.res.exprTypes.get(e),t));if(s.kind==="Map"||s.kind==="Set"){let n=s.kind==="Map"?"map":"set",h=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),c=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:n,op:"new",base:null,args:[],keyType:h,valueType:c,type:this.irTypeFrom(s),pos:e.pos}}let r=this.exprType(e,t),a=this.enumShape(r).variants.findIndex(n=>n.name===e.variant.name),p=e.args.map(n=>this.expr(n,t));return{kind:"variant",enumName:r,variant:e.variant.name,variantIndex:a,args:p,type:r,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,t),r=$(s),i=this.enumShape(r),a=e.arms.map(p=>{let n=i.variants.findIndex(d=>d.name===p.pattern.variant.name),h=i.variants[n],c=p.pattern.bindings.map((d,f)=>({name:d.name,type:this.irType(h.fields[f],t)}));return{variant:h.name,variantIndex:n,bindings:c,body:this.expr(p.body,t)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:a,type:this.exprType(e,t),pos:e.pos}}case"try":{let s=this.expr(e.expr,t),r=$(s),i=T(this.res.exprTypes.get(e.expr));if(i.kind!=="Enum"||i.name!=="Result"&&i.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:r,enumKind:i.name==="Result"?"result":"option",type:this.exprType(e,t),pos:e.pos}}case"list":{let s=this.exprType(e,t),r=te(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(i=>this.expr(i,t)),elemType:r,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,t),r=this.expr(e.index,t),i=$(s),a=te(i);if(a===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:i,elemType:a,type:this.exprType(e,t),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,t),r=this.expr(e.thenExpr,t),i=this.expr(e.elseExpr,t);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:i,type:this.exprType(e,t),pos:e.pos}}case"interp":{let s=[];for(let i of e.parts)if(typeof i=="string")s.push({kind:"string",value:i,pos:e.pos});else{let a=this.expr(i,t);$(a)==="String"?s.push(a):this.tupleParts.has($(a))?s.push(this.tupleStrCall(a,i.pos)):s.push({kind:"builtin",name:"str",args:[a],argTypes:[$(a)],type:"String",pos:i.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let r=s[0];for(let i=1;i<s.length;i++){let a=s[i];r={kind:"binary",op:"+",left:r,right:a,type:"String",operandType:"String",pos:e.pos}}return r}}}};function ps(u){let e=new ot(u).build();return ls(e),e}function Mn(u){return!1}function us(u){throw new Error("file imports are not available in the browser playground")}function Je(...u){let e="";for(let s of u)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let t=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?t.pop():t.push(s));return(e.startsWith("/")?"/":"")+t.join("/")}function dn(u){let e=u.lastIndexOf("/");return e<0?".":e===0?"/":u.slice(0,e)}function hn(u){let e=u.lastIndexOf("/");return e<0?u:u.slice(e+1)}function cs(u){return String(u).replace(/^file:\/\//,"")}var Gs={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Xs(u){return Gs[u]}function ds(u,e){let t=[],s=e.length,r=0,i=1,a=1,p=()=>({file:u,line:i,col:a,offset:r}),n=()=>{let c=e[r];return r+=1,c===`
`?(i+=1,a=1):a+=1,c},h=(c,d,f,m,y)=>{let w={kind:c,text:e.slice(m,r),line:d,col:f,offset:m,endOffset:r,endCol:a};y!==void 0&&(w.str=y),t.push(w)};for(;r<s;){let c=e[r];if(c===" "||c==="	"||c==="\r"){n();continue}if(c===`
`){let y=i,w=a,R=r;n(),h("newline",y,w,R);continue}if(c==="/"&&e[r+1]==="/"){for(;r<s&&e[r]!==`
`;)n();continue}if(c==="/"&&e[r+1]==="*"){let y=p();n(),n();let w=!1;for(;r<s;){if(e[r]==="*"&&e[r+1]==="/"){n(),n(),w=!0;break}n()}if(!w)throw _("E0104","unterminated block comment",y,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(c)){let y=i,w=a,R=r;for(;r<s&&/[A-Za-z0-9_]/.test(e[r]);)n();let C=e.slice(R,r),B=Xs(C);h(B??"ident",y,w,R);continue}if(/[0-9]/.test(c)){let y=i,w=a,R=r;if(t[t.length-1]?.kind==="."){for(;r<s&&/[0-9_]/.test(e[r]);)n();h("int",y,w,R);continue}let C=!1,B=()=>{for(;r<s&&/[0-9_]/.test(e[r]);)n()};if(B(),e[r]==="."&&/[0-9]/.test(e[r+1]??"")&&(C=!0,n(),B()),e[r]==="e"||e[r]==="E"){let k=e[r+1]??"",E=e[r+2]??"";(/[0-9]/.test(k)||(k==="+"||k==="-")&&/[0-9]/.test(E))&&(C=!0,n(),(e[r]==="+"||e[r]==="-")&&n(),B())}if(r<s&&/[A-Za-z_]/.test(e[r]))throw _("E0105","invalid number literal",{file:u,line:y,col:w,offset:R},r-R,"numbers cannot contain letters; use `_` to separate digits");let S=e.slice(R,r);if(/__|^_|_$|_\.|\._/.test(S))throw _("E0105","invalid number literal",{file:u,line:y,col:w,offset:R},S.length,"`_` can only separate digits");h(C?"float":"int",y,w,R);continue}if(c==='"'){let y=i,w=a,R=r;n();let C="",B=!1;for(;r<s;){let S=e[r];if(S==='"'){n(),B=!0;break}if(S===`
`)break;if(S==="\\"){let k=i,E=a,q=r;if(n(),r>=s)break;let O=n();switch(O){case"{":C+="\uE001";break;case"}":C+="\uE002";break;case"n":C+=`
`;break;case"t":C+="	";break;case"r":C+="\r";break;case"\\":C+="\\";break;case'"':C+='"';break;case"0":C+="\0";break;default:throw _("E0103",`invalid escape sequence \`\\${O}\``,{file:u,line:k,col:E,offset:q},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}C+=n()}if(!B)throw _("E0102","unterminated string literal",{file:u,line:y,col:w,offset:R},1,'add a closing `"` on the same line');h("string",y,w,R,C);continue}let d=e.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(d)){let y=i,w=a,R=r;n(),n(),h(d,y,w,R);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(c)){let y=i,w=a,R=r;n(),h(c,y,w,R);continue}throw _("E0101",`unexpected character \`${c}\``,p(),1,"remove the character or check for a typo")}return t.push({kind:"eof",text:"",line:i,col:a,offset:r,endOffset:r,endCol:a}),t}var hs=["pub"],_s={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function ge(u,e){return u==="eof"?"end of file":u==="newline"?"end of line":u==="string"?"a string":u==="ident"?`\`${e}\``:`\`${e}\``}var jn=class{constructor(e,t){P(this,"tokens");P(this,"i",0);P(this,"file");P(this,"noStructLit",!1);this.file=e,this.tokens=ds(e,t)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,t,s){let r=this.peek();if(r.kind===e)return this.advance();throw _("E0201",`expected ${t}, found ${ge(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(e){let t=this.peek();if(t.kind==="ident")return this.advance(),{name:t.text,pos:this.posOf(t),endCol:t.endCol};throw hs.includes(t.kind)||t.kind==="match"?_("E0202",`\`${t.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(t),t.text.length,"rename it or see docs/spec/02-syntax.md"):_("E0201",`expected ${e}, found ${ge(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}parseProgram(){let e=[],t=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw _("E0202",`expected a newline after the import, found ${ge(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let a=this.advance();r=this.posOf(a),this.expect("[","`[` after `#`");let p=this.peek();if(p.kind!=="ident"||p.text!=="test")throw _("E0202",`unknown attribute \`${p.text}\``,this.posOf(p),Math.max(1,p.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let i=this.peek();if(i.kind==="fn"){let a=this.parseFn();s&&(a.test=!0),t.push(a)}else if(i.kind==="struct"){if(s)throw _("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");t.push(this.parseStruct())}else if(i.kind==="enum"){if(s)throw _("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");t.push(this.parseEnum())}else throw s?_("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`"):i.kind==="import"?_("E0203","imports must come before other items",this.posOf(i),i.text.length,"move all `import` lines to the top of the file"):i.kind==="as"?_("E0203","`as` is only used in `import name as alias`",this.posOf(i),i.text.length):hs.includes(i.kind)?_("E0203",`\`${i.text}\` declarations are planned and not supported yet`,this.posOf(i),i.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):_("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(i),Math.max(1,i.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let a=this.peek();throw _("E0202",`expected a newline after the declaration, found ${ge(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}this.skipSeparators()}return{imports:e,items:t}}parseImport(){let e=this.expect("import","`import`"),t=this.expectIdent("a module name after `import`"),s=t.name;for(;this.check("::")||this.check("/");){let i=this.check("::")?"::":"/";this.advance();let a=this.expectIdent("a module name part after `::`");s+=i+a.name}s!==t.name&&(t.name=s,t.pos={...t.pos});let r=null;return this.check("as")&&(this.advance(),r=this.expectIdent("a module alias after `as`")),{kind:"import",module:t,alias:r,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),t=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw _("E0202","unexpected end of file: the struct field list is not closed",t.pos,t.name.length,"add a `}` after the last field");let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let a=this.parseType();if(s.push({name:i,type:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw _("E0202",`expected \`,\` or a newline after the field, found ${ge(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:t,fields:s,pos:this.posOf(e),endCol:t.endCol,closeOffset:r.offset}}parseEnum(){let e=this.expect("enum","`enum`"),t=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw _("E0202","unexpected end of file: the enum variant list is not closed",t.pos,t.name.length,"add a `}` after the last variant");let i=this.expectIdent("a variant name"),a=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:i,fields:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw _("E0202",`expected \`,\` or a newline after the variant, found ${ge(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:t,variants:s,pos:this.posOf(e),endCol:t.endCol,closeOffset:r.offset}}parseFn(){let e=this.expect("fn","`fn`"),t=null;if(this.check("(")){this.advance(),this.skipNewlines();let n=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let h=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),t={name:n,type:h,pos:n.pos},this.skipNewlines()}let s=this.expectIdent(t?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let n=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let h=this.parseType();if(i.push({name:n,type:h,pos:n.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let a=null;this.match("->")&&(this.skipNewlines(),a=this.parseType()),this.skipNewlines();let p=this.parseBlock();return{kind:"fn",name:s,receiver:t,typeParams:r,params:i,returnType:a,body:p,pos:this.posOf(e),endCol:p.endCol}}parseType(){let e=this.peek();if(e.kind==="("){let i=this.advance(),a=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let p=this.expect(")","`)` to close the tuple type");if(a.length<2)throw _("E0329","a tuple type needs at least two element types",this.posOf(i),1,"write `(Int, String)`; a single type in parentheses is just that type");return{name:"tuple",args:a,pos:this.posOf(i),endCol:p.endCol}}if(e.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let a=this.parseType();return{name:"fn",args:i,fnReturn:a,pos:this.posOf(e),endCol:e.endCol}}if(e.kind!=="ident")throw _("E0201",`expected a type, found ${ge(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let t=[e.text];for(;this.check("::");)this.advance(),t.push(this.expectIdent("a type name after `::`").name);let s=t.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),t=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw _("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let r=this.parseStmt();if(t.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let i=this.peek();throw _("E0202",`expected a newline or \`;\` after the statement, found ${ge(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:t,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw _("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw _("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.advance(),i={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let a={kind:"field",base:s,field:i,pos:this.posOf(e)},p=this.parseExpr();return{kind:"assign",target:a,value:p,pos:this.posOf(e)}}let t=this.parseExpr();return{kind:"expr_stmt",expr:t,pos:t.pos}}parseFor(){let e=this.expect("for","`for`"),t=this.parseBindPattern("a loop variable or tuple pattern");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let i=this.parseBlock();return{kind:"for",pattern:t,iterable:r,body:i,pos:this.posOf(e),endCol:e.endCol}}parseBindPattern(e){if(this.peek().kind==="("){let r=this.advance(),i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseBindPattern("a binding name or nested tuple pattern")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let a=this.expect(")","`)` to close the tuple pattern");if(i.length<2)throw _("E0329","a tuple pattern needs at least two slots",this.posOf(r),1,"write `(a, b)`; use a plain name to bind one value");return{kind:"tuple",elems:i,pos:this.posOf(r)}}let s=this.expectIdent(e);return s.name==="_"?{kind:"wildcard",pos:s.pos}:{kind:"name",name:s,pos:s.pos}}parseLet(){let e=this.advance(),t=this.peek(),s=this.parseBindPattern("a variable name or tuple pattern"),r=null;this.match(":")&&(this.skipNewlines(),r=this.parseType());let i=s.kind==="name"?" "+s.name.name:" this pattern";this.expect("=",`\`=\` and a value after \`${e.text}${i}\``,`write \`${e.text}${i} = <value>\``);let a=this.parseExpr();return{kind:e.kind==="var"?"var":"let",pattern:s,type:r,init:a,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),t=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,i=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=i,{kind:"if",cond:t,then:s,else:r,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),t=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:t,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let t=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,t)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let t=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,t)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let t=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(t.text,e,s,t)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let t=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(t.text,e,s,t)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let t=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(t.text,e,s,t)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let t=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(t.text,e,s,t)}return e}binary(e,t,s,r){return{kind:"binary",op:e,left:t,right:s,pos:t.pos,opPos:this.posOf(r)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let t=this.parseUnary();return{kind:"unary",op:e.kind,operand:t,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){this.advance();let t=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let r=e,i=r.kind==="ident"?_s[r.name]:void 0;i&&r.kind==="ident"?e={kind:"variant",enumName:i,enumPos:r.pos,variant:{name:r.name,pos:r.pos,endCol:r.endCol},args:t,pos:r.pos}:r.kind==="ident"?e={kind:"call",callee:r.name,typeArgs:r.typeArgs,args:t,pos:r.pos,calleePos:r.pos,calleeEndCol:r.endCol}:e={kind:"call",callee:"",calleeExpr:r,args:t,pos:r.pos,calleePos:r.pos};continue}if(this.check(".")){this.advance();let t;if(this.check("int")){let s=this.advance();t={name:s.text.replace(/_/g,""),pos:this.posOf(s),endCol:s.endCol}}else t=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),e={kind:"method_call",base:e,method:t,args:s,pos:e.pos};continue}e={kind:"field",base:e,field:t,pos:e.pos};continue}if(this.check("?")){let t=this.advance();e={kind:"try",expr:e,pos:this.posOf(t)};continue}if(this.check("[")){this.advance();let t=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=t}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),t=e,s,r=_s[e.name];if(this.check("::")||!r){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let a=this.expectIdent("a variant name"),p=[e.name,a.name];for(;this.check("::");)this.advance(),a=this.expectIdent("a variant name"),p.push(a.name);t=a,s={name:p.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol}}else s={name:r,pos:e.pos,endCol:e.endCol};let i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:t,bindings:i,pos:s.pos}}parseMatch(){let e=this.expect("match","`match`"),t=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw _("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let i=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let a=this.parseExpr();if(s.push({pattern:i,body:a,pos:i.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let p=this.peek();throw _("E0202",`expected \`,\` or a newline after the match arm, found ${ge(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:t,arms:s,pos:this.posOf(e),closeOffset:r.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,t,s){this.expect("{","`{` to start the struct literal");let r=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let a=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let p=this.parseExpr();if(r.push({name:a,value:p}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=i}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:t,fields:r,pos:t}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],t=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=t}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),t=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,_("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let i;return this.check("if")?i=this.parseIfExpr():i=this.parseIfExprBranch(),{kind:"if_expr",cond:t,thenExpr:s,elseExpr:i,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw _("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let t=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw _("E0202",`an \`if\` expression branch holds one expression, found ${ge(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),t}parseInterpolatedString(e){let t=e.str??"",s=this.posOf(e),r=/[^\uE001]\{(?![\uE001])/.test(t)||t.includes("{");if(!t.includes("{"))return{kind:"string",value:t.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let i=[],a="",p=0,n=()=>{a.length>0&&(i.push(a),a="")};for(;p<t.length;){let h=t[p];if(h==="\uE001"){a+="{",p+=1;continue}if(h==="\uE002"){a+="}",p+=1;continue}if(h==="{"){n();let c=p;p+=1;let d=1,f=null,m=!1;for(;p<t.length&&d>0;){let R=t[p];if(f!==null)m?m=!1:R==="\\"?m=!0:R===f&&(f=null);else if(R==='"'||R==="'")f=R;else if(R==="{")d+=1;else if(R==="}"&&(d-=1,d===0))break;p+=1}if(d!==0)throw _("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let y=t.slice(c+1,p);if(y.trim().length===0)throw _("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let w=Qs(e.line,e.col,y);i.push(w),p+=1;continue}if(h==="}"){a+="}",p+=1;continue}a+=h,p+=1}return n(),i.length===1&&typeof i[0]=="string"?{kind:"string",value:i[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:i,pos:s,endCol:e.endCol}}parseTypeArgList(){this.expect("<","`<` to start the type arguments");let e=[];if(this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),e.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}return this.expect(">","`>` to close the type arguments"),e}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let t=e.text.replace(/_/g,""),s;try{s=BigInt(t)}catch{throw _("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw _("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let t=Number(e.text.replace(/_/g,""));if(!Number.isFinite(t))throw _("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:t,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let t;if(this.check("::")&&this.peek(1).kind==="<")this.advance(),t=this.parseTypeArgList();else if(this.check("<")){let r=this.i;try{let i=this.parseTypeArgList(),a=this.peek().kind;a==="("||a==="."||a==="?"||a==="["||a==="newline"||a===";"||a===","||a===")"||a==="]"||a==="}"||a==="eof"?t=i:this.i=r}catch{this.i=r}}let s=[e];for(;this.check("::");){this.advance();let r=this.peek();if(r.kind!=="ident")throw _("E0201","expected a name after `::`",this.posOf(r),Math.max(1,r.text.length));this.advance(),s.push(r)}if(s.length>1){let r=s.map(h=>h.text),i=this.posOf(s[0]);if(r.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(r.join("::"),i,s[s.length-1].endCol);let a=this.check("("),p=a?this.parseArgList():[];if(r.length===2)return{kind:"variant",enumName:r[0],enumPos:i,variant:{name:r[1],pos:this.posOf(s[1]),endCol:s[1].endCol},args:p,called:a,pos:i};let n=s[s.length-1];return{kind:"variant",enumName:r.slice(0,-1).join("::"),enumPos:i,variant:{name:n.text,pos:this.posOf(n),endCol:n.endCol},args:p,called:a,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):e.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(e),variant:{name:"None",pos:this.posOf(e),endCol:e.endCol},args:[],pos:this.posOf(e)}:{kind:"ident",name:e.text,typeArgs:t,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let t=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:t,pos:this.posOf(e)}}case"fn":{let t=this.advance();this.expect("(","`(` after `fn` in an anonymous function");let s=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let a=this.expectIdent("a parameter name");this.expect(":","`:` and a parameter type","write a parameter as `x: Int`"),this.skipNewlines();let p=this.parseType();if(s.push({name:a,type:p,pos:a.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the anonymous function parameters");let r=null;this.skipNewlines(),this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let i=this.parseBlock();return{kind:"fn_expr",params:s,returnType:r,body:i,pos:this.posOf(t),endCol:t.endCol}}case"(":{let t=this.advance(),s=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let r=this.parseExpr();if(this.skipNewlines(),this.check(",")){let i=[r];for(;this.match(",")&&(this.skipNewlines(),!this.check(")"));)i.push(this.parseExpr()),this.skipNewlines();let a=this.expect(")","`)` to close the tuple");return{kind:"tuple",elems:i,pos:this.posOf(t),endCol:a.endCol}}return this.expect(")","`)` to close the expression"),r}finally{this.noStructLit=s}}default:throw _("E0202",`expected an expression, found ${ge(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function lt(u,e){return new jn(u,e).parseProgram()}function Qs(u,e,t){let s=new jn("<interpolation>",t);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let i=s.peek();throw _("E0202",`unexpected ${ge(i.kind,i.text)} in an interpolated expression`,{file:"<interpolation>",line:u,col:e,offset:0},Math.max(1,i.text.length))}return r}var fs=Je(dn(cs("file:///velith/compiler/src/modules.ts")),"../../stdlib"),ms=new Set(["tensor","nn","json","json_file","text","time","format","net","http","crypto","tls","sig","x509","tls_client","tls_server","ws"]);function Ys(u){return u.startsWith("std::")?u.slice(5):u.startsWith("std/")?u.slice(4):u}function Zs(u){let e=Math.max(u.lastIndexOf("::"),u.lastIndexOf("/"));return e>=0?u.slice(e+(u[e]===":"?2:1)):u}function er(u,e){return u==="."||u===""||u==="/"?e:`${u.replace(/\/+$/,"")}/${e}`}var pt=class{constructor(e={}){P(this,"cache",new Map);P(this,"loading",new Map);P(this,"stack",[]);P(this,"completed",[]);P(this,"counter",0);P(this,"rootPath","");P(this,"builtinWeb",null);P(this,"builtinIo",null);P(this,"builtinMath",null);P(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let t=this.options.files;if(t){let s=t.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}overrideFor(e){if(!this.options.overrides)return;let t=this.options.overrides.get(e);return t!==void 0?t:this.options.overrides.get(Je(e))}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:this.overrideFor(e)!==void 0?!0:Mn(e)}stdlibNameForPath(e){let t=hn(e);if(!t.endsWith(".vel"))return null;let s=t.slice(0,-4);return this.virtual?dn(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:dn(e)!==fs?null:ms.has(s)?s:null}loadRoot(e,t){let s=this.virtual?e:Je(e);this.rootPath=s;let r=lt(e,t);this.loadModule(r,s,e,!0);let i=[];for(let a of this.completed)i.push(...a.items);return{imports:[],items:i}}loadModule(e,t,s,r){let i=this.cache.get(t);if(i)return i;this.loading.has(t)&&this.cycleError(e,t);let a=this.stdlibNameForPath(t),p=r?"":a!==null?`__std_${a}__`:`__mod${++this.counter}__`;this.loading.set(t,this.stack.length),this.stack.push(t);let n=new Map;for(let m of e.imports){let y=m.module.name,w=m.alias?m.alias.name:Zs(y);if(n.has(w))throw _("E0406",`module alias \`${w}\` is imported more than once`,m.alias?m.alias.pos:m.module.pos,w.length,"give each import a different alias");let R=O=>{n.set(w,{alias:w,pos:m.pos,module:O}),y!==w&&!n.has(y)&&n.set(y,{alias:y,pos:m.pos,module:O})};if(y==="web"){R(this.webModule());continue}if(jt(y)!==null){R(this.ioModule());continue}let C=Ys(y),B=this.virtual?er(dn(t),`${y}.vel`):Je(dn(t),`${y}.vel`);if(Ht(y)!==null&&(y!=="math"||!this.fileExists(B))){R(this.mathModule());continue}if(!this.fileExists(B)){let O=this.options.packages?.get(y)??this.options.packages?.get(y.replace(/_/g,"-"));if(O&&!this.virtual&&this.fileExists(O.entry))B=O.entry;else{let Q=!1;if(!this.virtual)for(let D of this.options.searchDirs??[]){let U=Je(D,`${y}.vel`);if(Mn(U)){B=U,Q=!0;break}}if(!Q)if(this.virtual)this.options.stdlib?.has(C)&&(B=`stdlib/${C}.vel`);else{let D=Je(fs,`${C}.vel`);ms.has(C)&&Mn(D)&&(B=D)}}}let S=this.loading.get(B);if(S!==void 0){let O=[...this.stack.slice(S),B].map(Q=>hn(Q)).join(" -> ");throw _("E0406",`circular import: ${O}`,m.module.pos,y.length,"remove one import from the cycle")}if(!this.fileExists(B)){let O=this.options.packages&&this.options.packages.size>0?`looked next to \`${hn(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${hn(s)}\` and in stdlib/`;throw _("E0406",`cannot find module file \`${y}.vel\``,m.module.pos,y.length,`${O}; create the file or fix the import name`)}let k;try{k=this.overrideFor(B)??(this.virtual?this.virtualSource(B)??"":us(B,"utf8"))}catch{throw _("E0406",`cannot read module file \`${B}\``,m.module.pos,y.length)}let E=lt(B,k),q=this.loadModule(E,B,B,!1);R(q)}let h=new Map;for(let m of e.items){if(m.kind==="fn"&&m.receiver)continue;let y=m.name.name;if(h.has(y))continue;let w=p+y;h.set(y,{canonical:w,kind:m.kind,arity:m.kind==="fn"?m.params.length:void 0})}if(a==="time"&&h.set("sleep_ms",{canonical:"__time__sleep_ms",kind:"fn",arity:1}),a==="net")for(let m of Object.keys(Se)){let y=Se[m];h.set(m,{canonical:Pn(m),kind:"fn",arity:y.params.length})}if(a==="crypto")for(let m of Object.keys(Re)){let y=Re[m];h.set(m,{canonical:On(m),kind:"fn",arity:y.params.length})}let c={path:t,prefix:p,isRoot:r,own:h,imports:n,localFns:new Set},d=[];for(let m of e.items)if(m.kind==="fn")m.receiver||(m.name.name=c.own.get(m.name.name)?.canonical??m.name.name),this.rewriteFn(m,c),d.push(m);else if(m.kind==="struct"){m.name.name=c.own.get(m.name.name)?.canonical??m.name.name;for(let y of m.fields)y.type=this.rewriteType(y.type,c);d.push(m)}else{m.name.name=c.own.get(m.name.name)?.canonical??m.name.name;for(let y of m.variants)y.fields=y.fields.map(w=>this.rewriteType(w,c));d.push(m)}let f={path:t,prefix:p,exports:h,items:d};return this.cache.set(t,f),this.loading.delete(t),this.stack.pop(),this.completed.push(f),f}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let t of Object.keys(Fe))e.set(t,{canonical:Wt(t),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let e=new Map;for(let t of Object.keys(on))e.set(t,{canonical:qt(t),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:e,items:[]},this.builtinIo}mathModule(){if(this.builtinMath)return this.builtinMath;let e=new Map;for(let t of Object.keys(ln))e.set(t,{canonical:Yn(t),kind:"fn"});for(let t of Object.keys(yn))e.set(t,{canonical:Yn(t),kind:"fn",arity:0});return this.builtinMath={path:"<builtin:math>",prefix:"__math__",exports:e,items:[]},this.builtinMath}cycleError(e,t){let s=this.loading.get(t)??0,r=[...this.stack.slice(s),t].map(a=>hn(a)).join(" -> "),i=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw _("E0406",`circular import: ${r}`,i,1,"remove one import from the cycle")}resolveModuleExport(e,t,s,r){let i=e.imports.get(t);if(!i)throw _("E0406",`unknown module alias \`${t}\``,r,t.length,"add `import name` at the top of the file");let a=i.module.exports.get(s);if(!a)throw _("E0406",`module \`${t}\` has no export \`${s}\``,r,t.length,"all top-level functions, structs and enums in that file are exported");return a}resolveEnumName(e,t,s){if(e.includes("::")){let r=e.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(s,i,a,t);if(p.kind!=="enum")throw _("E0406",`module \`${i}\` export \`${a}\` is not an enum`,t,i.length);return p.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,t){if(e.name==="fn")return{...e,args:e.args.map(r=>this.rewriteType(r,t)),fnReturn:e.fnReturn?this.rewriteType(e.fnReturn,t):e.fnReturn};let s=e.name;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(t,i,a,e.pos);if(p.kind==="fn")throw _("E0406",`module \`${i}\` export \`${a}\` is a function, not a type`,e.pos,i.length);s=p.canonical}else if(t.own.has(s)){let r=t.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of t.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(r=>this.rewriteType(r,t))}}collectLocalFns(e){let t=new Set,s=i=>{for(let a of i.stmts)a.kind==="nested_fn"?(t.add(a.decl.name.name),s(a.decl.body)):r(a)},r=i=>{i.kind==="if"?(s(i.then),i.else&&("stmts"in i.else?s(i.else):r(i.else))):(i.kind==="while"||i.kind==="for")&&s(i.body)};return s(e.body),t}rewriteFn(e,t){let s=this.collectLocalFns(e),r=t.localFns;t.localFns=s,e.receiver&&(e.receiver.type=this.rewriteType(e.receiver.type,t));for(let i of e.params)i.type=this.rewriteType(i.type,t);e.returnType&&(e.returnType=this.rewriteType(e.returnType,t)),this.rewriteBlock(e.body,t),t.localFns=r}rewriteBlock(e,t){for(let s of e.stmts)this.rewriteStmt(s,t)}rewriteStmt(e,t){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,t)),e.init=this.rewriteExpr(e.init,t);return;case"assign":e.target=this.rewriteExpr(e.target,t),e.value=this.rewriteExpr(e.value,t);return;case"if":this.rewriteIf(e,t);return;case"while":e.cond=this.rewriteExpr(e.cond,t),this.rewriteBlock(e.body,t);return;case"for":e.iterable=this.rewriteExpr(e.iterable,t),this.rewriteBlock(e.body,t);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,t);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,t)),this.rewriteBlock(e.decl.body,t);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,t));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,t);return}}rewriteIf(e,t){e.cond=this.rewriteExpr(e.cond,t),this.rewriteBlock(e.then,t),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,t):this.rewriteIf(e.else,t))}rewritePattern(e,t){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,t)}rewriteExpr(e,t){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(e.calleeExpr)return e.calleeExpr=this.rewriteExpr(e.calleeExpr,t),e.args=e.args.map(s=>this.rewriteExpr(s,t)),e;if(!t.localFns.has(e.callee)){let s=t.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,t)),e}case"method_call":return e.base=this.rewriteExpr(e.base,t),e.args=e.args.map(s=>this.rewriteExpr(s,t)),e;case"unary":return e.operand=this.rewriteExpr(e.operand,t),e;case"binary":return e.left=this.rewriteExpr(e.left,t),e.right=this.rewriteExpr(e.right,t),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(t,i,a,e.namePos);if(p.kind!=="struct")throw _("E0406",`module \`${i}\` export \`${a}\` is not a struct`,e.namePos,i.length);s=p.canonical}else{let r=t.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return e.structName=s,e.fields=e.fields.map(r=>({...r,value:this.rewriteExpr(r.value,t)})),e}case"field":return e.base=this.rewriteExpr(e.base,t),e;case"variant":{let s=e.enumName;if(t.imports.has(s)){let r=this.resolveModuleExport(t,s,e.variant.name,e.enumPos);if(r.kind!=="fn")throw _("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return e.called===!0||e.args.length>0||r.arity===void 0||r.arity===0?{kind:"call",callee:r.canonical,args:e.args.map(a=>this.rewriteExpr(a,t)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}:{kind:"ident",name:r.canonical,pos:e.pos,endCol:e.variant.endCol}}return e.enumName=this.resolveEnumName(s,e.enumPos,t),e.args=e.args.map(r=>this.rewriteExpr(r,t)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,t);for(let s of e.arms)this.rewritePattern(s.pattern,t),s.body=this.rewriteExpr(s.body,t);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,t)),e;case"index":return e.base=this.rewriteExpr(e.base,t),e.index=this.rewriteExpr(e.index,t),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,t),e.thenExpr=this.rewriteExpr(e.thenExpr,t),e.elseExpr=this.rewriteExpr(e.elseExpr,t),e;case"tuple":return e.elems=e.elems.map(s=>this.rewriteExpr(s,t)),e;case"fn_expr":for(let s of e.params)s.type=this.rewriteType(s.type,t);return e.returnType&&(e.returnType=this.rewriteType(e.returnType,t)),this.rewriteBlock(e.body,t),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,t)),e;case"try":return e.expr=this.rewriteExpr(e.expr,t),e}}};function gs(u,e,t={}){return new pt(t).loadRoot(u,e)}var ys=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
// Run: velith run examples/train_xor.vel --target wasm
import tensor
import nn

fn forward_loss(
    w1: tensor::Tensor,
    w2: tensor::Tensor,
    xs: tensor::Tensor,
    ys: tensor::Tensor,
) -> tensor::Tensor {
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    return nn::mse(pred, ys)
}

// One SGD step. Keeping the forward graph in a helper lets Wasm reference
// counting free it when the helper returns.
fn train_step(
    w1: tensor::Tensor,
    w2: tensor::Tensor,
    xs: tensor::Tensor,
    ys: tensor::Tensor,
    lr: Float,
) -> List<tensor::Tensor> {
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    let loss = nn::mse(pred, ys)
    let grads = tensor::grad(loss, [w1, w2])
    return nn::sgd([w1, w2], grads, lr)
}

fn main() {
    let xs = tensor::from_list([0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0], [4, 2])
    let ys = tensor::from_list([0.0, 1.0, 1.0, 0.0], [4, 1])
    let l1 = nn::linear(2, 4, 11)
    let l2 = nn::linear(4, 1, 12)
    var w1 = l1.weight
    var w2 = l2.weight
    let epochs = 200
    let lr = 0.5
    var epoch = 0
    while epoch <= epochs {
        if epoch % 50 == 0 {
            let loss = forward_loss(w1, w2, xs, ys)
            print("epoch " + str(epoch) + "  loss " + str(tensor::item(loss, 0)))
        }
        if epoch < epochs {
            let next = train_step(w1, w2, xs, ys, lr)
            w1 = next[0]
            w2 = next[1]
        }
        epoch = epoch + 1
    }
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    let values = nn::predict(pred)
    print("predictions for [0,0] [0,1] [1,0] [1,1]:")
    print(str(values[0]) + ", " + str(values[1]) + ", " + str(values[2]) + ", " + str(values[3]))
}
`}]},{id:"dom",name:"DOM panel",description:"Uses import web to set text and an attribute on the DOM target below the output.",entry:"main.vel",files:[{name:"main.vel",source:`import web

fn main() {
    let target = web::by_id("playground-live")
    let name = "Velith"
    web::set_text(target, "Hello from the DOM, {name}!")
    web::set_attr(target, "data-ran", "yes")
    let words: List<String> = ["Web", "DOM", "Wasm"]
    var count = 0
    for word in words {
        count = count + 1
    }
    print("Set the text of #playground-live and counted {count} words.")
}
`}]},{id:"state",name:"Stateful handler",description:"Capturing handler with a shared list cell: click the DOM target to add items and see state change.",entry:"main.vel",files:[{name:"main.vel",source:`import web

fn main() {
    let live = web::by_id("playground-live")
    var items: List<String> = ["Write Velith"]
    var clicks: List<Int> = []
    fn on_click() {
        insert(items, 0, "Item {from_int(len(items) + 1)}")
        insert(clicks, 0, 1)
        let recent = join(slice(items, 0, 3), ", ")
        web::set_text(
            live,
            "Clicks: {from_int(len(clicks))} \xB7 {from_int(len(items))} items: {recent}",
        )
    }
    web::on(live, "click", on_click)
    web::set_text(live, "Clicks: 0 \xB7 1 items: Write Velith")
    print("Capturing handler bound. Click the DOM target to add items.")
}
`}]},{id:"struct",name:"Struct, match, list",description:"A struct, an enum with match and a list of team members.",entry:"main.vel",files:[{name:"main.vel",source:`// Structs, enum match and a list: score a small team.
enum Role {
    Coder,
    Tester,
    Lead,
}

struct Member {
    name: String,
    role: Role,
    points: Int,
}

fn role_name(role: Role) -> String {
    return match role {
        Role::Coder => "coder",
        Role::Tester => "tester",
        Role::Lead => "lead",
    }
}

fn bonus(role: Role) -> Int {
    return match role {
        Role::Coder => 5,
        Role::Tester => 3,
        Role::Lead => 10,
    }
}

fn main() {
    let team: List<Member> = [
        Member { name: "Ada", role: Role::Lead, points: 10 },
        Member { name: "Grace", role: Role::Coder, points: 8 },
        Member { name: "Linus", role: Role::Tester, points: 6 },
    ]
    var total = 0
    for member in team {
        let score = member.points + bonus(member.role)
        total = total + score
        print("{member.name} ({role_name(member.role)}): {score}")
    }
    print("Team total: {total}")
}
`}]},{id:"modules",name:"Two-file module",description:"main.vel imports math.vel from the same project, like the CLI.",entry:"main.vel",files:[{name:"main.vel",source:`// Two-file project: main.vel imports math.vel.
import math

fn main() {
    print("add(4, 5) = {math::add(4, 5)}")
    print("square(6) = {math::square(6)}")
    print("sum of squares = {math::add(math::square(3), math::square(4))}")
}
`},{name:"math.vel",source:`// Helper module for the two-file example.
fn add(a: Int, b: Int) -> Int {
    return a + b
}

fn square(n: Int) -> Int {
    return n * n
}

fn main() {
    print("Math helpers: add={add(1, 2)} square={square(3)}")
}
`}]},{id:"tensor",name:"Tensor shapes + matmul",description:"Tensor shapes, transpose, reshape and a 2x3 by 3x2 matmul from the bundled stdlib.",entry:"main.vel",files:[{name:"main.vel",source:`// Tensor shapes, reshape, transpose and matmul via the tensor module.
import tensor

fn main() {
    let a = tensor::from_list([1.0, 2.0, 3.0, 4.0, 5.0, 6.0], [2, 3])
    let b = tensor::from_list([1.0, 0.0, 0.0, 1.0, 1.0, 1.0], [3, 2])
    let c = tensor::matmul(a, b)
    print("a shape: " + tensor::shape_text(tensor::shape(a)))
    print("b shape: " + tensor::shape_text(tensor::shape(b)))
    let t = tensor::transpose(a)
    print("transpose shape: " + tensor::shape_text(tensor::shape(t)))
    let r = tensor::reshape(a, [3, 2])
    print("reshape shape: " + tensor::shape_text(tensor::shape(r)))
    print("c shape: " + tensor::shape_text(tensor::shape(c)))
    var values = ""
    var i = 0
    while i < 4 {
        if i > 0 {
            values = values + ", "
        }
        values = values + str(tensor::item(c, i))
        i = i + 1
    }
    print("c values: " + values)
}
`}]},{id:"json",name:"JSON parse + edit",description:"Parses JSON with std/json, edits keys and arrays, and prints the serialized result.",entry:"main.vel",files:[{name:"main.vel",source:`import std::json as json

fn main() {
    let doc = json::parse("\\{\\"name\\":\\"Ada\\",\\"tags\\":[\\"math\\",\\"code\\"],\\"active\\":true\\}").unwrap()
    let edited = json::set(doc, "name", json::string("Grace"))
    let edited2 = json::set(edited, "count", json::integer(2))
    let tags = json::get(edited2, "tags")
    let tags2 = json::array_push(tags, json::string("json"))
    print(json::serialize(tags2))
    print(json::serialize(edited2))
}
`}]},{id:"live",name:"Storage + fetch",description:"Saves and loads text in browser storage, fetches live weather JSON from Open-Meteo and runs a timer.",entry:"main.vel",files:[{name:"main.vel",source:`// Storage, fetch and a timer in one small program (v0.14).
import web
import std::json as json

fn main() {
    print("storage available: " + str(web::storage_available))
    print("save: [" + web::storage_set("playground-live", "hello") + "]")
    print("load: " + web::storage_get("playground-live"))
    print("remove: [" + web::storage_remove("playground-live") + "]")
    fn on_done(body: String) {
        let data = json::parse(body).expect("weather JSON")
        let now = json::get(data, "current")
        let temp = json::as_number(json::get(now, "temperature_2m"))
        print("Berlin " + from_float(round(temp * 10.0) / 10.0) + " \xB0C")
    }
    fn on_error(msg: String) {
        print("fetch error: " + msg)
    }
    web::fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m&timezone=auto",
        on_done,
        on_error,
        8000,
    )
    fn later() {
        print("timer fired")
    }
    web::set_timeout(0, later)
}
`}]},{id:"ws",name:"WebSocket browser client",description:"Opens a real browser WebSocket with web::ws_open and says honestly that it needs the local chat server.",entry:"main.vel",files:[{name:"main.vel",source:`import web

fn main() {
    var socketId = 0

    fn on_open() {
        web::set_text(web::by_id("playground-live"), "Connected to ws://127.0.0.1:8787/ws. Sending a ping...")
        let ignored = web::ws_send_text(socketId, "\\{\\"type\\":\\"ping\\"\\}")
    }

    fn on_message(text: String) {
        web::set_text(web::by_id("playground-live"), "WebSocket message: " + text)
    }

    fn on_error(message: String) {
        web::set_text(
            web::by_id("playground-live"),
            "Could not connect to ws://127.0.0.1:8787/ws. This preset needs a local server: velith run examples/chat-server/main.vel (" +
                message + ")",
        )
    }

    fn on_close(code: Int) {
        web::set_text(
            web::by_id("playground-live"),
            "WebSocket closed (code " + from_int(code) + "). Start the local chat server and run again.",
        )
    }

    let live = web::by_id("playground-live")
    web::set_text(live, "WebSocket opening...")
    socketId = web::ws_open(
        "ws://127.0.0.1:8787/ws",
        "",
        on_open,
        on_message,
        on_error,
        on_close,
    )
    let state = web::ws_ready_state(socketId)
    web::set_text(live, "WebSocket opening (state " + from_int(state) + ")...")
    print("WebSocket demo: needs a local server at ws://127.0.0.1:8787/ws; run velith run examples/chat-server/main.vel")
}
`}]},{id:"errors",name:"Result and ? end to end",description:"Uses Result, the ? operator, parse_int_or, match and expect to report good and bad input.",entry:"main.vel",files:[{name:"main.vel",source:`// Result, \`?\` and match in one small program (v0.15).
fn parse_age(text: String) -> Result<Int, String> {
    let value = parse_int(text)?
    if value < 0 {
        return Result::Err("age must be zero or more")
    }
    if value > 150 {
        return Result::Err("age is too large: " + from_int(value))
    }
    return Result::Ok(value)
}

fn describe(name: String, age: String) -> Result<String, String> {
    let years = parse_age(age)?
    return Result::Ok(name + " is " + from_int(years))
}

fn report(label: String, result: Result<String, String>) {
    match result {
        Result::Ok(text) => print(label + " ok: " + text),
        Result::Err(err) => print(label + " error: " + err),
    }
}

fn main() {
    report("valid", describe("Ada", "36"))
    report("bad text", describe("Ada", "thirty"))
    report("negative", describe("Ada", "-3"))
    print("fallback: " + from_int(parse_int_or("not a number", 0)))
    let answer = parse_int("42").expect("42 is an integer")
    print("answer: " + from_int(answer))
}
`}]},{id:"collections",name:"Map and Set",description:"Word counts with Map and Set, struct keys with hash and eq, tuples and destructuring, and an anonymous function.",entry:"main.vel",files:[{name:"main.vel",source:`struct WordKey {
    text: String,
}

fn (k: WordKey) hash() -> Int {
    return len(k.text)
}

fn (k: WordKey) eq(other: WordKey) -> Bool {
    return k.text == other.text
}

fn main() {
    let counts: Map<String, Int> = Map::new()
    let words: List<String> = ["red", "blue", "red", "green", "blue", "red"]
    let bump = fn (n: Int) -> Int { n + 1 }
    for word in words {
        counts.update(word, 0, bump)
    }
    print("words: " + from_int(counts.length()))
    for key in counts.keys() {
        print(key + " = " + from_int(counts.get_or(key, 0)))
    }
    let seen: Set<String> = Set::new()
    for word in words {
        seen.add(word)
    }
    print("unique: " + from_int(seen.length()))
    print(join(seen.to_list(), ", "))
    let lookup: Map<Int, String> = Map::new()
    lookup.insert(1, "one")
    lookup.insert(2, "two")
    print("lookup 2: " + lookup.get_or(2, "missing"))
    print("has 3: " + to_string(lookup.contains(3)))
    // v0.19: user-defined struct keys with hash and eq methods.
    let by_word: Map<WordKey, Int> = Map::new()
    for word in words {
        let key = WordKey { text: word }
        by_word.update(key, 0, bump)
    }
    print("key red: " + from_int(by_word.get_or(WordKey { text: "red" }, 0)))
    print("key green: " + from_int(by_word.get_or(WordKey { text: "green" }, 0)))
    let keyed: Set<WordKey> = Set::new()
    for word in words {
        keyed.add(WordKey { text: word })
    }
    print("key unique: " + from_int(keyed.length()))
    // v0.19: tuples, destructuring and an anonymous function.
    let pairs: List<tuple<String, Int>> = [("red", 3), ("blue", 2), ("green", 1)]
    let doubled = pairs.map(fn (p: tuple<String, Int>) -> tuple<String, Int> { (p.0, p.1 * 2) })
    for (name, n) in doubled {
        print(name + " x2 = " + from_int(n))
    }
    print("next red: " + from_int(bump(counts.get_or("red", 0))))
}
`}]},{id:"sheets",name:"Sheets formula engine",description:"A Velith Sheets subset: two-file project with the real parser, evaluator, ranges, errors and CSV export.",entry:"main.vel",files:[{name:"main.vel",source:`// Velith Sheets subset: the real formula engine from demos/sheets_engine.vel.
// Try changing a cell or a formula, then press Run.
import sheets_engine as se

fn main() {
    let sheet = se::new_sheet
    se::set_cell(sheet, "A1", "Qty")
    se::set_cell(sheet, "B1", "Price")
    se::set_cell(sheet, "C1", "Total")
    se::set_cell(sheet, "A2", "3")
    se::set_cell(sheet, "B2", "4.5")
    se::set_cell(sheet, "C2", "=A2*B2")
    se::set_cell(sheet, "A3", "2")
    se::set_cell(sheet, "B3", "10")
    se::set_cell(sheet, "C3", "=A3*B3")
    se::set_cell(sheet, "A5", "Sum")
    se::set_cell(sheet, "C5", "=SUM(C2:C3)")
    se::set_cell(sheet, "A6", "Avg")
    se::set_cell(sheet, "C6", "=ROUND(AVERAGE(C2:C3), 2)")
    se::set_cell(sheet, "A7", "Big?")
    se::set_cell(sheet, "C7", "=IF(C5>30, \\"yes\\", \\"no\\")")
    se::set_cell(sheet, "A8", "Error")
    se::set_cell(sheet, "C8", "=1/0")
    print("C2 = " + se::get_display(sheet, "C2"))
    print("C3 = " + se::get_display(sheet, "C3"))
    print("Sum = " + se::get_display(sheet, "C5"))
    print("Avg = " + se::get_display(sheet, "C6"))
    print("Big? = " + se::get_display(sheet, "C7"))
    print("Error = " + se::get_display(sheet, "C8"))
    print("CSV:")
    print(se::export_csv(sheet))
}
`},{name:"sheets_engine.vel",source:`// Velith Sheets formula engine and sheet store (v0.20).
// Pure Velith: tokenizer, parser, evaluator, Map-backed cell store, CSV and undo.
// Used by demos/sheets.vel (Wasm app), the playground preset and Velith #[test] tests.
import std::text

fn max_cols() -> Int {
    return 26
}

fn max_rows() -> Int {
    return 80
}

enum Value {
    Empty,
    Num(Float),
    Text(String),
    Bool(Bool),
    Err(String),
}

enum Expr {
    Num(Float),
    Text(String),
    BoolLit(Bool),
    Ref(String),
    Range(String, String),
    Neg(Int),
    Pos(Int),
    Bin(String, Int, Int),
    Call(String, List<Int>),
    Bad(String),
}

enum Token {
    TokNum(Float),
    TokStr(String),
    TokIdent(String),
    TokOp(String),
    TokEnd,
}

struct Sheet {
    raws: Map<String, String>,
    roots: Map<String, Int>,
    values: Map<String, Value>,
    status: Map<String, Int>,
    arena: List<Expr>,
    undo: List<String>,
    redo: List<String>,
    deps: Map<String, String>,
    styles: Map<String, String>,
}

struct PState {
    toks: List<Token>,
    pos: List<Int>,
    arena: List<Expr>,
    err: List<Int>,
}

// ---------- addresses ----------
fn is_upper_letter(ch: String) -> Bool {
    return len(ch) == 1 && contains("ABCDEFGHIJKLMNOPQRSTUVWXYZ", ch)
}

fn is_digit_text(ch: String) -> Bool {
    return len(ch) == 1 && contains("0123456789", ch)
}

fn col_name(col: Int) -> String {
    return from_codepoint(65 + col)
}

fn cell_name(col: Int, row: Int) -> String {
    return from_codepoint(65 + col) + from_int(row)
}

// Parse a cell reference like A1 or $A$1 into canonical "A1". Returns "" when invalid.
fn parse_ref(text: String) -> String {
    let n = len(text)
    var i = 0
    if i < n && char_at(text, i) == "$" {
        i = i + 1
    }
    let colStart = i
    while i < n {
        let ch = upper(char_at(text, i))
        if is_upper_letter(ch) {
            i = i + 1
        } else {
            break
        }
    }
    let letters = i - colStart
    if letters != 1 {
        return ""
    }
    let col = index_of("ABCDEFGHIJKLMNOPQRSTUVWXYZ", upper(char_at(text, colStart)))
    if col < 0 || col >= max_cols() {
        return ""
    }
    if i < n && char_at(text, i) == "$" {
        i = i + 1
    }
    let rowStart = i
    while i < n {
        let ch = char_at(text, i)
        if is_digit_text(ch) {
            i = i + 1
        } else {
            break
        }
    }
    if i != n || i == rowStart {
        return ""
    }
    let row = parse_int_or(slice(text, rowStart, n), 0)
    if row < 1 || row > max_rows() {
        return ""
    }
    return col_name(col) + from_int(row)
}

fn ref_parts(addr: String) -> tuple<Int, Int> {
    let col = index_of("ABCDEFGHIJKLMNOPQRSTUVWXYZ", slice(addr, 0, 1))
    let row = parse_int_or(slice(addr, 1, len(addr)), 0)
    return (col, row)
}

fn looks_like_ref(text: String) -> Bool {
    if contains(text, "$") {
        return true
    }
    let n = len(text)
    if n < 2 {
        return false
    }
    let last = char_at(text, n - 1)
    let first = upper(char_at(text, 0))
    return is_upper_letter(first) && is_digit_text(last)
}

// ---------- sheet state ----------
fn new_sheet() -> Sheet {
    let raws: Map<String, String> = Map::new()
    let roots: Map<String, Int> = Map::new()
    let values: Map<String, Value> = Map::new()
    let status: Map<String, Int> = Map::new()
    let arena: List<Expr> = []
    let undo: List<String> = []
    let redo: List<String> = []
    let deps: Map<String, String> = Map::new()
    let styles: Map<String, String> = Map::new()
    return Sheet {
        raws: raws,
        roots: roots,
        values: values,
        status: status,
        arena: arena,
        undo: undo,
        redo: redo,
        deps: deps,
        styles: styles,
    }
}

// ---------- value helpers ----------
fn num_text(x: Float) -> String {
    if x == 0.0 {
        return "0"
    }
    if x == floor(x) && abs(x) < 1000000000000000.0 {
        return from_int(int(x))
    }
    return str(x)
}

fn display_text(v: Value) -> String {
    return match v {
        Value::Empty => "",
        Value::Num(n) => num_text(n),
        Value::Text(s) => s,
        Value::Bool(b) => if b { "TRUE" } else { "FALSE" },
        Value::Err(e) => e,
    }
}

fn is_err(v: Value) -> Bool {
    return match v {
        Value::Err(_) => true,
        Value::Empty => false,
        Value::Num(_) => false,
        Value::Text(_) => false,
        Value::Bool(_) => false,
    }
}

fn err_text(v: Value) -> String {
    return match v {
        Value::Err(e) => e,
        Value::Empty => "",
        Value::Num(_) => "",
        Value::Text(_) => "",
        Value::Bool(_) => "",
    }
}

// Parse a text value to a number. Empty is 0; bad text gives #VALUE!.
fn text_to_num(s: String) -> Value {
    let t = trim(s)
    if t == "" {
        return Value::Num(0.0)
    }
    let sentinel = -999999999999999.0
    let n = parse_float_or(t, sentinel)
    if n == sentinel {
        return Value::Err("#VALUE!")
    }
    return Value::Num(n)
}

fn to_num(v: Value) -> Value {
    return match v {
        Value::Num(n) => Value::Num(n),
        Value::Empty => Value::Num(0.0),
        Value::Bool(b) => Value::Num(if b { 1.0 } else { 0.0 }),
        Value::Text(s) => text_to_num(s),
        Value::Err(e) => Value::Err(e),
    }
}

fn text_to_bool(s: String) -> Value {
    let u = upper(trim(s))
    if u == "TRUE" {
        return Value::Bool(true)
    }
    if u == "FALSE" || u == "" {
        return Value::Bool(false)
    }
    return Value::Err("#VALUE!")
}

fn to_bool(v: Value) -> Value {
    return match v {
        Value::Bool(b) => Value::Bool(b),
        Value::Num(n) => Value::Bool(n != 0.0),
        Value::Empty => Value::Bool(false),
        Value::Text(s) => text_to_bool(s),
        Value::Err(e) => Value::Err(e),
    }
}

fn char_rank(ch: String) -> Int {
    let c = lower(ch)
    var i = 32
    while i < 127 {
        if from_codepoint(i) == c {
            return i
        }
        i = i + 1
    }
    return 1000
}

fn str_cmp(a: String, b: String) -> Int {
    let la = len(a)
    let lb = len(b)
    var i = 0
    while i < la && i < lb {
        let ra = char_rank(char_at(a, i))
        let rb = char_rank(char_at(b, i))
        if ra < rb {
            return -1
        }
        if ra > rb {
            return 1
        }
        i = i + 1
    }
    if la < lb {
        return -1
    }
    if la > lb {
        return 1
    }
    return 0
}

// Compare two values for =, <>, <, <=, >, >=. Returns a Value::Num in {-1, 0, 1}.
fn is_num_like(v: Value) -> Bool {
    return match v {
        Value::Num(_) => true,
        Value::Empty => true,
        Value::Bool(_) => true,
        Value::Text(_) => false,
        Value::Err(_) => false,
    }
}

fn value_num(v: Value) -> Float {
    return match v {
        Value::Num(n) => n,
        Value::Empty => 0.0,
        Value::Text(_) => 0.0,
        Value::Bool(_) => 0.0,
        Value::Err(_) => 0.0,
    }
}

fn bool_value(v: Value) -> Bool {
    return match v {
        Value::Bool(b) => b,
        Value::Empty => false,
        Value::Num(_) => false,
        Value::Text(_) => false,
        Value::Err(_) => false,
    }
}

fn is_text_value(v: Value) -> Bool {
    return match v {
        Value::Text(_) => true,
        Value::Empty => false,
        Value::Num(_) => false,
        Value::Bool(_) => false,
        Value::Err(_) => false,
    }
}

fn num_cmp(x: Float, y: Float) -> Value {
    if x < y {
        return Value::Num(-1.0)
    }
    if x > y {
        return Value::Num(1.0)
    }
    return Value::Num(0.0)
}

fn compare_values(a: Value, b: Value) -> Value {
    if is_err(a) {
        return a
    }
    if is_err(b) {
        return b
    }
    let aNum = is_num_like(a)
    let bNum = is_num_like(b)
    if aNum && bNum {
        return num_cmp(value_num(to_num(a)), value_num(to_num(b)))
    }
    // Mixed number/text: try numeric coercion for one text operand.
    if aNum && is_text_value(b) {
        let tb = to_num(b)
        if !is_err(tb) {
            return num_cmp(value_num(to_num(a)), value_num(tb))
        }
    }
    if is_text_value(a) && bNum {
        let ta = to_num(a)
        if !is_err(ta) {
            return num_cmp(value_num(ta), value_num(to_num(b)))
        }
    }
    let sa = display_text(a)
    let sb = display_text(b)
    return Value::Num(float(str_cmp(sa, sb)))
}

fn apply_bin(op: String, a: Value, b: Value) -> Value {
    if is_err(a) {
        return a
    }
    if is_err(b) {
        return b
    }
    if op == "&" {
        return Value::Text(display_text(a) + display_text(b))
    }
    if op == "=" || op == "<>" || op == "<" || op == "<=" || op == ">" || op == ">=" {
        let cVal = compare_values(a, b)
        if is_err(cVal) {
            return cVal
        }
        let c = value_num(cVal)
        let res = if op == "=" {
            c == 0.0
        } else {
            if op == "<>" {
                c != 0.0
            } else {
                if op == "<" {
                    c < 0.0
                } else {
                    if op == "<=" { c <= 0.0 } else { if op == ">" { c > 0.0 } else { c >= 0.0 } }
                }
            }
        }
        return Value::Bool(res)
    }
    let na = to_num(a)
    if is_err(na) {
        return na
    }
    let nb = to_num(b)
    if is_err(nb) {
        return nb
    }
    let x = value_num(na)
    let y = value_num(nb)
    if op == "+" {
        return Value::Num(x + y)
    }
    if op == "-" {
        return Value::Num(x - y)
    }
    if op == "*" {
        return Value::Num(x * y)
    }
    if op == "/" {
        if y == 0.0 {
            return Value::Err("#DIV/0!")
        }
        return Value::Num(x / y)
    }
    return Value::Err("#VALUE!")
}

// ---------- lexer ----------
fn is_ident_char(ch: String) -> Bool {
    if len(ch) != 1 {
        return false
    }
    return contains("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_$", ch)
}

fn is_digit_char(ch: String) -> Bool {
    return is_digit_text(ch)
}

fn lex_formula(src: String) -> List<Token> {
    let toks: List<Token> = []
    let n = len(src)
    var i = 0
    while i < n {
        let ch = char_at(src, i)
        if ch == " " || ch == "\\t" || ch == "\\n" || ch == "\\r" {
            i = i + 1
        } else if ch == "\\"" {
            // Excel-style string literal: "" inside a string is one quote.
            var s = ""
            i = i + 1
            var closed = false
            while i < n {
                let c = char_at(src, i)
                if c == "\\"" {
                    if i + 1 < n && char_at(src, i + 1) == "\\"" {
                        s = s + "\\""
                        i = i + 2
                    } else {
                        closed = true
                        i = i + 1
                        break
                    }
                } else {
                    s = s + c
                    i = i + 1
                }
            }
            if closed {
                push(toks, Token::TokStr(s))
            } else {
                push(toks, Token::TokOp("?"))
            }
        } else if is_digit_char(ch) || ch == "." && i + 1 < n && is_digit_char(char_at(src, i + 1)) {
            let start = i
            while i < n && is_digit_char(char_at(src, i)) {
                i = i + 1
            }
            if i < n && char_at(src, i) == "." {
                i = i + 1
                while i < n && is_digit_char(char_at(src, i)) {
                    i = i + 1
                }
            }
            if i < n && (char_at(src, i) == "e" || char_at(src, i) == "E") {
                let mark = i
                i = i + 1
                if i < n && (char_at(src, i) == "+" || char_at(src, i) == "-") {
                    i = i + 1
                }
                let digits = i
                while i < n && is_digit_char(char_at(src, i)) {
                    i = i + 1
                }
                if i == digits {
                    i = mark
                }
            }
            let text = slice(src, start, i)
            let value = parse_float_or(text, 0.0)
            push(toks, Token::TokNum(value))
        } else if ch == "#" {
            let start = i
            i = i + 1
            while i < n && char_at(src, i) != "!" {
                i = i + 1
            }
            if i < n {
                i = i + 1
            }
            push(toks, Token::TokOp(slice(src, start, i)))
        } else if is_ident_char(ch) {
            let start = i
            while i < n && is_ident_char(char_at(src, i)) {
                i = i + 1
            }
            push(toks, Token::TokIdent(slice(src, start, i)))
        } else if ch == "<" {
            if i + 1 < n && char_at(src, i + 1) == "=" {
                push(toks, Token::TokOp("<="))
                i = i + 2
            } else if i + 1 < n && char_at(src, i + 1) == ">" {
                push(toks, Token::TokOp("<>"))
                i = i + 2
            } else {
                push(toks, Token::TokOp("<"))
                i = i + 1
            }
        } else if ch == ">" {
            if i + 1 < n && char_at(src, i + 1) == "=" {
                push(toks, Token::TokOp(">="))
                i = i + 2
            } else {
                push(toks, Token::TokOp(">"))
                i = i + 1
            }
        } else if ch == "=" || ch == "+" || ch == "-" || ch == "*" || ch == "/" || ch == "&" ||
            ch == "(" ||
            ch == ")" ||
            ch == "," ||
            ch == ":" {
            push(toks, Token::TokOp(ch))
            i = i + 1
        } else {
            push(toks, Token::TokOp("?"))
            i = i + 1
        }
    }
    push(toks, Token::TokEnd)
    return toks
}

// ---------- parser ----------
fn p_peek(p: PState) -> Token {
    let at = p.pos[0]
    if at >= len(p.toks) {
        return Token::TokEnd
    }
    return p.toks[at]
}

fn list_set(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn p_advance(p: PState) {
    list_set(p.pos, 0, p.pos[0] + 1)
}

fn p_op_is(p: PState, op: String) -> Bool {
    return match p_peek(p) {
        Token::TokOp(o) => o == op,
        Token::TokNum(_) => false,
        Token::TokStr(_) => false,
        Token::TokIdent(_) => false,
        Token::TokEnd => false,
    }
}

fn p_mark_err(p: PState) {
    list_set(p.err, 0, 1)
}

fn p_push(p: PState, node: Expr) -> Int {
    push(p.arena, node)
    return len(p.arena) - 1
}

fn tok_kind(t: Token) -> Int {
    return match t {
        Token::TokEnd => 0,
        Token::TokNum(_) => 1,
        Token::TokStr(_) => 2,
        Token::TokIdent(_) => 3,
        Token::TokOp(_) => 4,
    }
}

fn tok_num(t: Token) -> Float {
    return match t {
        Token::TokNum(v) => v,
        Token::TokStr(_) => 0.0,
        Token::TokIdent(_) => 0.0,
        Token::TokOp(_) => 0.0,
        Token::TokEnd => 0.0,
    }
}

fn tok_str(t: Token) -> String {
    return match t {
        Token::TokStr(v) => v,
        Token::TokNum(_) => "",
        Token::TokIdent(_) => "",
        Token::TokOp(_) => "",
        Token::TokEnd => "",
    }
}

fn tok_ident(t: Token) -> String {
    return match t {
        Token::TokIdent(v) => v,
        Token::TokNum(_) => "",
        Token::TokStr(_) => "",
        Token::TokOp(_) => "",
        Token::TokEnd => "",
    }
}

fn tok_op(t: Token) -> String {
    return match t {
        Token::TokOp(v) => v,
        Token::TokNum(_) => "",
        Token::TokStr(_) => "",
        Token::TokIdent(_) => "",
        Token::TokEnd => "",
    }
}

fn p_primary(p: PState) -> Int {
    let tok = p_peek(p)
    let kind = tok_kind(tok)
    if kind == 1 {
        p_advance(p)
        return p_push(p, Expr::Num(tok_num(tok)))
    }
    if kind == 2 {
        p_advance(p)
        return p_push(p, Expr::Text(tok_str(tok)))
    }
    if kind == 4 {
        let o = tok_op(tok)
        if starts_with(o, "#") {
            p_advance(p)
            return p_push(p, Expr::Bad(o))
        }
        if o == "(" {
            p_advance(p)
            let inner = p_expr(p)
            if p_op_is(p, ")") {
                p_advance(p)
            } else {
                p_mark_err(p)
            }
            return inner
        }
        if o == "-" {
            p_advance(p)
            let inner = p_unary(p)
            return p_push(p, Expr::Neg(inner))
        }
        if o == "+" {
            p_advance(p)
            let inner = p_unary(p)
            return p_push(p, Expr::Pos(inner))
        }
        p_mark_err(p)
        p_advance(p)
        return p_push(p, Expr::Bad("#VALUE!"))
    }
    if kind == 3 {
        let name = tok_ident(tok)
        p_advance(p)
        if p_op_is(p, "(") {
            p_advance(p)
            let args: List<Int> = []
            if !p_op_is(p, ")") {
                var more = true
                while more {
                    let arg = p_expr(p)
                    push(args, arg)
                    if p_op_is(p, ",") {
                        p_advance(p)
                    } else {
                        more = false
                    }
                }
            }
            if p_op_is(p, ")") {
                p_advance(p)
            } else {
                p_mark_err(p)
            }
            return p_push(p, Expr::Call(name, args))
        }
        let u = upper(name)
        if u == "TRUE" {
            return p_push(p, Expr::BoolLit(true))
        }
        if u == "FALSE" {
            return p_push(p, Expr::BoolLit(false))
        }
        if p_op_is(p, ":") {
            p_advance(p)
            let endTok = p_peek(p)
            if tok_kind(endTok) != 3 {
                p_mark_err(p)
                return p_push(p, Expr::Bad("#REF!"))
            }
            let endName = tok_ident(endTok)
            p_advance(p)
            let a = parse_ref(name)
            let b = parse_ref(endName)
            if a == "" || b == "" {
                return p_push(p, Expr::Bad("#REF!"))
            }
            let pa = ref_parts(a)
            let pb = ref_parts(b)
            let c1 = if pa.0 <= pb.0 { pa.0 } else { pb.0 }
            let c2 = if pa.0 <= pb.0 { pb.0 } else { pa.0 }
            let r1 = if pa.1 <= pb.1 { pa.1 } else { pb.1 }
            let r2 = if pa.1 <= pb.1 { pb.1 } else { pa.1 }
            return p_push(p, Expr::Range(cell_name(c1, r1), cell_name(c2, r2)))
        }
        let ref = parse_ref(name)
        if ref != "" {
            return p_push(p, Expr::Ref(ref))
        }
        if looks_like_ref(name) {
            return p_push(p, Expr::Bad("#REF!"))
        }
        return p_push(p, Expr::Bad("#NAME?"))
    }
    p_mark_err(p)
    return p_push(p, Expr::Bad("#VALUE!"))
}

fn p_unary(p: PState) -> Int {
    if p_op_is(p, "-") {
        p_advance(p)
        let inner = p_unary(p)
        return p_push(p, Expr::Neg(inner))
    }
    if p_op_is(p, "+") {
        p_advance(p)
        let inner = p_unary(p)
        return p_push(p, Expr::Pos(inner))
    }
    return p_primary(p)
}

fn p_mul(p: PState) -> Int {
    var left = p_unary(p)
    var more = true
    while more {
        if p_op_is(p, "*") {
            p_advance(p)
            let right = p_unary(p)
            left = p_push(p, Expr::Bin("*", left, right))
        } else if p_op_is(p, "/") {
            p_advance(p)
            let right = p_unary(p)
            left = p_push(p, Expr::Bin("/", left, right))
        } else {
            more = false
        }
    }
    return left
}

fn p_add(p: PState) -> Int {
    var left = p_mul(p)
    var more = true
    while more {
        if p_op_is(p, "+") {
            p_advance(p)
            let right = p_mul(p)
            left = p_push(p, Expr::Bin("+", left, right))
        } else if p_op_is(p, "-") {
            p_advance(p)
            let right = p_mul(p)
            left = p_push(p, Expr::Bin("-", left, right))
        } else {
            more = false
        }
    }
    return left
}

fn p_concat(p: PState) -> Int {
    var left = p_add(p)
    var more = true
    while more {
        if p_op_is(p, "&") {
            p_advance(p)
            let right = p_add(p)
            left = p_push(p, Expr::Bin("&", left, right))
        } else {
            more = false
        }
    }
    return left
}

fn p_cmp(p: PState) -> Int {
    var left = p_concat(p)
    var more = true
    while more {
        let op = tok_op(p_peek(p))
        if op == "=" || op == "<>" || op == "<" || op == "<=" || op == ">" || op == ">=" {
            p_advance(p)
            let right = p_concat(p)
            left = p_push(p, Expr::Bin(op, left, right))
        } else {
            more = false
        }
    }
    return left
}

fn p_expr(p: PState) -> Int {
    return p_cmp(p)
}

// Compile a formula (with leading "=") into the arena and return its root index.
fn compile_formula(sheet: Sheet, raw: String) -> Int {
    if len(raw) <= 1 {
        push(sheet.arena, Expr::Bad("#VALUE!"))
        return len(sheet.arena) - 1
    }
    let body = slice(raw, 1, len(raw))
    let toks = lex_formula(body)
    let p = PState { toks: toks, pos: [0], arena: sheet.arena, err: [0] }
    let root = p_expr(p)
    let leftover = p.pos[0] < len(p.toks) && tok_kind(p_peek(p)) != 0
    if p.err[0] != 0 || leftover {
        return p_push(p, Expr::Bad("#VALUE!"))
    }
    return root
}

// ---------- evaluator ----------
fn raw_to_value(raw: String) -> Value {
    let t = trim(raw)
    if t == "" {
        return Value::Empty
    }
    let u = upper(t)
    if u == "TRUE" {
        return Value::Bool(true)
    }
    if u == "FALSE" {
        return Value::Bool(false)
    }
    let sentinel = -999999999999999.0
    let n = parse_float_or(t, sentinel)
    if n != sentinel {
        return Value::Num(n)
    }
    return Value::Text(raw)
}

fn empty_num(x: Float) -> Bool {
    return x == -999999999999999.0
}

fn eval_cell(sheet: Sheet, addr: String) -> Value {
    if addr == "" {
        return Value::Err("#REF!")
    }
    if sheet.values.contains(addr) {
        return sheet.values.get_or(addr, Value::Empty)
    }
    if !sheet.raws.contains(addr) {
        return Value::Empty
    }
    let raw = sheet.raws.get_or(addr, "")
    if raw == "" {
        return Value::Empty
    }
    let st = sheet.status.get_or(addr, 0)
    if st == 1 {
        return Value::Err("#CIRC!")
    }
    if !starts_with(raw, "=") {
        let v = raw_to_value(raw)
        sheet.values.insert(addr, v)
        return v
    }
    sheet.status.insert(addr, 1)
    let root = sheet.roots.get_or(addr, -1)
    var result = Value::Err("#VALUE!")
    if root >= 0 && root < len(sheet.arena) {
        result = eval_node(sheet, root)
    }
    sheet.status.insert(addr, 2)
    sheet.values.insert(addr, result)
    return result
}

fn range_values(sheet: Sheet, start: String, end: String) -> List<Value> {
    let out: List<Value> = []
    let a = ref_parts(start)
    let b = ref_parts(end)
    var r = a.1
    while r <= b.1 {
        var c = a.0
        while c <= b.0 {
            push(out, eval_cell(sheet, cell_name(c, r)))
            c = c + 1
        }
        r = r + 1
    }
    return out
}

fn range_start_of(node: Expr) -> String {
    return match node {
        Expr::Range(s, _) => s,
        Expr::Num(_) => "",
        Expr::Text(_) => "",
        Expr::BoolLit(_) => "",
        Expr::Ref(_) => "",
        Expr::Neg(_) => "",
        Expr::Pos(_) => "",
        Expr::Bin(_, _, _) => "",
        Expr::Call(_, _) => "",
        Expr::Bad(_) => "",
    }
}

fn range_end_of(node: Expr) -> String {
    return match node {
        Expr::Range(_, e) => e,
        Expr::Num(_) => "",
        Expr::Text(_) => "",
        Expr::BoolLit(_) => "",
        Expr::Ref(_) => "",
        Expr::Neg(_) => "",
        Expr::Pos(_) => "",
        Expr::Bin(_, _, _) => "",
        Expr::Call(_, _) => "",
        Expr::Bad(_) => "",
    }
}

fn eval_arg_values(sheet: Sheet, nodeIdx: Int) -> List<Value> {
    let out: List<Value> = []
    let idx = nodeIdx
    if idx >= 0 && idx < len(sheet.arena) {
        let node = sheet.arena[idx]
        let start = range_start_of(node)
        let endAddr = range_end_of(node)
        if start != "" && endAddr != "" {
            let vals = range_values(sheet, start, endAddr)
            for v in vals {
                push(out, v)
            }
            return out
        }
    }
    push(out, eval_node(sheet, nodeIdx))
    return out
}

fn first_err(vals: List<Value>) -> String {
    for v in vals {
        let e = err_text(v)
        if e != "" {
            return e
        }
    }
    return ""
}

fn is_num_value(v: Value) -> Bool {
    return match v {
        Value::Num(_) => true,
        Value::Empty => false,
        Value::Text(_) => false,
        Value::Bool(_) => false,
        Value::Err(_) => false,
    }
}

fn collect_args(sheet: Sheet, args: List<Int>) -> List<Value> {
    let out: List<Value> = []
    for argIdx in args {
        let vals = eval_arg_values(sheet, argIdx)
        for v in vals {
            push(out, v)
        }
    }
    return out
}

fn fn_sum(vals: List<Value>) -> Value {
    let e = first_err(vals)
    if e != "" {
        return Value::Err(e)
    }
    var total = 0.0
    for v in vals {
        if is_num_value(v) {
            total = total + value_num(v)
        }
    }
    return Value::Num(total)
}

fn fn_average(vals: List<Value>) -> Value {
    let e = first_err(vals)
    if e != "" {
        return Value::Err(e)
    }
    var total = 0.0
    var count = 0
    for v in vals {
        if is_num_value(v) {
            total = total + value_num(v)
            count = count + 1
        }
    }
    if count == 0 {
        return Value::Err("#DIV/0!")
    }
    return Value::Num(total / float(count))
}

fn fn_minmax(vals: List<Value>, wantMax: Bool) -> Value {
    let e = first_err(vals)
    if e != "" {
        return Value::Err(e)
    }
    var found = false
    var best = 0.0
    for v in vals {
        if is_num_value(v) {
            let n = value_num(v)
            if !found {
                best = n
                found = true
            } else if wantMax && n > best {
                best = n
            } else if !wantMax && n < best {
                best = n
            }
        }
    }
    if !found {
        return Value::Num(0.0)
    }
    return Value::Num(best)
}

fn fn_count(vals: List<Value>) -> Value {
    var count = 0
    for v in vals {
        if is_num_value(v) {
            count = count + 1
        }
    }
    return Value::Num(float(count))
}

fn fn_concat(vals: List<Value>) -> Value {
    let e = first_err(vals)
    if e != "" {
        return Value::Err(e)
    }
    let out = text::Builder { parts: [] }
    for v in vals {
        out.push(display_text(v))
    }
    return Value::Text(out.to_string())
}

fn fn_one_text(vals: List<Value>, mode: Int) -> Value {
    // mode 0 = LEN, 1 = UPPER, 2 = LOWER
    if len(vals) != 1 {
        return Value::Err("#VALUE!")
    }
    let v = vals[0]
    if is_err(v) {
        return v
    }
    let s = display_text(v)
    if mode == 0 {
        return Value::Num(float(len(s)))
    }
    if mode == 1 {
        return Value::Text(upper(s))
    }
    return Value::Text(lower(s))
}

fn fn_round(vals: List<Value>) -> Value {
    if len(vals) != 2 {
        return Value::Err("#VALUE!")
    }
    let e = first_err(vals)
    if e != "" {
        return Value::Err(e)
    }
    let nx = to_num(vals[0])
    if is_err(nx) {
        return nx
    }
    let nd = to_num(vals[1])
    if is_err(nd) {
        return nd
    }
    let x = value_num(nx)
    let dRaw = value_num(nd)
    let d = int(dRaw)
    let factor = pow(10.0, float(d))
    return Value::Num(round(x * factor) / factor)
}

fn fn_abs(vals: List<Value>) -> Value {
    if len(vals) != 1 {
        return Value::Err("#VALUE!")
    }
    if is_err(vals[0]) {
        return vals[0]
    }
    let n = to_num(vals[0])
    if is_err(n) {
        return n
    }
    let x = value_num(n)
    return Value::Num(abs(x))
}

fn eval_call(sheet: Sheet, name: String, args: List<Int>) -> Value {
    let fname = upper(name)
    if fname == "IF" {
        if len(args) != 3 {
            return Value::Err("#VALUE!")
        }
        let condVal = eval_node(sheet, args[0])
        if is_err(condVal) {
            return condVal
        }
        let b = to_bool(condVal)
        if is_err(b) {
            return b
        }
        let truth = bool_value(b)
        if truth {
            return eval_node(sheet, args[1])
        }
        return eval_node(sheet, args[2])
    }
    if fname != "SUM" && fname != "AVERAGE" && fname != "MIN" && fname != "MAX" && fname != "COUNT" &&
        fname != "CONCAT" &&
        fname != "LEN" &&
        fname != "UPPER" &&
        fname != "LOWER" &&
        fname != "ROUND" &&
        fname != "ABS" {
        return Value::Err("#NAME?")
    }
    let vals = collect_args(sheet, args)
    if fname == "SUM" {
        return fn_sum(vals)
    }
    if fname == "AVERAGE" {
        return fn_average(vals)
    }
    if fname == "MIN" {
        return fn_minmax(vals, false)
    }
    if fname == "MAX" {
        return fn_minmax(vals, true)
    }
    if fname == "COUNT" {
        return fn_count(vals)
    }
    if fname == "CONCAT" {
        return fn_concat(vals)
    }
    if fname == "LEN" {
        return fn_one_text(vals, 0)
    }
    if fname == "UPPER" {
        return fn_one_text(vals, 1)
    }
    if fname == "LOWER" {
        return fn_one_text(vals, 2)
    }
    if fname == "ROUND" {
        return fn_round(vals)
    }
    return fn_abs(vals)
}

fn eval_neg_node(sheet: Sheet, child: Int) -> Value {
    let v = eval_node(sheet, child)
    if is_err(v) {
        return v
    }
    let n = to_num(v)
    if is_err(n) {
        return n
    }
    return Value::Num(-value_num(n))
}

fn eval_bin_node(sheet: Sheet, op: String, l: Int, r: Int) -> Value {
    let lv = eval_node(sheet, l)
    let rv = eval_node(sheet, r)
    return apply_bin(op, lv, rv)
}

fn eval_node(sheet: Sheet, idx: Int) -> Value {
    if idx < 0 || idx >= len(sheet.arena) {
        return Value::Err("#VALUE!")
    }
    let node = sheet.arena[idx]
    return match node {
        Expr::Num(n) => Value::Num(n),
        Expr::Text(s) => Value::Text(s),
        Expr::BoolLit(b) => Value::Bool(b),
        Expr::Ref(addr) => eval_cell(sheet, addr),
        Expr::Range(_, _) => Value::Err("#VALUE!"),
        Expr::Neg(child) => eval_neg_node(sheet, child),
        Expr::Pos(child) => eval_node(sheet, child),
        Expr::Bin(op, l, r) => eval_bin_node(sheet, op, l, r),
        Expr::Call(name, args) => eval_call(sheet, name, args),
        Expr::Bad(msg) => Value::Err(msg),
    }
}

// Full recalculation. Formula ASTs are cached; values are evaluated once per
// recalculating pass with a memo Map and visiting status for cycle detection.
fn recalc_all(sheet: Sheet) {
    sheet.status.clear()
    sheet.values.clear()
    let keys = sheet.raws.keys()
    for addr in keys {
        eval_cell(sheet, addr)
    }
}

// ---------- public cell operations ----------
fn nothing() {
}

fn collect_range_cells(start: String, end: String, out: List<String>) {
    let a = ref_parts(start)
    let b = ref_parts(end)
    var r = a.1
    while r <= b.1 {
        var c = a.0
        while c <= b.0 {
            push(out, cell_name(c, r))
            c = c + 1
        }
        r = r + 1
    }
}

fn collect_bin_refs(sheet: Sheet, l: Int, r: Int, out: List<String>) {
    collect_refs_in(sheet, l, out)
    collect_refs_in(sheet, r, out)
}

fn collect_call_refs(sheet: Sheet, args: List<Int>, out: List<String>) {
    for arg in args {
        collect_refs_in(sheet, arg, out)
    }
}

fn collect_refs_in(sheet: Sheet, idx: Int, out: List<String>) {
    if idx < 0 || idx >= len(sheet.arena) {
        return
    }
    let node = sheet.arena[idx]
    match node {
        Expr::Num(_) => nothing(),
        Expr::Text(_) => nothing(),
        Expr::BoolLit(_) => nothing(),
        Expr::Ref(a) => push(out, a),
        Expr::Range(s, e) => collect_range_cells(s, e, out),
        Expr::Neg(c) => collect_refs_in(sheet, c, out),
        Expr::Pos(c) => collect_refs_in(sheet, c, out),
        Expr::Bin(_, l, r) => collect_bin_refs(sheet, l, r, out),
        Expr::Call(_, args) => collect_call_refs(sheet, args, out),
        Expr::Bad(_) => nothing(),
    }
}

fn remove_dep(sheet: Sheet, dep: String, cell: String) {
    let cur = sheet.deps.get_or(dep, "")
    let marker = "|" + cell + "|"
    let next = replace(cur, marker, "|")
    if next == "|" || next == "" {
        sheet.deps.remove(dep)
    } else {
        sheet.deps.insert(dep, next)
    }
}

fn add_dep(sheet: Sheet, dep: String, cell: String) {
    let cur = sheet.deps.get_or(dep, "|")
    let marker = "|" + cell + "|"
    if !contains(cur, marker) {
        sheet.deps.insert(dep, cur + cell + "|")
    }
}

fn recalc_from(sheet: Sheet, addr: String) {
    let dirty: List<String> = [addr]
    let seen: Map<String, Int> = Map::new()
    seen.insert(addr, 1)
    var i = 0
    while i < len(dirty) {
        let cur = dirty[i]
        let packed = sheet.deps.get_or(cur, "")
        if packed != "" {
            let parts = split(packed, "|")
            for dep in parts {
                if dep != "" && !seen.contains(dep) {
                    seen.insert(dep, 1)
                    push(dirty, dep)
                }
            }
        }
        i = i + 1
    }
    sheet.status.clear()
    for d in dirty {
        sheet.values.remove(d)
    }
    for d in dirty {
        eval_cell(sheet, d)
    }
}

fn set_raw_internal(sheet: Sheet, addr: String, raw: String) {
    let oldRoot = sheet.roots.get_or(addr, -1)
    if oldRoot >= 0 {
        let oldRefs: List<String> = []
        collect_refs_in(sheet, oldRoot, oldRefs)
        for d in oldRefs {
            remove_dep(sheet, d, addr)
        }
    }
    if raw == "" {
        sheet.raws.remove(addr)
        sheet.roots.remove(addr)
        return
    }
    sheet.raws.insert(addr, raw)
    if starts_with(raw, "=") {
        let root = compile_formula(sheet, raw)
        sheet.roots.insert(addr, root)
        let newRefs: List<String> = []
        collect_refs_in(sheet, root, newRefs)
        for d in newRefs {
            add_dep(sheet, d, addr)
        }
    } else {
        sheet.roots.remove(addr)
    }
}

fn escape_field(raw: String) -> String {
    var esc = replace(raw, "\\\\", "\\\\\\\\")
    esc = replace(esc, "\\t", "\\\\t")
    esc = replace(esc, "\\n", "\\\\n")
    esc = replace(esc, "\\r", "\\\\r")
    return esc
}

fn serialize_sheet(sheet: Sheet) -> String {
    let out = text::Builder { parts: [] }
    for addr in sheet.raws.keys() {
        let raw = sheet.raws.get_or(addr, "")
        out.push(addr + "\\t" + escape_field(raw) + "\\n")
    }
    for addr in sheet.styles.keys() {
        let style = sheet.styles.get_or(addr, "")
        out.push("!" + addr + "\\t" + escape_field(style) + "\\n")
    }
    return out.to_string()
}

fn clear_strings(xs: List<String>) {
    while len(xs) > 0 {
        pop(xs)
    }
}

fn push_undo(sheet: Sheet) {
    while len(sheet.undo) >= 80 {
        remove_at(sheet.undo, 0)
    }
    push(sheet.undo, "s" + serialize_sheet(sheet))
    clear_strings(sheet.redo)
}

fn push_undo_cell(sheet: Sheet, addr: String, oldRaw: String) {
    while len(sheet.undo) >= 80 {
        remove_at(sheet.undo, 0)
    }
    push(sheet.undo, "c" + addr + "\\n" + escape_field(oldRaw))
    clear_strings(sheet.redo)
}

fn unescape_field(s: String) -> String {
    let out = text::Builder { parts: [] }
    var i = 0
    let n = len(s)
    while i < n {
        let ch = char_at(s, i)
        if ch == "\\\\" && i + 1 < n {
            let next = char_at(s, i + 1)
            if next == "n" {
                out.push("\\n")
            } else if next == "t" {
                out.push("\\t")
            } else if next == "r" {
                out.push("\\r")
            } else if next == "\\\\" {
                out.push("\\\\")
            } else {
                out.push(next)
            }
            i = i + 2
        } else {
            out.push(ch)
            i = i + 1
        }
    }
    return out.to_string()
}

fn restore_snapshot(sheet: Sheet, text: String) {
    sheet.raws.clear()
    sheet.roots.clear()
    sheet.values.clear()
    sheet.status.clear()
    sheet.deps.clear()
    sheet.styles.clear()
    if text == "" {
        return
    }
    let lines = split(text, "\\n")
    for line in lines {
        if line != "" {
            let tab = index_of(line, "\\t")
            if tab > 0 {
                if starts_with(line, "!") {
                    let addr = slice(line, 1, tab)
                    let style = unescape_field(slice(line, tab + 1, len(line)))
                    if style != "" && parse_ref(addr) != "" {
                        sheet.styles.insert(addr, style)
                    }
                } else {
                    let addr = slice(line, 0, tab)
                    let raw = unescape_field(slice(line, tab + 1, len(line)))
                    if raw != "" && parse_ref(addr) != "" {
                        set_raw_internal(sheet, addr, raw)
                    }
                }
            }
        }
    }
}

fn set_cell(sheet: Sheet, addr: String, raw: String) {
    let canon = parse_ref(addr)
    if canon == "" {
        return
    }
    let oldRaw = sheet.raws.get_or(canon, "")
    push_undo_cell(sheet, canon, oldRaw)
    set_raw_internal(sheet, canon, raw)
    recalc_from(sheet, canon)
}

fn clear_sheet(sheet: Sheet) {
    sheet.raws.clear()
    sheet.roots.clear()
    sheet.values.clear()
    sheet.status.clear()
    sheet.deps.clear()
    sheet.styles.clear()
    clear_strings(sheet.undo)
    clear_strings(sheet.redo)
}

fn undo_sheet(sheet: Sheet) -> Bool {
    if len(sheet.undo) == 0 {
        return false
    }
    let record = pop(sheet.undo)
    if starts_with(record, "s") {
        push(sheet.redo, "s" + serialize_sheet(sheet))
        restore_snapshot(sheet, slice(record, 1, len(record)))
        recalc_all(sheet)
        return true
    }
    if starts_with(record, "c") {
        let nl = index_of(record, "\\n")
        if nl < 0 {
            return false
        }
        let addr = slice(record, 1, nl)
        let oldRaw = unescape_field(slice(record, nl + 1, len(record)))
        let curRaw = sheet.raws.get_or(addr, "")
        push(sheet.redo, "c" + addr + "\\n" + escape_field(curRaw))
        set_raw_internal(sheet, addr, oldRaw)
        recalc_from(sheet, addr)
        return true
    }
    return false
}

fn redo_sheet(sheet: Sheet) -> Bool {
    if len(sheet.redo) == 0 {
        return false
    }
    let record = pop(sheet.redo)
    if starts_with(record, "s") {
        push(sheet.undo, "s" + serialize_sheet(sheet))
        restore_snapshot(sheet, slice(record, 1, len(record)))
        recalc_all(sheet)
        return true
    }
    if starts_with(record, "c") {
        let nl = index_of(record, "\\n")
        if nl < 0 {
            return false
        }
        let addr = slice(record, 1, nl)
        let newRaw = unescape_field(slice(record, nl + 1, len(record)))
        let curRaw = sheet.raws.get_or(addr, "")
        push(sheet.undo, "c" + addr + "\\n" + escape_field(curRaw))
        set_raw_internal(sheet, addr, newRaw)
        recalc_from(sheet, addr)
        return true
    }
    return false
}

fn get_raw(sheet: Sheet, addr: String) -> String {
    let canon = parse_ref(addr)
    if canon == "" {
        return ""
    }
    return sheet.raws.get_or(canon, "")
}

fn get_value(sheet: Sheet, addr: String) -> Value {
    let canon = parse_ref(addr)
    if canon == "" {
        return Value::Err("#REF!")
    }
    return eval_cell(sheet, canon)
}

fn get_display(sheet: Sheet, addr: String) -> String {
    return display_text(get_value(sheet, addr))
}

fn eval_formula_text(sheet: Sheet, formula: String) -> String {
    // Evaluate a formula without storing it: compile into the arena and evaluate.
    let root = compile_formula(sheet, formula)
    return display_text(eval_node(sheet, root))
}

// ---------- CSV ----------
fn csv_escape(s: String) -> String {
    if contains(s, ",") || contains(s, "\\"") || contains(s, "\\n") || contains(s, "\\r") {
        return "\\"" + replace(s, "\\"", "\\"\\"") + "\\""
    }
    return s
}

fn used_cols(sheet: Sheet) -> Int {
    var maxC = -1
    for addr in sheet.raws.keys() {
        let parts = ref_parts(addr)
        if parts.0 > maxC {
            maxC = parts.0
        }
    }
    return maxC
}

fn used_rows(sheet: Sheet) -> Int {
    var maxR = 0
    for addr in sheet.raws.keys() {
        let parts = ref_parts(addr)
        if parts.1 > maxR {
            maxR = parts.1
        }
    }
    return maxR
}

fn export_csv(sheet: Sheet) -> String {
    let maxC = used_cols(sheet)
    let maxR = used_rows(sheet)
    if maxC < 0 || maxR < 1 {
        return ""
    }
    let out = text::Builder { parts: [] }
    var r = 1
    while r <= maxR {
        var c = 0
        while c <= maxC {
            if c > 0 {
                out.push(",")
            }
            let text = get_display(sheet, cell_name(c, r))
            out.push(csv_escape(text))
            c = c + 1
        }
        if r < maxR {
            out.push("\\n")
        }
        r = r + 1
    }
    return out.to_string()
}

fn parse_csv_rows(text: String) -> List<List<String>> {
    let rows: List<List<String>> = []
    var row: List<String> = []
    var field = ""
    var inQuotes = false
    var pending = false
    var i = 0
    let n = len(text)
    while i < n {
        let ch = char_at(text, i)
        if inQuotes {
            if ch == "\\"" {
                if i + 1 < n && char_at(text, i + 1) == "\\"" {
                    field = field + "\\""
                    i = i + 2
                } else {
                    inQuotes = false
                    i = i + 1
                }
            } else {
                field = field + ch
                i = i + 1
            }
        } else if ch == "\\"" && field == "" {
            inQuotes = true
            pending = true
            i = i + 1
        } else if ch == "," {
            push(row, field)
            field = ""
            pending = true
            i = i + 1
        } else if ch == "\\n" || ch == "\\r" {
            if ch == "\\r" && i + 1 < n && char_at(text, i + 1) == "\\n" {
                i = i + 1
            }
            push(row, field)
            push(rows, row)
            row = []
            field = ""
            pending = false
            i = i + 1
        } else {
            field = field + ch
            pending = true
            i = i + 1
        }
    }
    if pending || field != "" || len(row) > 0 {
        push(row, field)
        push(rows, row)
    }
    return rows
}

fn import_csv(sheet: Sheet, text: String) {
    let rows = parse_csv_rows(text)
    sheet.raws.clear()
    sheet.roots.clear()
    sheet.values.clear()
    sheet.status.clear()
    sheet.deps.clear()
    sheet.styles.clear()
    var r = 0
    for row in rows {
        let rowNum = r + 1
        if rowNum <= max_rows() {
            var c = 0
            for field in row {
                if c < max_cols() {
                    if field != "" {
                        set_raw_internal(sheet, cell_name(c, rowNum), field)
                    }
                    c = c + 1
                }
            }
        }
        r = r + 1
    }
    recalc_all(sheet)
}

// Range helpers for the app's copy/paste and selection.
fn range_tsv(sheet: Sheet, r1: Int, c1: Int, r2: Int, c2: Int) -> String {
    let out = text::Builder { parts: [] }
    var r = r1
    while r <= r2 {
        var c = c1
        while c <= c2 {
            if c > c1 {
                out.push("\\t")
            }
            let raw = sheet.raws.get_or(cell_name(c, r + 1), "")
            out.push(replace(replace(raw, "\\t", " "), "\\n", " "))
            c = c + 1
        }
        if r < r2 {
            out.push("\\n")
        }
        r = r + 1
    }
    return out.to_string()
}

// ---------- formatting and number display (v0.21) ----------
fn style_of(sheet: Sheet, addr: String) -> String {
    let canon = parse_ref(addr)
    if canon == "" {
        return ""
    }
    return sheet.styles.get_or(canon, "")
}

fn style_set_raw(sheet: Sheet, addr: String, style: String) {
    let canon = parse_ref(addr)
    if canon == "" {
        return
    }
    if style == "" {
        sheet.styles.remove(canon)
    } else {
        sheet.styles.insert(canon, style)
    }
}

fn style_toggle(sheet: Sheet, addr: String, flag: String) -> String {
    let canon = parse_ref(addr)
    if canon == "" {
        return ""
    }
    var st = sheet.styles.get_or(canon, "")
    if contains(st, flag) {
        st = replace(st, flag, "")
    } else {
        st = st + flag
    }
    style_set_raw(sheet, canon, st)
    return st
}

fn style_set_number(sheet: Sheet, addr: String, mode: Int) -> String {
    let canon = parse_ref(addr)
    if canon == "" {
        return ""
    }
    var st = replace(replace(sheet.styles.get_or(canon, ""), "t", ""), "f", "")
    if mode == 1 {
        st = st + "t"
    } else if mode == 2 {
        st = st + "f"
    }
    style_set_raw(sheet, canon, st)
    return st
}

fn group_digits(digits: String) -> String {
    let n = len(digits)
    let out = text::Builder { parts: [] }
    var i = 0
    while i < n {
        if i > 0 && (n - i) % 3 == 0 {
            out.push(",")
        }
        out.push(char_at(digits, i))
        i = i + 1
    }
    return out.to_string()
}

fn format_thousands(x: Float) -> String {
    let neg = x < 0.0
    let text = num_text(abs(x))
    let dot = index_of(text, ".")
    var whole = text
    var frac = ""
    if dot >= 0 {
        whole = slice(text, 0, dot)
        frac = slice(text, dot, len(text))
    }
    var out = group_digits(whole) + frac
    if neg {
        out = "-" + out
    }
    return out
}

fn format_fixed(x: Float) -> String {
    let neg = x < 0.0
    let total = int(round(abs(x) * 100.0))
    let whole = total / 100
    let frac = total % 100
    var fracText = from_int(frac)
    if frac < 10 {
        fracText = "0" + fracText
    }
    var out = group_digits(from_int(whole)) + "." + fracText
    if neg && total != 0 {
        out = "-" + out
    }
    return out
}

fn styled_value_text(v: Value, mode: Int) -> String {
    return match v {
        Value::Num(n) => if mode == 2 { format_fixed(n) } else { format_thousands(n) },
        Value::Empty => "",
        Value::Text(s) => s,
        Value::Bool(b) => if b { "TRUE" } else { "FALSE" },
        Value::Err(e) => e,
    }
}

fn get_display_styled(sheet: Sheet, addr: String) -> String {
    let st = style_of(sheet, addr)
    if contains(st, "f") {
        return styled_value_text(get_value(sheet, addr), 2)
    }
    if contains(st, "t") {
        return styled_value_text(get_value(sheet, addr), 1)
    }
    return get_display(sheet, addr)
}

// ---------- relative reference rewriting (v0.21) ----------
fn is_alpha_char(ch: String) -> Bool {
    return len(ch) == 1 && contains("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", ch)
}

fn rewrite_formula(raw: String, dRow: Int, dCol: Int) -> String {
    if !starts_with(raw, "=") || dRow == 0 && dCol == 0 {
        return raw
    }
    let n = len(raw)
    let out = text::Builder { parts: [] }
    out.push("=")
    var i = 1
    while i < n {
        let ch = char_at(raw, i)
        if ch == "\\"" {
            out.push(ch)
            i = i + 1
            var closed = false
            while i < n {
                let c = char_at(raw, i)
                out.push(c)
                i = i + 1
                if c == "\\"" {
                    if i < n && char_at(raw, i) == "\\"" {
                        out.push("\\"")
                        i = i + 1
                    } else {
                        closed = true
                        break
                    }
                }
            }
            if !closed {
                return raw
            }
        } else if ch == "$" || is_alpha_char(ch) {
            let start = i
            var colAbs = false
            var rowAbs = false
            if char_at(raw, i) == "$" {
                colAbs = true
                i = i + 1
            }
            let letterStart = i
            while i < n && is_alpha_char(char_at(raw, i)) {
                i = i + 1
            }
            let letters = i - letterStart
            if letters == 1 {
                if i < n && char_at(raw, i) == "$" {
                    rowAbs = true
                    i = i + 1
                }
                let digitStart = i
                while i < n && is_digit_char(char_at(raw, i)) {
                    i = i + 1
                }
                let digits = i - digitStart
                let boundary = i >= n ||
                    char_at(raw, i) != "_" && char_at(raw, i) != "$" &&
                        !is_alpha_char(char_at(raw, i)) &&
                        !is_digit_char(char_at(raw, i))
                if digits > 0 && boundary {
                    let col = index_of(
                        "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                        upper(slice(raw, letterStart, letterStart + 1)),
                    )
                    let row = parse_int_or(slice(raw, digitStart, i), 0)
                    if col >= 0 && row >= 1 {
                        let newCol = col + (if colAbs { 0 } else { dCol })
                        let newRow = row + (if rowAbs { 0 } else { dRow })
                        if newCol < 0 || newCol >= max_cols() || newRow < 1 || newRow > max_rows() {
                            out.push("#REF!")
                        } else {
                            if colAbs {
                                out.push("$")
                            }
                            out.push(col_name(newCol))
                            if rowAbs {
                                out.push("$")
                            }
                            out.push(from_int(newRow))
                        }
                    } else {
                        out.push(slice(raw, start, i))
                    }
                } else {
                    out.push(slice(raw, start, i))
                }
            } else {
                out.push(slice(raw, start, i))
            }
        } else {
            out.push(ch)
            i = i + 1
        }
    }
    return out.to_string()
}

fn fill_rect(
    sheet: Sheet,
    sR1: Int,
    sC1: Int,
    sR2: Int,
    sC2: Int,
    tR1: Int,
    tC1: Int,
    tR2: Int,
    tC2: Int,
) -> Int {
    let w = sC2 - sC1 + 1
    let h = sR2 - sR1 + 1
    if w <= 0 || h <= 0 {
        return 0
    }
    push_undo(sheet)
    var count = 0
    var r = tR1
    while r <= tR2 {
        var c = tC1
        while c <= tC2 {
            if r < sR1 || r > sR2 || c < sC1 || c > sC2 {
                let sr = sR1 + (r - sR1) % h
                let sc = sC1 + (c - sC1) % w
                let raw = get_raw(sheet, cell_name(sc, sr + 1))
                if starts_with(raw, "=") {
                    set_raw_internal(
                        sheet,
                        cell_name(c, r + 1),
                        rewrite_formula(raw, r - sr, c - sc),
                    )
                } else {
                    set_raw_internal(sheet, cell_name(c, r + 1), raw)
                }
                count = count + 1
            }
            c = c + 1
        }
        r = r + 1
    }
    recalc_all(sheet)
    return count
}

fn paste_tsv_from(sheet: Sheet, srcRow: Int, srcCol: Int, dstRow: Int, dstCol: Int, text: String) {
    if text == "" {
        return
    }
    let dRow = dstRow - srcRow
    let dCol = dstCol - srcCol
    push_undo(sheet)
    let rowTexts = split(replace(text, "\\r\\n", "\\n"), "\\n")
    var r = 0
    for line in rowTexts {
        let targetRow = dstRow + r + 1
        if targetRow <= max_rows() {
            let cells = split(line, "\\t")
            var c = 0
            for field in cells {
                let targetCol = dstCol + c
                if targetCol < max_cols() {
                    var raw = field
                    if starts_with(raw, "=") && (dRow != 0 || dCol != 0) {
                        raw = rewrite_formula(raw, dRow, dCol)
                    }
                    set_raw_internal(sheet, cell_name(targetCol, targetRow), raw)
                    c = c + 1
                }
            }
        }
        r = r + 1
    }
    recalc_all(sheet)
}

fn paste_tsv(sheet: Sheet, startRow: Int, startCol: Int, text: String) {
    paste_tsv_from(sheet, startRow, startCol, startRow, startCol, text)
}

fn clear_history(sheet: Sheet) {
    clear_strings(sheet.undo)
    clear_strings(sheet.redo)
}

fn sheet_cell_count(sheet: Sheet) -> Int {
    return sheet.raws.length()
}
`}]},{id:"numbers",name:"Money, math, dates",description:"Uses std/math, std/format and std/time: a loan payment, decimal-safe money text, sqrt and date helpers.",entry:"main.vel",files:[{name:"main.vel",source:`import std::format as fmt
import std::math as math
import std::time as time

fn main() {
    let payment = 250000.0 * (6.5 / 100.0 / 12.0) /
        (1.0 - math::pow(1.0 + 6.5 / 100.0 / 12.0, -360.0))
    print("payment: " + fmt::format_thousands(fmt::round_half_up(payment, 2), 2))
    print("sum 0.1 + 0.2: " + fmt::format_fixed(0.1 + 0.2, 2))
    print("2.675: " + fmt::format_fixed(2.675, 2))
    print("percent: " + fmt::format_percent(0.075, 2))
    print("sqrt 2: " + fmt::format_fixed(math::sqrt(2.0), 6))
    print("date: " + time::iso_date(time::days_from_date(2024, 2, 29)))
    let (h, m, s) = time::split_duration(3725)
    print("duration: " + time::pad2(h) + ":" + time::pad2(m) + ":" + time::pad2(s))
}
`}]}];var ut={crypto:`// Velith standard library: cryptographic building blocks (v0.36).
//
// Byte type: a byte string is \`List<Int>\` with each value in 0..255. Velith
// \`String\` is UTF-8 text and has no raw byte-string type; \`List<Int>\` already
// runs on C and Wasm, carries NUL and high bytes safely, and needs no new
// compiler type. \`bytes_from_string\` converts UTF-8 text to bytes.
//
// Pure Velith on C and Wasm: SHA-256, HMAC-SHA256, constant-time compare,
// base64 (standard alphabet, padded or unpadded), hex, X25519 (RFC 7748),
// AES-128-GCM and AES-256-GCM (NIST SP 800-38D), HKDF-SHA256 (RFC 5869) and
// PBKDF2-HMAC-SHA256 (RFC 8018). \`random_bytes\` is native only (operating
// system) and injected by the compiler, so \`import std::crypto\` still
// compiles on Wasm; only a real \`random_bytes\` call is refused there with
// E0401.
//
// These are the primitives a TLS 1.3 client needs, not a TLS client. There is
// still no handshake, record layer, certificate parsing, public-key signature
// verification or secure memory zeroing.
// ---- bytes ----
/// Convert UTF-8 text to a list of byte values 0..255.
fn bytes_from_string(text: String) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < len(text) {
        push(out, byte_at(text, i))
        i = i + 1
    }
    return out
}

// ---- 32-bit helpers (Velith has no bitwise operators) ----
fn rotr2(x: Int) -> Int {
    return (x / 4 + x % 4 * 1073741824) % 4294967296
}

fn rotr6(x: Int) -> Int {
    return (x / 64 + x % 64 * 67108864) % 4294967296
}

fn rotr7(x: Int) -> Int {
    return (x / 128 + x % 128 * 33554432) % 4294967296
}

fn rotr11(x: Int) -> Int {
    return (x / 2048 + x % 2048 * 2097152) % 4294967296
}

fn rotr13(x: Int) -> Int {
    return (x / 8192 + x % 8192 * 524288) % 4294967296
}

fn rotr17(x: Int) -> Int {
    return (x / 131072 + x % 131072 * 32768) % 4294967296
}

fn rotr18(x: Int) -> Int {
    return (x / 262144 + x % 262144 * 16384) % 4294967296
}

fn rotr19(x: Int) -> Int {
    return (x / 524288 + x % 524288 * 8192) % 4294967296
}

fn rotr22(x: Int) -> Int {
    return (x / 4194304 + x % 4194304 * 1024) % 4294967296
}

fn rotr25(x: Int) -> Int {
    return (x / 33554432 + x % 33554432 * 128) % 4294967296
}

fn xor32(a: Int, b: Int) -> Int {
    var x = a
    var y = b
    var out = 0
    var bit = 1
    while x > 0 || y > 0 {
        if x % 2 != y % 2 {
            out = out + bit
        }
        x = x / 2
        y = y / 2
        bit = bit * 2
    }
    return out
}

fn ch32(x: Int, y: Int, z: Int) -> Int {
    var a = x
    var b = y
    var c = z
    var out = 0
    var bit = 1
    while a > 0 || b > 0 || c > 0 {
        let xb = a % 2
        let yb = b % 2
        let zb = c % 2
        var rb = 0
        if xb == 1 {
            rb = yb
        } else {
            rb = zb
        }
        if rb == 1 {
            out = out + bit
        }
        a = a / 2
        b = b / 2
        c = c / 2
        bit = bit * 2
    }
    return out
}

fn maj32(x: Int, y: Int, z: Int) -> Int {
    var a = x
    var b = y
    var c = z
    var out = 0
    var bit = 1
    while a > 0 || b > 0 || c > 0 {
        let xb = a % 2
        let yb = b % 2
        let zb = c % 2
        if xb + yb + zb >= 2 {
            out = out + bit
        }
        a = a / 2
        b = b / 2
        c = c / 2
        bit = bit * 2
    }
    return out
}

fn sig0(x: Int) -> Int {
    return xor32(xor32(rotr2(x), rotr13(x)), rotr22(x))
}

fn sig1(x: Int) -> Int {
    return xor32(xor32(rotr6(x), rotr11(x)), rotr25(x))
}

fn small_sig0(x: Int) -> Int {
    return xor32(xor32(rotr7(x), rotr18(x)), x / 8)
}

fn small_sig1(x: Int) -> Int {
    return xor32(xor32(rotr17(x), rotr19(x)), x / 1024)
}

fn sha256_k() -> List<Int> {
    return [
        1116352408,
        1899447441,
        3049323471,
        3921009573,
        961987163,
        1508970993,
        2453635748,
        2870763221,
        3624381080,
        310598401,
        607225278,
        1426881987,
        1925078388,
        2162078206,
        2614888103,
        3248222580,
        3835390401,
        4022224774,
        264347078,
        604807628,
        770255983,
        1249150122,
        1555081692,
        1996064986,
        2554220882,
        2821834349,
        2952996808,
        3210313671,
        3336571891,
        3584528711,
        113926993,
        338241895,
        666307205,
        773529912,
        1294757372,
        1396182291,
        1695183700,
        1986661051,
        2177026350,
        2456956037,
        2730485921,
        2820302411,
        3259730800,
        3345764771,
        3516065817,
        3600352804,
        4094571909,
        275423344,
        430227734,
        506948616,
        659060556,
        883997877,
        958139571,
        1322822218,
        1537002063,
        1747873779,
        1955562222,
        2024104815,
        2227730452,
        2361852424,
        2428436474,
        2756734187,
        3204031479,
        3329325298,
    ]
}

fn push_word_be(out: List<Int>, word: Int) {
    push(out, word / 16777216 % 256)
    push(out, word / 65536 % 256)
    push(out, word / 256 % 256)
    push(out, word % 256)
}

fn sha256_pad(data: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < len(data) {
        push(out, data[i] % 256)
        i = i + 1
    }
    push(out, 128)
    while len(out) % 64 != 56 {
        push(out, 0)
    }
    let bit_len = len(data) * 8
    let hi = bit_len / 4294967296
    let lo = bit_len % 4294967296
    push_word_be(out, hi)
    push_word_be(out, lo)
    return out
}

/// SHA-256 of a byte list. Returns 32 raw bytes as a \`List<Int>\` (0..255).
fn sha256(data: List<Int>) -> List<Int> {
    let k = sha256_k()
    var h0 = 1779033703
    var h1 = 3144134277
    var h2 = 1013904242
    var h3 = 2773480762
    var h4 = 1359893119
    var h5 = 2600822924
    var h6 = 528734635
    var h7 = 1541459225
    let padded = sha256_pad(data)
    var offset = 0
    while offset < len(padded) {
        var w: List<Int> = []
        var i = 0
        while i < 16 {
            let j = offset + i * 4
            let word = padded[j] * 16777216 + padded[j + 1] * 65536 + padded[j + 2] * 256 +
                padded[j + 3]
            push(w, word)
            i = i + 1
        }
        while i < 64 {
            let w15 = w[i - 15]
            let w2 = w[i - 2]
            let next = (w[i - 16] + small_sig0(w15) + w[i - 7] + small_sig1(w2)) % 4294967296
            push(w, next)
            i = i + 1
        }
        var a = h0
        var b = h1
        var c = h2
        var d = h3
        var e = h4
        var f = h5
        var g = h6
        var h = h7
        var r = 0
        while r < 64 {
            let t1 = (h + sig1(e) + ch32(e, f, g) + k[r] + w[r]) % 4294967296
            let t2 = (sig0(a) + maj32(a, b, c)) % 4294967296
            h = g
            g = f
            f = e
            e = (d + t1) % 4294967296
            d = c
            c = b
            b = a
            a = (t1 + t2) % 4294967296
            r = r + 1
        }
        h0 = (h0 + a) % 4294967296
        h1 = (h1 + b) % 4294967296
        h2 = (h2 + c) % 4294967296
        h3 = (h3 + d) % 4294967296
        h4 = (h4 + e) % 4294967296
        h5 = (h5 + f) % 4294967296
        h6 = (h6 + g) % 4294967296
        h7 = (h7 + h) % 4294967296
        offset = offset + 64
    }
    var out: List<Int> = []
    push_word_be(out, h0)
    push_word_be(out, h1)
    push_word_be(out, h2)
    push_word_be(out, h3)
    push_word_be(out, h4)
    push_word_be(out, h5)
    push_word_be(out, h6)
    push_word_be(out, h7)
    return out
}

// ---- hex ----
fn hex_encode(data: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(data) {
        let b = data[i] % 256
        out = out + char_at("0123456789abcdef", b / 16) + char_at("0123456789abcdef", b % 16)
        i = i + 1
    }
    return out
}

fn hex_value(code: Int) -> Int {
    if code >= 48 && code <= 57 {
        return code - 48
    }
    if code >= 65 && code <= 70 {
        return code - 55
    }
    if code >= 97 && code <= 102 {
        return code - 87
    }
    return -1
}

/// Decode hex text (lower or upper case) to bytes; clear error on bad input.
fn hex_decode(text: String) -> Result<List<Int>, String> {
    let n = len(text)
    if n % 2 != 0 {
        return Result::Err("hex: odd length " + from_int(n))
    }
    var out: List<Int> = []
    var i = 0
    while i < n {
        let hi = hex_value(byte_at(text, i))
        if hi < 0 {
            return Result::Err("hex: invalid character at index " + from_int(i))
        }
        let lo = hex_value(byte_at(text, i + 1))
        if lo < 0 {
            return Result::Err("hex: invalid character at index " + from_int(i + 1))
        }
        push(out, hi * 16 + lo)
        i = i + 2
    }
    return Result::Ok(out)
}

/// SHA-256 of UTF-8 text, as a lowercase hex string.
fn sha256_hex(text: String) -> String {
    return hex_encode(sha256(bytes_from_string(text)))
}

/// SHA-256 of raw bytes, as a lowercase hex string.
fn sha256_bytes_hex(data: List<Int>) -> String {
    return hex_encode(sha256(data))
}

// ---- HMAC-SHA256 ----
/// HMAC-SHA256 of message bytes with key bytes. Returns 32 raw bytes.
fn hmac_sha256(key: List<Int>, message: List<Int>) -> List<Int> {
    var k = key
    if len(k) > 64 {
        k = sha256(k)
    }
    var ipad: List<Int> = []
    var opad: List<Int> = []
    var i = 0
    while i < 64 {
        var kb = 0
        if i < len(k) {
            kb = k[i] % 256
        }
        push(ipad, xor32(kb, 54))
        push(opad, xor32(kb, 92))
        i = i + 1
    }
    var inner = ipad
    var j = 0
    while j < len(message) {
        push(inner, message[j] % 256)
        j = j + 1
    }
    let inner_hash = sha256(inner)
    var outer = opad
    j = 0
    while j < len(inner_hash) {
        push(outer, inner_hash[j])
        j = j + 1
    }
    return sha256(outer)
}

/// HMAC-SHA256 as a lowercase hex string.
fn hmac_sha256_hex(key: List<Int>, message: List<Int>) -> String {
    return hex_encode(hmac_sha256(key, message))
}

// ---- constant-time compare ----
/// Compare two byte lists without an early exit; length mismatch returns false.
fn constant_time_eq(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) {
        return false
    }
    var diff = 0
    var i = 0
    while i < len(a) {
        diff = diff + abs(a[i] % 256 - b[i] % 256)
        i = i + 1
    }
    return diff == 0
}

// ---- base64 ----
fn b64_value(code: Int) -> Int {
    if code >= 65 && code <= 90 {
        return code - 65
    }
    if code >= 97 && code <= 122 {
        return code - 71
    }
    if code >= 48 && code <= 57 {
        return code + 4
    }
    if code == 43 {
        return 62
    }
    if code == 47 {
        return 63
    }
    return -1
}

/// Base64 encode bytes with the standard alphabet and padding.
fn base64_encode(data: List<Int>) -> String {
    var out = ""
    let n = len(data)
    var i = 0
    while i + 3 <= n {
        let b0 = data[i] % 256
        let b1 = data[i + 1] % 256
        let b2 = data[i + 2] % 256
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b0 / 4)
        out = out +
            char_at(
                "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
                b0 % 4 * 16 + b1 / 16,
            )
        out = out +
            char_at(
                "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
                b1 % 16 * 4 + b2 / 64,
            )
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b2 % 64)
        i = i + 3
    }
    if n - i == 1 {
        let b0 = data[i] % 256
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b0 / 4)
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b0 % 4 * 16)
        out = out + "=="
    } else if n - i == 2 {
        let b0 = data[i] % 256
        let b1 = data[i + 1] % 256
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b0 / 4)
        out = out +
            char_at(
                "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
                b0 % 4 * 16 + b1 / 16,
            )
        out = out +
            char_at("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", b1 % 16 * 4)
        out = out + "="
    }
    return out
}

/// Decode standard base64 text. Accepts padded or unpadded input and rejects
/// bad characters, bad length, misplaced padding and non-zero trailing bits.
fn base64_decode(text: String) -> Result<List<Int>, String> {
    let n = len(text)
    var vals: List<Int> = []
    var pad = 0
    var i = 0
    while i < n {
        let code = byte_at(text, i)
        if code == 61 {
            pad = pad + 1
            if pad > 2 {
                return Result::Err("base64: bad padding at index " + from_int(i))
            }
        } else {
            if pad > 0 {
                return Result::Err(
                    "base64: invalid character after padding at index " + from_int(i),
                )
            }
            let v = b64_value(code)
            if v < 0 {
                return Result::Err("base64: invalid character at index " + from_int(i))
            }
            push(vals, v)
        }
        i = i + 1
    }
    let m = len(vals)
    if m % 4 == 1 {
        return Result::Err("base64: invalid length (remainder 1)")
    }
    if pad > 0 {
        if n % 4 != 0 {
            return Result::Err("base64: bad padding: length must be a multiple of 4")
        }
        if pad == 1 && m % 4 != 3 {
            return Result::Err("base64: bad padding")
        }
        if pad == 2 && m % 4 != 2 {
            return Result::Err("base64: bad padding")
        }
    }
    var out: List<Int> = []
    var j = 0
    while m - j >= 4 {
        let v1 = vals[j]
        let v2 = vals[j + 1]
        let v3 = vals[j + 2]
        let v4 = vals[j + 3]
        push(out, v1 * 4 + v2 / 16)
        push(out, v2 % 16 * 16 + v3 / 4)
        push(out, v3 % 4 * 64 + v4)
        j = j + 4
    }
    let rem = m - j
    if rem == 2 {
        let v1 = vals[j]
        let v2 = vals[j + 1]
        if v2 % 16 != 0 {
            return Result::Err("base64: non-zero trailing bits")
        }
        push(out, v1 * 4 + v2 / 16)
    } else if rem == 3 {
        let v1 = vals[j]
        let v2 = vals[j + 1]
        let v3 = vals[j + 2]
        if v3 % 4 != 0 {
            return Result::Err("base64: non-zero trailing bits")
        }
        push(out, v1 * 4 + v2 / 16)
        push(out, v2 % 16 * 16 + v3 / 4)
    }
    return Result::Ok(out)
}

// \`random_bytes(n: Int) -> Result<List<Int>, String>\` is a native-only compiler
// builtin injected for \`import std::crypto\`; it reads the operating system
// (/dev/urandom on POSIX). On Wasm a call gives E0401 while the import compiles.
// ---- HKDF-SHA256 (RFC 5869) ----
/// HKDF-Extract: PRK = HMAC-SHA256(salt, IKM). An empty salt means 32 zero bytes.
fn hkdf_extract(salt: List<Int>, ikm: List<Int>) -> List<Int> {
    var key = salt
    if len(key) == 0 {
        var zeros: List<Int> = []
        var i = 0
        while i < 32 {
            push(zeros, 0)
            i = i + 1
        }
        key = zeros
    }
    return hmac_sha256(key, ikm)
}

/// HKDF-Expand: returns \`length\` bytes (at most 255 * 32 = 8160).
fn hkdf_expand(prk: List<Int>, info: List<Int>, length: Int) -> Result<List<Int>, String> {
    if length < 0 {
        return Result::Err("hkdf: length must be non-negative")
    }
    if length > 8160 {
        return Result::Err("hkdf: length too large (limit 8160 bytes)")
    }
    var out: List<Int> = []
    var t: List<Int> = []
    var counter = 1
    while len(out) < length {
        var msg = list_copy(t)
        var j = 0
        while j < len(info) {
            push(msg, info[j] % 256)
            j = j + 1
        }
        push(msg, counter)
        t = hmac_sha256(prk, msg)
        j = 0
        while j < len(t) && len(out) < length {
            push(out, t[j])
            j = j + 1
        }
        counter = counter + 1
    }
    return Result::Ok(out)
}

/// HKDF-SHA256 Extract then Expand, the TLS 1.3 key schedule primitive.
fn hkdf_sha256(
    salt: List<Int>,
    ikm: List<Int>,
    info: List<Int>,
    length: Int,
) -> Result<List<Int>, String> {
    let prk = hkdf_extract(salt, ikm)
    return hkdf_expand(prk, info, length)
}

// ---- PBKDF2-HMAC-SHA256 (RFC 8018) ----
/// PBKDF2 with HMAC-SHA256 as the PRF. Useful for password records, but this is
/// not Argon2: choose a high iteration count and do not treat the demo as enough.
fn pbkdf2_hmac_sha256(
    password: List<Int>,
    salt: List<Int>,
    iterations: Int,
    length: Int,
) -> Result<List<Int>, String> {
    if iterations < 1 {
        return Result::Err("pbkdf2: iterations must be at least 1")
    }
    if length < 0 {
        return Result::Err("pbkdf2: length must be non-negative")
    }
    if length > 1024 {
        return Result::Err("pbkdf2: length too large (limit 1024 bytes)")
    }
    var out: List<Int> = []
    var block = 1
    while len(out) < length {
        var msg = list_copy(salt)
        push(msg, block / 16777216 % 256)
        push(msg, block / 65536 % 256)
        push(msg, block / 256 % 256)
        push(msg, block % 256)
        var u = hmac_sha256(password, msg)
        var t = list_copy(u)
        var iter = 1
        while iter < iterations {
            u = hmac_sha256(password, u)
            var j = 0
            while j < 32 {
                list_set(t, j, byte_xor(t[j], u[j]))
                j = j + 1
            }
            iter = iter + 1
        }
        var k = 0
        while k < 32 && len(out) < length {
            push(out, t[k])
            k = k + 1
        }
        block = block + 1
    }
    return Result::Ok(out)
}

// ---- X25519 (RFC 7748) ----
fn list_copy(xs: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < len(xs) {
        push(out, xs[i])
        i = i + 1
    }
    return out
}

fn list_set(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn byte_xor(a: Int, b: Int) -> Int {
    return xor32(a % 256, b % 256)
}

fn pow2(n: Int) -> Int {
    var out = 1
    var i = 0
    while i < n {
        out = out * 2
        i = i + 1
    }
    return out
}

fn fe_zero() -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < 16 {
        push(out, 0)
        i = i + 1
    }
    return out
}

fn fe_one() -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < 16 {
        if i == 0 {
            push(out, 1)
        } else {
            push(out, 0)
        }
        i = i + 1
    }
    return out
}

fn fe_p() -> List<Int> {
    return [
        65517,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        65535,
        32767,
    ]
}

fn fe_from_bytes(bytes: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < 16 {
        push(out, bytes[i * 2] % 256 + bytes[i * 2 + 1] % 256 * 256)
        i = i + 1
    }
    return out
}

fn fe_to_bytes(fe: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < 16 {
        let v = fe[i]
        push(out, v % 256)
        push(out, v / 256 % 256)
        i = i + 1
    }
    return out
}

fn fe_cmp(a: List<Int>, b: List<Int>) -> Int {
    var i = 15
    while i >= 0 {
        if a[i] != b[i] {
            if a[i] > b[i] {
                return 1
            }
            return -1
        }
        i = i - 1
    }
    return 0
}

fn fe_raw_sub(a: List<Int>, b: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var borrow = 0
    var i = 0
    while i < 16 {
        var v = a[i] - b[i] - borrow
        if v < 0 {
            v = v + 65536
            borrow = 1
        } else {
            borrow = 0
        }
        push(out, v)
        i = i + 1
    }
    return out
}

fn fe_raw_add(a: List<Int>, b: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var carry = 0
    var i = 0
    while i < 16 {
        let v = a[i] + b[i] + carry
        push(out, v % 65536)
        carry = v / 65536
        i = i + 1
    }
    return out
}

fn fe_normalize(v: List<Int>) -> List<Int> {
    var w: List<Int> = []
    var i = 0
    while i < 16 {
        push(w, v[i])
        i = i + 1
    }
    var guard = 0
    while guard < 4 {
        var carry = 0
        i = 0
        while i < 16 {
            let total = w[i] + carry
            list_set(w, i, total % 65536)
            carry = total / 65536
            i = i + 1
        }
        if carry == 0 {
            guard = 4
        } else {
            list_set(w, 0, w[0] + carry * 38)
            guard = guard + 1
        }
    }
    var c = fe_cmp(w, fe_p())
    while c >= 0 {
        w = fe_raw_sub(w, fe_p())
        c = fe_cmp(w, fe_p())
    }
    return w
}

fn fe_add(a: List<Int>, b: List<Int>) -> List<Int> {
    return fe_normalize(fe_raw_add(a, b))
}

fn fe_sub(a: List<Int>, b: List<Int>) -> List<Int> {
    if fe_cmp(a, b) >= 0 {
        return fe_raw_sub(a, b)
    }
    return fe_raw_sub(fe_raw_add(a, fe_p()), b)
}

fn fe_mul(a: List<Int>, b: List<Int>) -> List<Int> {
    var t: List<Int> = []
    var k = 0
    while k < 32 {
        push(t, 0)
        k = k + 1
    }
    var i = 0
    while i < 16 {
        var j = 0
        while j < 16 {
            list_set(t, i + j, t[i + j] + a[i] * b[j])
            j = j + 1
        }
        i = i + 1
    }
    var carry = 0
    i = 0
    while i < 32 {
        let total = t[i] + carry
        list_set(t, i, total % 65536)
        carry = total / 65536
        i = i + 1
    }
    i = 16
    while i < 32 {
        list_set(t, i - 16, t[i - 16] + t[i] * 38)
        i = i + 1
    }
    var low: List<Int> = []
    i = 0
    while i < 16 {
        push(low, t[i])
        i = i + 1
    }
    return fe_normalize(low)
}

fn fe_sq(a: List<Int>) -> List<Int> {
    return fe_mul(a, a)
}

fn fe_mul_small(a: List<Int>, c: Int) -> List<Int> {
    var w: List<Int> = []
    var i = 0
    while i < 16 {
        push(w, a[i] * c)
        i = i + 1
    }
    return fe_normalize(w)
}

fn fe_inv(z: List<Int>) -> List<Int> {
    // z^(p-2), p-2 = 2^255 - 21 = 0x7fff...ffeb (little-endian bytes).
    var exp: List<Int> = []
    push(exp, 235)
    var i = 0
    while i < 30 {
        push(exp, 255)
        i = i + 1
    }
    push(exp, 127)
    var result = fe_one()
    var bit = 254
    while bit >= 0 {
        result = fe_sq(result)
        let b = exp[bit / 8] / pow2(bit % 8) % 2
        if b == 1 {
            result = fe_mul(result, z)
        }
        bit = bit - 1
    }
    return result
}

fn fe_cswap(a: List<Int>, b: List<Int>, swap: Int) {
    if swap == 1 {
        var i = 0
        while i < 16 {
            let tmp = a[i]
            list_set(a, i, b[i])
            list_set(b, i, tmp)
            i = i + 1
        }
    }
}

fn x25519_clamp(key: List<Int>) -> List<Int> {
    var k: List<Int> = []
    var i = 0
    while i < 32 {
        push(k, key[i] % 256)
        i = i + 1
    }
    list_set(k, 0, k[0] - k[0] % 8)
    list_set(k, 31, k[31] % 64 + 64)
    return k
}

fn x25519_decode_u(bytes: List<Int>) -> List<Int> {
    var b: List<Int> = []
    var i = 0
    while i < 32 {
        push(b, bytes[i] % 256)
        i = i + 1
    }
    list_set(b, 31, b[31] % 128)
    return fe_from_bytes(b)
}

fn x25519_raw(private_key: List<Int>, peer_public: List<Int>) -> List<Int> {
    let k = x25519_clamp(private_key)
    let x1 = x25519_decode_u(peer_public)
    var x2 = fe_one()
    var z2 = fe_zero()
    var x3 = list_copy(x1)
    var z3 = fe_one()
    var swap = 0
    var t = 254
    while t >= 0 {
        let kt = k[t / 8] / pow2(t % 8) % 2
        swap = xor32(swap, kt)
        fe_cswap(x2, x3, swap)
        fe_cswap(z2, z3, swap)
        swap = kt
        let a = fe_add(x2, z2)
        let aa = fe_sq(a)
        let b = fe_sub(x2, z2)
        let bb = fe_sq(b)
        let e = fe_sub(aa, bb)
        let c = fe_add(x3, z3)
        let d = fe_sub(x3, z3)
        let da = fe_mul(d, a)
        let cb = fe_mul(c, b)
        x3 = fe_sq(fe_add(da, cb))
        z3 = fe_mul(x1, fe_sq(fe_sub(da, cb)))
        x2 = fe_mul(aa, bb)
        z2 = fe_mul(e, fe_add(aa, fe_mul_small(e, 121665)))
        t = t - 1
    }
    fe_cswap(x2, x3, swap)
    fe_cswap(z2, z3, swap)
    let result = fe_mul(x2, fe_inv(z2))
    return fe_to_bytes(result)
}

fn all_zero(bytes: List<Int>) -> Bool {
    var i = 0
    while i < len(bytes) {
        if bytes[i] % 256 != 0 {
            return false
        }
        i = i + 1
    }
    return true
}

/// X25519 public key from a 32-byte private scalar (base point u=9).
fn x25519_public(private_key: List<Int>) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("x25519: private key must be 32 bytes")
    }
    var base: List<Int> = []
    var i = 0
    while i < 32 {
        if i == 0 {
            push(base, 9)
        } else {
            push(base, 0)
        }
        i = i + 1
    }
    return Result::Ok(x25519_raw(private_key, base))
}

/// X25519 shared secret; a low-order peer point (all-zero output) is rejected.
fn x25519_shared(private_key: List<Int>, peer_public: List<Int>) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("x25519: private key must be 32 bytes")
    }
    if len(peer_public) != 32 {
        return Result::Err("x25519: peer public key must be 32 bytes")
    }
    let shared = x25519_raw(private_key, peer_public)
    if all_zero(shared) {
        return Result::Err("x25519: low-order point rejected (shared secret is all zeros)")
    }
    return Result::Ok(shared)
}

// ---- AES-GCM (NIST SP 800-38D), 12-byte nonce, 16-byte tag ----
fn bytes_zero(n: Int) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < n {
        push(out, 0)
        i = i + 1
    }
    return out
}

fn aes_sbox_table() -> List<Int> {
    return [
        99,
        124,
        119,
        123,
        242,
        107,
        111,
        197,
        48,
        1,
        103,
        43,
        254,
        215,
        171,
        118,
        202,
        130,
        201,
        125,
        250,
        89,
        71,
        240,
        173,
        212,
        162,
        175,
        156,
        164,
        114,
        192,
        183,
        253,
        147,
        38,
        54,
        63,
        247,
        204,
        52,
        165,
        229,
        241,
        113,
        216,
        49,
        21,
        4,
        199,
        35,
        195,
        24,
        150,
        5,
        154,
        7,
        18,
        128,
        226,
        235,
        39,
        178,
        117,
        9,
        131,
        44,
        26,
        27,
        110,
        90,
        160,
        82,
        59,
        214,
        179,
        41,
        227,
        47,
        132,
        83,
        209,
        0,
        237,
        32,
        252,
        177,
        91,
        106,
        203,
        190,
        57,
        74,
        76,
        88,
        207,
        208,
        239,
        170,
        251,
        67,
        77,
        51,
        133,
        69,
        249,
        2,
        127,
        80,
        60,
        159,
        168,
        81,
        163,
        64,
        143,
        146,
        157,
        56,
        245,
        188,
        182,
        218,
        33,
        16,
        255,
        243,
        210,
        205,
        12,
        19,
        236,
        95,
        151,
        68,
        23,
        196,
        167,
        126,
        61,
        100,
        93,
        25,
        115,
        96,
        129,
        79,
        220,
        34,
        42,
        144,
        136,
        70,
        238,
        184,
        20,
        222,
        94,
        11,
        219,
        224,
        50,
        58,
        10,
        73,
        6,
        36,
        92,
        194,
        211,
        172,
        98,
        145,
        149,
        228,
        121,
        231,
        200,
        55,
        109,
        141,
        213,
        78,
        169,
        108,
        86,
        244,
        234,
        101,
        122,
        174,
        8,
        186,
        120,
        37,
        46,
        28,
        166,
        180,
        198,
        232,
        221,
        116,
        31,
        75,
        189,
        139,
        138,
        112,
        62,
        181,
        102,
        72,
        3,
        246,
        14,
        97,
        53,
        87,
        185,
        134,
        193,
        29,
        158,
        225,
        248,
        152,
        17,
        105,
        217,
        142,
        148,
        155,
        30,
        135,
        233,
        206,
        85,
        40,
        223,
        140,
        161,
        137,
        13,
        191,
        230,
        66,
        104,
        65,
        153,
        45,
        15,
        176,
        84,
        187,
        22,
    ]
}

fn sbox_at(sb: List<Int>, x: Int) -> Int {
    return sb[x % 256]
}

fn xtime(x: Int) -> Int {
    var v = x % 256 * 2
    if v >= 256 {
        v = byte_xor(v - 256, 27)
    }
    return v
}

fn mul3(x: Int) -> Int {
    return byte_xor(xtime(x), x % 256)
}

fn aes_expand_key(key: List<Int>, sb: List<Int>) -> List<Int> {
    var nk = 4
    var nr = 10
    if len(key) == 32 {
        nk = 8
        nr = 14
    }
    let rcon = [1, 2, 4, 8, 16, 32, 64, 128, 27, 54]
    var w: List<Int> = []
    var i = 0
    while i < len(key) {
        push(w, key[i] % 256)
        i = i + 1
    }
    var iw = nk
    while iw < 4 * (nr + 1) {
        var temp: List<Int> = []
        var j = 0
        while j < 4 {
            push(temp, w[(iw - 1) * 4 + j])
            j = j + 1
        }
        if iw % nk == 0 {
            let t0 = temp[0]
            list_set(temp, 0, sbox_at(sb, temp[1]))
            list_set(temp, 1, sbox_at(sb, temp[2]))
            list_set(temp, 2, sbox_at(sb, temp[3]))
            list_set(temp, 3, sbox_at(sb, t0))
            let rc = rcon[iw / nk - 1]
            list_set(temp, 0, byte_xor(temp[0], rc))
        } else if nk > 6 && iw % nk == 4 {
            j = 0
            while j < 4 {
                list_set(temp, j, sbox_at(sb, temp[j]))
                j = j + 1
            }
        }
        j = 0
        while j < 4 {
            push(w, byte_xor(w[(iw - nk) * 4 + j], temp[j]))
            j = j + 1
        }
        iw = iw + 1
    }
    return w
}

fn aes_shift_rows(state: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var c = 0
    while c < 4 {
        var r = 0
        while r < 4 {
            let src_c = (c + r) % 4
            push(out, state[src_c * 4 + r])
            r = r + 1
        }
        c = c + 1
    }
    return out
}

fn aes_mix_columns(state: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var c = 0
    while c < 4 {
        let a0 = state[c * 4]
        let a1 = state[c * 4 + 1]
        let a2 = state[c * 4 + 2]
        let a3 = state[c * 4 + 3]
        push(out, byte_xor(byte_xor(xtime(a0), mul3(a1)), byte_xor(a2, a3)))
        push(out, byte_xor(byte_xor(a0, xtime(a1)), byte_xor(mul3(a2), a3)))
        push(out, byte_xor(byte_xor(a0, a1), byte_xor(xtime(a2), mul3(a3))))
        push(out, byte_xor(byte_xor(mul3(a0), a1), byte_xor(a2, xtime(a3))))
        c = c + 1
    }
    return out
}

fn aes_encrypt_rk(sb: List<Int>, rk: List<Int>, nr: Int, block: List<Int>) -> List<Int> {
    var state: List<Int> = []
    var i = 0
    while i < 16 {
        push(state, byte_xor(block[i] % 256, rk[i]))
        i = i + 1
    }
    var rd = 1
    while rd < nr {
        i = 0
        while i < 16 {
            list_set(state, i, sbox_at(sb, state[i]))
            i = i + 1
        }
        state = aes_shift_rows(state)
        state = aes_mix_columns(state)
        i = 0
        while i < 16 {
            list_set(state, i, byte_xor(state[i], rk[rd * 16 + i]))
            i = i + 1
        }
        rd = rd + 1
    }
    i = 0
    while i < 16 {
        list_set(state, i, sbox_at(sb, state[i]))
        i = i + 1
    }
    state = aes_shift_rows(state)
    i = 0
    while i < 16 {
        list_set(state, i, byte_xor(state[i], rk[nr * 16 + i]))
        i = i + 1
    }
    return state
}

fn block_xor_into(target: List<Int>, block: List<Int>) {
    var i = 0
    while i < 16 {
        list_set(target, i, byte_xor(target[i], block[i]))
        i = i + 1
    }
}

fn ghash_mul(x: List<Int>, y: List<Int>) -> List<Int> {
    var z = bytes_zero(16)
    var v = list_copy(y)
    var i = 0
    while i < 128 {
        let by = x[i / 8]
        let bit = by / pow2(7 - i % 8) % 2
        if bit == 1 {
            var j = 0
            while j < 16 {
                list_set(z, j, byte_xor(z[j], v[j]))
                j = j + 1
            }
        }
        let lsb = v[15] % 2
        var j = 15
        while j >= 0 {
            var nv = v[j] / 2
            if j > 0 {
                nv = nv + v[j - 1] % 2 * 128
            }
            list_set(v, j, nv)
            j = j - 1
        }
        if lsb == 1 {
            list_set(v, 0, byte_xor(v[0], 225))
        }
        i = i + 1
    }
    return z
}

fn ghash_compute(h: List<Int>, aad: List<Int>, ct: List<Int>) -> List<Int> {
    var y = bytes_zero(16)
    var off = 0
    while off < len(aad) {
        var block = bytes_zero(16)
        var j = 0
        while j < 16 && off + j < len(aad) {
            list_set(block, j, aad[off + j] % 256)
            j = j + 1
        }
        block_xor_into(y, block)
        y = ghash_mul(y, h)
        off = off + 16
    }
    off = 0
    while off < len(ct) {
        var block = bytes_zero(16)
        var j = 0
        while j < 16 && off + j < len(ct) {
            list_set(block, j, ct[off + j] % 256)
            j = j + 1
        }
        block_xor_into(y, block)
        y = ghash_mul(y, h)
        off = off + 16
    }
    var lb = bytes_zero(16)
    let abits = len(aad) * 8
    let cbits = len(ct) * 8
    var k = 0
    while k < 8 {
        let shift = pow2((7 - k) * 8)
        list_set(lb, k, abits / shift % 256)
        list_set(lb, 8 + k, cbits / shift % 256)
        k = k + 1
    }
    block_xor_into(y, lb)
    y = ghash_mul(y, h)
    return y
}

fn gcm_j0(nonce: List<Int>) -> List<Int> {
    var j0 = list_copy(nonce)
    push(j0, 0)
    push(j0, 0)
    push(j0, 0)
    push(j0, 1)
    return j0
}

fn gcm_tag_rk(
    sb: List<Int>,
    rk: List<Int>,
    nr: Int,
    nonce: List<Int>,
    ct: List<Int>,
    aad: List<Int>,
) -> List<Int> {
    let h = aes_encrypt_rk(sb, rk, nr, bytes_zero(16))
    let s0 = aes_encrypt_rk(sb, rk, nr, gcm_j0(nonce))
    let g = ghash_compute(h, aad, ct)
    var tag = bytes_zero(16)
    var i = 0
    while i < 16 {
        list_set(tag, i, byte_xor(g[i], s0[i]))
        i = i + 1
    }
    return tag
}

fn inc32(block: List<Int>) -> List<Int> {
    var out = list_copy(block)
    var carry = 1
    var j = 15
    while j >= 12 {
        let v = out[j] + carry
        list_set(out, j, v % 256)
        carry = v / 256
        j = j - 1
    }
    return out
}

fn gcm_ctr_xor(
    sb: List<Int>,
    rk: List<Int>,
    nr: Int,
    nonce: List<Int>,
    input: List<Int>,
) -> List<Int> {
    var counter = gcm_j0(nonce)
    var out: List<Int> = []
    var off = 0
    while off < len(input) {
        counter = inc32(counter)
        let ks = aes_encrypt_rk(sb, rk, nr, counter)
        var j = 0
        while j < 16 && off + j < len(input) {
            push(out, byte_xor(input[off + j], ks[j]))
            j = j + 1
        }
        off = off + 16
    }
    return out
}

/// AES-GCM encrypt with a 16-byte (AES-128) or 32-byte (AES-256) key, 12-byte
/// nonce and additional authenticated data. Returns ciphertext || 16-byte tag.
fn aes_gcm_encrypt(
    key: List<Int>,
    nonce: List<Int>,
    plaintext: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 16 && len(key) != 32 {
        return Result::Err("aes-gcm: key must be 16 or 32 bytes")
    }
    if len(nonce) != 12 {
        return Result::Err("aes-gcm: nonce must be 12 bytes")
    }
    let sb = aes_sbox_table()
    let rk = aes_expand_key(key, sb)
    var nr = 10
    if len(key) == 32 {
        nr = 14
    }
    let ct = gcm_ctr_xor(sb, rk, nr, nonce, plaintext)
    let tag = gcm_tag_rk(sb, rk, nr, nonce, ct, aad)
    var out = list_copy(ct)
    var i = 0
    while i < 16 {
        push(out, tag[i])
        i = i + 1
    }
    return Result::Ok(out)
}

/// AES-GCM decrypt; input is ciphertext || 16-byte tag. A bad tag returns
/// \`Err("aes-gcm: authentication failed")\` and no plaintext.
fn aes_gcm_decrypt(
    key: List<Int>,
    nonce: List<Int>,
    data: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 16 && len(key) != 32 {
        return Result::Err("aes-gcm: key must be 16 or 32 bytes")
    }
    if len(nonce) != 12 {
        return Result::Err("aes-gcm: nonce must be 12 bytes")
    }
    if len(data) < 16 {
        return Result::Err("aes-gcm: ciphertext must include a 16-byte tag")
    }
    let n = len(data) - 16
    var ct: List<Int> = []
    var tag: List<Int> = []
    var i = 0
    while i < n {
        push(ct, data[i] % 256)
        i = i + 1
    }
    i = 0
    while i < 16 {
        push(tag, data[n + i] % 256)
        i = i + 1
    }
    let sb = aes_sbox_table()
    let rk = aes_expand_key(key, sb)
    var nr = 10
    if len(key) == 32 {
        nr = 14
    }
    let expected = gcm_tag_rk(sb, rk, nr, nonce, ct, aad)
    if !constant_time_eq(tag, expected) {
        return Result::Err("aes-gcm: authentication failed")
    }
    return Result::Ok(gcm_ctr_xor(sb, rk, nr, nonce, ct))
}

fn aes128_gcm_encrypt(
    key: List<Int>,
    nonce: List<Int>,
    plaintext: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 16 {
        return Result::Err("aes-gcm: AES-128 key must be 16 bytes")
    }
    return aes_gcm_encrypt(key, nonce, plaintext, aad)
}

fn aes128_gcm_decrypt(
    key: List<Int>,
    nonce: List<Int>,
    data: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 16 {
        return Result::Err("aes-gcm: AES-128 key must be 16 bytes")
    }
    return aes_gcm_decrypt(key, nonce, data, aad)
}

fn aes256_gcm_encrypt(
    key: List<Int>,
    nonce: List<Int>,
    plaintext: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 32 {
        return Result::Err("aes-gcm: AES-256 key must be 32 bytes")
    }
    return aes_gcm_encrypt(key, nonce, plaintext, aad)
}

fn aes256_gcm_decrypt(
    key: List<Int>,
    nonce: List<Int>,
    data: List<Int>,
    aad: List<Int>,
) -> Result<List<Int>, String> {
    if len(key) != 32 {
        return Result::Err("aes-gcm: AES-256 key must be 32 bytes")
    }
    return aes_gcm_decrypt(key, nonce, data, aad)
}

// ---- SHA-512 (FIPS 180-4) ----
// 64-bit words are kept as two 32-bit halves because a Velith Int holds at most
// 2^63 - 1. The arithmetic is pure Velith and works on C and Wasm.
struct U64 {
    hi: Int,
    lo: Int,
}

fn pow2_u64(n: Int) -> Int {
    var v = 1
    var i = 0
    while i < n {
        v = v * 2
        i = i + 1
    }
    return v
}

fn u64_add(a: U64, b: U64) -> U64 {
    let lo_sum = a.lo + b.lo
    let carry = lo_sum / 4294967296
    return U64 { hi: (a.hi + b.hi + carry) % 4294967296, lo: lo_sum % 4294967296 }
}

fn u64_xor(a: U64, b: U64) -> U64 {
    return U64 { hi: xor32(a.hi, b.hi), lo: xor32(a.lo, b.lo) }
}

fn u64_rotr(x: U64, n: Int) -> U64 {
    let k = n % 64
    if k == 0 {
        return x
    }
    if k == 32 {
        return U64 { hi: x.lo, lo: x.hi }
    }
    if k < 32 {
        let s = pow2_u64(k)
        let s2 = pow2_u64(32 - k)
        let hi = (x.hi / s + x.lo % s * s2) % 4294967296
        let lo = (x.lo / s + x.hi % s * s2) % 4294967296
        return U64 { hi: hi, lo: lo }
    }
    let m = k - 32
    let s = pow2_u64(m)
    let s2 = pow2_u64(32 - m)
    let hi = (x.lo / s + x.hi % s * s2) % 4294967296
    let lo = (x.hi / s + x.lo % s * s2) % 4294967296
    return U64 { hi: hi, lo: lo }
}

fn u64_shr(x: U64, n: Int) -> U64 {
    if n == 0 {
        return x
    }
    if n < 32 {
        let s = pow2_u64(n)
        let s2 = pow2_u64(32 - n)
        let hi = x.hi / s
        let lo = (x.lo / s + x.hi % s * s2) % 4294967296
        return U64 { hi: hi, lo: lo }
    }
    if n == 32 {
        return U64 { hi: 0, lo: x.hi }
    }
    if n < 64 {
        return U64 { hi: 0, lo: x.hi / pow2_u64(n - 32) }
    }
    return U64 { hi: 0, lo: 0 }
}

fn u64_sig0(x: U64) -> U64 {
    return u64_xor(u64_xor(u64_rotr(x, 28), u64_rotr(x, 34)), u64_rotr(x, 39))
}

fn u64_sig1(x: U64) -> U64 {
    return u64_xor(u64_xor(u64_rotr(x, 14), u64_rotr(x, 18)), u64_rotr(x, 41))
}

fn u64_small_sig0(x: U64) -> U64 {
    return u64_xor(u64_xor(u64_rotr(x, 1), u64_rotr(x, 8)), u64_shr(x, 7))
}

fn u64_small_sig1(x: U64) -> U64 {
    return u64_xor(u64_xor(u64_rotr(x, 19), u64_rotr(x, 61)), u64_shr(x, 6))
}

fn u64_ch(x: U64, y: U64, z: U64) -> U64 {
    return U64 { hi: ch32(x.hi, y.hi, z.hi), lo: ch32(x.lo, y.lo, z.lo) }
}

fn u64_maj(x: U64, y: U64, z: U64) -> U64 {
    return U64 { hi: maj32(x.hi, y.hi, z.hi), lo: maj32(x.lo, y.lo, z.lo) }
}

fn sha512_k() -> List<Int> {
    return [
        1116352408,
        3609767458,
        1899447441,
        602891725,
        3049323471,
        3964484399,
        3921009573,
        2173295548,
        961987163,
        4081628472,
        1508970993,
        3053834265,
        2453635748,
        2937671579,
        2870763221,
        3664609560,
        3624381080,
        2734883394,
        310598401,
        1164996542,
        607225278,
        1323610764,
        1426881987,
        3590304994,
        1925078388,
        4068182383,
        2162078206,
        991336113,
        2614888103,
        633803317,
        3248222580,
        3479774868,
        3835390401,
        2666613458,
        4022224774,
        944711139,
        264347078,
        2341262773,
        604807628,
        2007800933,
        770255983,
        1495990901,
        1249150122,
        1856431235,
        1555081692,
        3175218132,
        1996064986,
        2198950837,
        2554220882,
        3999719339,
        2821834349,
        766784016,
        2952996808,
        2566594879,
        3210313671,
        3203337956,
        3336571891,
        1034457026,
        3584528711,
        2466948901,
        113926993,
        3758326383,
        338241895,
        168717936,
        666307205,
        1188179964,
        773529912,
        1546045734,
        1294757372,
        1522805485,
        1396182291,
        2643833823,
        1695183700,
        2343527390,
        1986661051,
        1014477480,
        2177026350,
        1206759142,
        2456956037,
        344077627,
        2730485921,
        1290863460,
        2820302411,
        3158454273,
        3259730800,
        3505952657,
        3345764771,
        106217008,
        3516065817,
        3606008344,
        3600352804,
        1432725776,
        4094571909,
        1467031594,
        275423344,
        851169720,
        430227734,
        3100823752,
        506948616,
        1363258195,
        659060556,
        3750685593,
        883997877,
        3785050280,
        958139571,
        3318307427,
        1322822218,
        3812723403,
        1537002063,
        2003034995,
        1747873779,
        3602036899,
        1955562222,
        1575990012,
        2024104815,
        1125592928,
        2227730452,
        2716904306,
        2361852424,
        442776044,
        2428436474,
        593698344,
        2756734187,
        3733110249,
        3204031479,
        2999351573,
        3329325298,
        3815920427,
        3391569614,
        3928383900,
        3515267271,
        566280711,
        3940187606,
        3454069534,
        4118630271,
        4000239992,
        116418474,
        1914138554,
        174292421,
        2731055270,
        289380356,
        3203993006,
        460393269,
        320620315,
        685471733,
        587496836,
        852142971,
        1086792851,
        1017036298,
        365543100,
        1126000580,
        2618297676,
        1288033470,
        3409855158,
        1501505948,
        4234509866,
        1607167915,
        987167468,
        1816402316,
        1246189591,
    ]
}

fn sha512_pad(data: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < len(data) {
        push(out, data[i] % 256)
        i = i + 1
    }
    push(out, 128)
    while len(out) % 128 != 112 {
        push(out, 0)
    }
    var z = 0
    while z < 8 {
        push(out, 0)
        z = z + 1
    }
    let bit_len = len(data) * 8
    push_word_be(out, bit_len / 4294967296)
    push_word_be(out, bit_len % 4294967296)
    return out
}

/// SHA-512 of a byte list. Returns 64 raw bytes as a List<Int> (0..255).
fn sha512(data: List<Int>) -> List<Int> {
    let k = sha512_k()
    var h0h = 1779033703
    var h0l = 4089235720
    var h1h = 3144134277
    var h1l = 2227873595
    var h2h = 1013904242
    var h2l = 4271175723
    var h3h = 2773480762
    var h3l = 1595750129
    var h4h = 1359893119
    var h4l = 2917565137
    var h5h = 2600822924
    var h5l = 725511199
    var h6h = 528734635
    var h6l = 4215389547
    var h7h = 1541459225
    var h7l = 327033209
    let padded = sha512_pad(data)
    var offset = 0
    while offset < len(padded) {
        var w: List<U64> = []
        var i = 0
        while i < 16 {
            let j = offset + i * 8
            let whi = padded[j] * 16777216 + padded[j + 1] * 65536 + padded[j + 2] * 256 +
                padded[j + 3]
            let wlo = padded[j + 4] * 16777216 + padded[j + 5] * 65536 + padded[j + 6] * 256 +
                padded[j + 7]
            push(w, U64 { hi: whi, lo: wlo })
            i = i + 1
        }
        while i < 80 {
            let w15 = w[i - 15]
            let w2 = w[i - 2]
            var next = u64_add(w[i - 16], u64_small_sig0(w15))
            next = u64_add(next, w[i - 7])
            next = u64_add(next, u64_small_sig1(w2))
            push(w, next)
            i = i + 1
        }
        var a = U64 { hi: h0h, lo: h0l }
        var b = U64 { hi: h1h, lo: h1l }
        var c = U64 { hi: h2h, lo: h2l }
        var d = U64 { hi: h3h, lo: h3l }
        var e = U64 { hi: h4h, lo: h4l }
        var f = U64 { hi: h5h, lo: h5l }
        var g = U64 { hi: h6h, lo: h6l }
        var h = U64 { hi: h7h, lo: h7l }
        var r = 0
        while r < 80 {
            let kr = U64 { hi: k[r * 2], lo: k[r * 2 + 1] }
            var t1 = u64_add(h, u64_sig1(e))
            t1 = u64_add(t1, u64_ch(e, f, g))
            t1 = u64_add(t1, kr)
            t1 = u64_add(t1, w[r])
            let t2 = u64_add(u64_sig0(a), u64_maj(a, b, c))
            h = g
            g = f
            f = e
            e = u64_add(d, t1)
            d = c
            c = b
            b = a
            a = u64_add(t1, t2)
            r = r + 1
        }
        let s0 = U64 { hi: h0h, lo: h0l }
        let s1 = U64 { hi: h1h, lo: h1l }
        let s2 = U64 { hi: h2h, lo: h2l }
        let s3 = U64 { hi: h3h, lo: h3l }
        let s4 = U64 { hi: h4h, lo: h4l }
        let s5 = U64 { hi: h5h, lo: h5l }
        let s6 = U64 { hi: h6h, lo: h6l }
        let s7 = U64 { hi: h7h, lo: h7l }
        let n0 = u64_add(s0, a)
        let n1 = u64_add(s1, b)
        let n2 = u64_add(s2, c)
        let n3 = u64_add(s3, d)
        let n4 = u64_add(s4, e)
        let n5 = u64_add(s5, f)
        let n6 = u64_add(s6, g)
        let n7 = u64_add(s7, h)
        h0h = n0.hi
        h0l = n0.lo
        h1h = n1.hi
        h1l = n1.lo
        h2h = n2.hi
        h2l = n2.lo
        h3h = n3.hi
        h3l = n3.lo
        h4h = n4.hi
        h4l = n4.lo
        h5h = n5.hi
        h5l = n5.lo
        h6h = n6.hi
        h6l = n6.lo
        h7h = n7.hi
        h7l = n7.lo
        offset = offset + 128
    }
    var out: List<Int> = []
    var words: List<U64> = []
    push(words, U64 { hi: h0h, lo: h0l })
    push(words, U64 { hi: h1h, lo: h1l })
    push(words, U64 { hi: h2h, lo: h2l })
    push(words, U64 { hi: h3h, lo: h3l })
    push(words, U64 { hi: h4h, lo: h4l })
    push(words, U64 { hi: h5h, lo: h5l })
    push(words, U64 { hi: h6h, lo: h6l })
    push(words, U64 { hi: h7h, lo: h7l })
    var wi = 0
    while wi < 8 {
        push_word_be(out, words[wi].hi)
        push_word_be(out, words[wi].lo)
        wi = wi + 1
    }
    return out
}

/// SHA-384 of a byte list. Returns 48 raw bytes as a List<Int> (0..255).
/// Same SHA-512 compression with the SHA-384 IV and a 48-byte truncation.
fn sha384(data: List<Int>) -> List<Int> {
    let k = sha512_k()
    var h0h = 3418070365
    var h0l = 3238371032
    var h1h = 1654270250
    var h1l = 914150663
    var h2h = 2438529370
    var h2l = 812702999
    var h3h = 355462360
    var h3l = 4144912697
    var h4h = 1731405415
    var h4l = 4290775857
    var h5h = 2394180231
    var h5l = 1750603025
    var h6h = 3675008525
    var h6l = 1694076839
    var h7h = 1203062813
    var h7l = 3204075428
    let padded = sha512_pad(data)
    var offset = 0
    while offset < len(padded) {
        var w: List<U64> = []
        var i = 0
        while i < 16 {
            let j = offset + i * 8
            let whi = padded[j] * 16777216 + padded[j + 1] * 65536 + padded[j + 2] * 256 +
                padded[j + 3]
            let wlo = padded[j + 4] * 16777216 + padded[j + 5] * 65536 + padded[j + 6] * 256 +
                padded[j + 7]
            push(w, U64 { hi: whi, lo: wlo })
            i = i + 1
        }
        while i < 80 {
            let w15 = w[i - 15]
            let w2 = w[i - 2]
            var next = u64_add(w[i - 16], u64_small_sig0(w15))
            next = u64_add(next, w[i - 7])
            next = u64_add(next, u64_small_sig1(w2))
            push(w, next)
            i = i + 1
        }
        var a = U64 { hi: h0h, lo: h0l }
        var b = U64 { hi: h1h, lo: h1l }
        var c = U64 { hi: h2h, lo: h2l }
        var d = U64 { hi: h3h, lo: h3l }
        var e = U64 { hi: h4h, lo: h4l }
        var f = U64 { hi: h5h, lo: h5l }
        var g = U64 { hi: h6h, lo: h6l }
        var h = U64 { hi: h7h, lo: h7l }
        var r = 0
        while r < 80 {
            let kr = U64 { hi: k[r * 2], lo: k[r * 2 + 1] }
            var t1 = u64_add(h, u64_sig1(e))
            t1 = u64_add(t1, u64_ch(e, f, g))
            t1 = u64_add(t1, kr)
            t1 = u64_add(t1, w[r])
            let t2 = u64_add(u64_sig0(a), u64_maj(a, b, c))
            h = g
            g = f
            f = e
            e = u64_add(d, t1)
            d = c
            c = b
            b = a
            a = u64_add(t1, t2)
            r = r + 1
        }
        let s0 = U64 { hi: h0h, lo: h0l }
        let s1 = U64 { hi: h1h, lo: h1l }
        let s2 = U64 { hi: h2h, lo: h2l }
        let s3 = U64 { hi: h3h, lo: h3l }
        let s4 = U64 { hi: h4h, lo: h4l }
        let s5 = U64 { hi: h5h, lo: h5l }
        let s6 = U64 { hi: h6h, lo: h6l }
        let s7 = U64 { hi: h7h, lo: h7l }
        let n0 = u64_add(s0, a)
        let n1 = u64_add(s1, b)
        let n2 = u64_add(s2, c)
        let n3 = u64_add(s3, d)
        let n4 = u64_add(s4, e)
        let n5 = u64_add(s5, f)
        let n6 = u64_add(s6, g)
        let n7 = u64_add(s7, h)
        h0h = n0.hi
        h0l = n0.lo
        h1h = n1.hi
        h1l = n1.lo
        h2h = n2.hi
        h2l = n2.lo
        h3h = n3.hi
        h3l = n3.lo
        h4h = n4.hi
        h4l = n4.lo
        h5h = n5.hi
        h5l = n5.lo
        h6h = n6.hi
        h6l = n6.lo
        h7h = n7.hi
        h7l = n7.lo
        offset = offset + 128
    }
    var out: List<Int> = []
    var words: List<U64> = []
    push(words, U64 { hi: h0h, lo: h0l })
    push(words, U64 { hi: h1h, lo: h1l })
    push(words, U64 { hi: h2h, lo: h2l })
    push(words, U64 { hi: h3h, lo: h3l })
    push(words, U64 { hi: h4h, lo: h4l })
    push(words, U64 { hi: h5h, lo: h5l })
    push(words, U64 { hi: h6h, lo: h6l })
    push(words, U64 { hi: h7h, lo: h7l })
    var wi = 0
    while wi < 6 {
        push_word_be(out, words[wi].hi)
        push_word_be(out, words[wi].lo)
        wi = wi + 1
    }
    return out
}

/// Hex SHA-384 of UTF-8 text.
fn sha384_hex(text: String) -> String {
    return hex_encode(sha384(bytes_from_string(text)))
}

/// Hex SHA-384 of a byte list.
fn sha384_bytes_hex(data: List<Int>) -> String {
    return hex_encode(sha384(data))
}

/// Hex SHA-512 of UTF-8 text.
fn sha512_hex(text: String) -> String {
    return hex_encode(sha512(bytes_from_string(text)))
}

/// Hex SHA-512 of a byte list.
fn sha512_bytes_hex(data: List<Int>) -> String {
    return hex_encode(sha512(data))
}

/// HMAC-SHA512 (RFC 2104) with a 128-byte block. Returns 64 raw bytes.
fn hmac_sha512(key: List<Int>, message: List<Int>) -> List<Int> {
    var k = key
    if len(k) > 128 {
        k = sha512(k)
    }
    var block: List<Int> = []
    var i = 0
    while i < 128 {
        if i < len(k) {
            push(block, k[i] % 256)
        } else {
            push(block, 0)
        }
        i = i + 1
    }
    var inner: List<Int> = []
    i = 0
    while i < 128 {
        push(inner, xor32(block[i], 54))
        i = i + 1
    }
    i = 0
    while i < len(message) {
        push(inner, message[i] % 256)
        i = i + 1
    }
    let inner_hash = sha512(inner)
    var outer: List<Int> = []
    i = 0
    while i < 128 {
        push(outer, xor32(block[i], 92))
        i = i + 1
    }
    i = 0
    while i < len(inner_hash) {
        push(outer, inner_hash[i])
        i = i + 1
    }
    return sha512(outer)
}

/// Hex HMAC-SHA512.
fn hmac_sha512_hex(key: List<Int>, message: List<Int>) -> String {
    return hex_encode(hmac_sha512(key, message))
}
`,format:`// Velith standard library: decimal-safe number formatting (v0.32).
// Pure Velith on C and Wasm. It rounds the 15-digit decimal text from
// from_float, so 0.1 + 0.2 prints 0.30 and 2.675 rounds to 2.68.
import std::text

fn zero_text(count: Int) -> String {
    var out = ""
    var i = 0
    while i < count {
        out = out + "0"
        i = i + 1
    }
    return out
}

fn all_zero(text: String) -> Bool {
    var i = 0
    while i < len(text) {
        let b = byte_at(text, i)
        if b >= 49 && b <= 57 {
            return false
        }
        i = i + 1
    }
    return true
}

fn add_one(digits: String) -> String {
    var out = ""
    var carry = 1
    var i = len(digits) - 1
    while i >= 0 {
        var b = byte_at(digits, i) - 48 + carry
        if b >= 10 {
            b = b - 10
            carry = 1
        } else {
            carry = 0
        }
        out = char_at("0123456789", b) + out
        i = i - 1
    }
    if carry > 0 {
        out = "1" + out
    }
    return out
}

/// Fixed decimals without thousands separators: format_fixed(2.675, 2) -> "2.68".
fn format_fixed(value: Float, decimals: Int) -> String {
    var places = decimals
    if places < 0 {
        places = 0
    }
    if places > 12 {
        places = 12
    }
    if value != value {
        return "nan"
    }
    let neg = value < 0.0
    let text = from_float(abs(value))
    if contains(text, "e") || contains(text, "E") {
        // Values outside plain decimal notation keep their compiler text.
        if neg {
            return "-" + text
        }
        return text
    }
    let dot = index_of(text, ".")
    var whole = text
    var frac = ""
    if dot >= 0 {
        whole = slice(text, 0, dot)
        frac = slice(text, dot + 1, len(text))
    }
    if len(whole) == 0 {
        whole = "0"
    }
    while len(frac) < places + 1 {
        frac = frac + "0"
    }
    let combined = whole + frac
    let keep = len(whole) + places
    var rounded = ""
    if len(combined) <= keep {
        rounded = combined
    } else {
        let prefix = slice(combined, 0, keep)
        if byte_at(combined, keep) >= 53 {
            rounded = add_one(prefix)
        } else {
            rounded = prefix
        }
    }
    while len(rounded) < keep {
        rounded = "0" + rounded
    }
    var intPart = "0"
    var fracPart = ""
    if places == 0 {
        intPart = rounded
    } else {
        let cut = len(rounded) - places
        intPart = slice(rounded, 0, cut)
        fracPart = slice(rounded, cut, len(rounded))
        if len(intPart) == 0 {
            intPart = "0"
        }
    }
    var body = intPart
    if places > 0 {
        body = body + "." + fracPart
    }
    if neg && !all_zero(rounded) {
        body = "-" + body
    }
    return body
}

/// Put a separator between groups of three digits in the whole part.
fn group_digits(text: String, sep: String) -> String {
    var sign = ""
    var body = text
    if len(body) > 0 && char_at(body, 0) == "-" {
        sign = "-"
        body = slice(body, 1, len(body))
    }
    let dot = index_of(body, ".")
    var whole = body
    var frac = ""
    if dot >= 0 {
        whole = slice(body, 0, dot)
        frac = slice(body, dot, len(body))
    }
    let n = len(whole)
    let out = text::Builder { parts: [] }
    var i = 0
    while i < n {
        if i > 0 && (n - i) % 3 == 0 {
            out.push(sep)
        }
        out.push(char_at(whole, i))
        i = i + 1
    }
    return sign + out.to_string() + frac
}

/// Fixed decimals with a chosen separator: format_grouped(1234.5, 2, "_") -> "1_234.50".
fn format_grouped(value: Float, decimals: Int, sep: String) -> String {
    return group_digits(format_fixed(value, decimals), sep)
}

/// Fixed decimals with comma thousands separators: 1234.5 -> "1,234.50".
fn format_thousands(value: Float, decimals: Int) -> String {
    return format_grouped(value, decimals, ",")
}

/// A ratio as a percent: format_percent(0.075, 2) -> "7.50%".
fn format_percent(fraction: Float, decimals: Int) -> String {
    return format_fixed(fraction * 100.0, decimals) + "%"
}

/// Round half away from zero using decimal text, not binary float scaling.
fn round_half_up(value: Float, decimals: Int) -> Float {
    let text = format_fixed(value, decimals)
    return parse_float_or(text, value)
}
`,http:`// std/http: a small HTTP/1.1 server and client in pure Velith (v0.33, poll
// loop v0.34). Native builds only: it uses std/net for TCP sockets.
//
// Limits, on purpose: one single-threaded poll loop (no async syntax or
// threads), bounded connections (64; extra clients get JSON 503), a slowloris
// client can hold a slot until the idle timeout (5 s), no TLS in the plain
// server (see the HTTPS server below), keep-alive by default with sequential
// requests (no pipelining), no chunked request bodies, and no WebSockets.
// Response bodies are plain strings and are sent with Content-Length; a
// handler that sets \`transfer-encoding: chunked\` gets chunked framing. JSON
// helpers are built on std/json. \`server_once\` and \`https_server_once\` keep
// the old one-request-per-connection path.
import std::json as json
import std::net as net
import std::time as time
import std::crypto as c
import std::io as io
import std::tls as tls
import std::tls_client as tc
import std::tls_server as ts
import std::ws as ws

struct Request {
    method: String,
    path: String,
    query: String,
    version: String,
    headers: Map<String, String>,
    body: String,
}

struct Response {
    status: Int,
    headers: Map<String, String>,
    body: String,
}

struct Route {
    method: String,
    path: String,
    handler: fn(Request) -> Response,
}

struct Server {
    host: String,
    port: Int,
    routes: List<Route>,
    ws_routes: List<WsRoute>,
    keep_alive: Bool,
}

struct HttpsServer {
    host: String,
    port: Int,
    cert_path: String,
    key_path: String,
    routes: List<Route>,
    ws_routes: List<WsRoute>,
    keep_alive: Bool,
}

struct ClientResponse {
    status: Int,
    headers: Map<String, String>,
    body: String,
    final_url: String,
    redirects: Int,
    cipher_suite: Int,
    group: Int,
    cert_subject: String,
    cert_issuer: String,
    chain_length: Int,
    cert_sha256: String,
    spki_sha256: String,
    bytes_sent: Int,
    bytes_received: Int,
    elapsed_ms: Int,
}

// ---- WebSocket server side (v0.44) ----
// \`server.ws(path, handler)\` registers an upgrade route on the existing
// keep-alive server. After the 101 response the socket moves into a WsHub and
// the HTTP parser never reads it again. The single-threaded poll loop reads
// frames for every WebSocket client, queues outgoing frames per connection
// (bounded; a slow client is dropped) and calls the handler on connect, on
// each complete message and once when the connection closes. Handlers are
// event-style: \`conn.recv()\` returns the current message, and handlers return
// quickly so other clients keep working.
enum WsPeerTransport {
    Plain(Int),
    Tls(ts::TlsServerConnection),
}

struct WsHub {
    peers: List<WsPeer>,
    next_id: List<Int>,
}

struct WsPeer {
    id: Int,
    transport: WsPeerTransport,
    path: String,
    protocol: String,
    inbox: List<ws::Message>,
    outbox: List<List<Int>>,
    queued: List<Int>,
    closing: List<Bool>,
    closed: List<Bool>,
    closing_at: List<Int>,
    stream: ws::Stream,
    seen: List<Int>,
    last_ping: List<Int>,
}

struct WsConn {
    id: Int,
    inbox: List<ws::Message>,
    hub: WsHub,
    closed: List<Bool>,
    path: String,
}

struct WsRoute {
    path: String,
    protocol: String,
    handler: fn(WsConn) -> Unit,
}

fn http_set_bool(xs: List<Bool>, i: Int, v: Bool) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn http_set_int(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn http_drop_front(bytes: List<Int>, n: Int) {
    var i = 0
    while i < n && len(bytes) > 0 {
        remove_at(bytes, 0)
        i = i + 1
    }
}

fn ws_hub_new() -> WsHub {
    return WsHub { peers: [], next_id: [1] }
}

fn ws_transport_fd(t: WsPeerTransport) -> Int {
    return match t {
        WsPeerTransport::Plain(fd) => fd,
        WsPeerTransport::Tls(conn) => conn.fd,
    }
}

fn ws_transport_read(t: WsPeerTransport, max_bytes: Int) -> Result<List<Int>, String> {
    return match t {
        WsPeerTransport::Plain(fd) => net::read_bytes(fd, max_bytes),
        WsPeerTransport::Tls(conn) => ts::tls_server_read(conn),
    }
}

fn ws_transport_write_all(t: WsPeerTransport, bytes: List<Int>) -> Result<Int, String> {
    return match t {
        WsPeerTransport::Plain(fd) => net::write_all_bytes(fd, bytes),
        WsPeerTransport::Tls(conn) => ts::tls_server_send(conn, bytes),
    }
}

fn ws_transport_try_write(t: WsPeerTransport, bytes: List<Int>) -> Result<Int, String> {
    return match t {
        WsPeerTransport::Plain(fd) => net::try_write_bytes(fd, bytes),
        WsPeerTransport::Tls(conn) => ts::tls_server_send(conn, bytes),
    }
}

fn ws_close_plain_fd(fd: Int) -> Bool {
    let closed = net::close(fd)
    return match closed {
        Result::Ok(_) => true,
        Result::Err(_) => false,
    }
}

fn ws_close_tls_conn(conn: ts::TlsServerConnection) -> Bool {
    let closed = ts::tls_server_close(conn)
    return match closed {
        Result::Ok(_) => true,
        Result::Err(_) => false,
    }
}

fn ws_transport_close(t: WsPeerTransport) -> Bool {
    return match t {
        WsPeerTransport::Plain(fd) => ws_close_plain_fd(fd),
        WsPeerTransport::Tls(conn) => ws_close_tls_conn(conn),
    }
}

fn ws_peer_index(hub: WsHub, id: Int) -> Int {
    var i = 0
    while i < len(hub.peers) {
        if hub.peers[i].id == id {
            return i
        }
        i = i + 1
    }
    return -1
}

fn ws_peer_by_fd(hub: WsHub, fd: Int) -> Int {
    var i = 0
    while i < len(hub.peers) {
        if !hub.peers[i].closed[0] && ws_transport_fd(hub.peers[i].transport) == fd {
            return i
        }
        i = i + 1
    }
    return -1
}

fn ws_route_index(routes: List<WsRoute>, path: String) -> Int {
    var i = 0
    while i < len(routes) {
        if routes[i].path == path {
            return i
        }
        i = i + 1
    }
    return -1
}

fn ws_queue_cap_frames() -> Int {
    return 64
}

fn ws_queue_cap_bytes() -> Int {
    return 262144
}

fn ws_peer_enqueue(hub: WsHub, idx: Int, frame: List<Int>) -> Bool {
    if idx < 0 || idx >= len(hub.peers) {
        return false
    }
    let peer = hub.peers[idx]
    if peer.closed[0] || peer.closing[0] {
        return false
    }
    if len(peer.outbox) >= ws_queue_cap_frames() || peer.queued[0] + len(frame) > ws_queue_cap_bytes() {
        print("http: ws slow client id=" + from_int(peer.id) + " dropped (send queue cap)")
        http_set_bool(peer.closed, 0, true)
        http_set_bool(peer.closing, 0, true)
        return false
    }
    push(peer.outbox, frame)
    http_set_int(peer.queued, 0, peer.queued[0] + len(frame))
    return true
}

fn ws_peer_queue_close(hub: WsHub, idx: Int, code: Int, reason: String) -> Bool {
    if idx < 0 || idx >= len(hub.peers) {
        return false
    }
    let peer = hub.peers[idx]
    if peer.closed[0] {
        return false
    }
    var short_reason = reason
    if len(short_reason) > 100 {
        short_reason = slice(short_reason, 0, 100)
    }
    let frame = ws::encode_close_frame(code, short_reason, false)
    push(peer.outbox, frame)
    http_set_int(peer.queued, 0, peer.queued[0] + len(frame))
    http_set_bool(peer.closing, 0, true)
    if peer.closing_at[0] == 0 {
        http_set_int(peer.closing_at, 0, time::now_ms)
    }
    return true
}

fn ws_make_conn(hub: WsHub, id: Int) -> WsConn {
    let idx = ws_peer_index(hub, id)
    if idx < 0 {
        return WsConn { id: id, inbox: [], hub: hub, closed: [true], path: "" }
    }
    let peer = hub.peers[idx]
    return WsConn { id: id, inbox: peer.inbox, hub: hub, closed: peer.closed, path: peer.path }
}

fn ws_invoke(routes: List<WsRoute>, hub: WsHub, id: Int) {
    let idx = ws_peer_index(hub, id)
    if idx < 0 {
        return
    }
    let path = hub.peers[idx].path
    let r = ws_route_index(routes, path)
    if r < 0 {
        return
    }
    let conn = ws_make_conn(hub, id)
    routes[r].handler(conn)
}

/// Handler helpers: send one frame, ping, close, broadcast or read the
/// message that caused this event.
fn (conn: WsConn) recv() -> Result<ws::Message, String> {
    if len(conn.inbox) > 0 {
        let message = conn.inbox[0]
        remove_at(conn.inbox, 0)
        return Result::Ok(message)
    }
    if conn.closed[0] {
        return Result::Err("ws: connection is closed")
    }
    return Result::Err("ws: no message")
}

fn (conn: WsConn) send_to(id: Int, text: String) -> Bool {
    let idx = ws_peer_index(conn.hub, id)
    if idx < 0 {
        return false
    }
    return ws_peer_enqueue(conn.hub, idx, ws::encode_text_frame(text, false))
}

fn (conn: WsConn) close_peer(id: Int, code: Int, reason: String) -> Bool {
    let idx = ws_peer_index(conn.hub, id)
    if idx < 0 {
        return false
    }
    return ws_peer_queue_close(conn.hub, idx, code, reason)
}

fn (conn: WsConn) is_closed() -> Bool {
    return conn.closed[0]
}

fn (conn: WsConn) send_text(text: String) -> Result<Bool, String> {
    let idx = ws_peer_index(conn.hub, conn.id)
    if idx < 0 {
        return Result::Ok(false)
    }
    return Result::Ok(ws_peer_enqueue(conn.hub, idx, ws::encode_text_frame(text, false)))
}

fn (conn: WsConn) send_binary(bytes: List<Int>) -> Result<Bool, String> {
    let idx = ws_peer_index(conn.hub, conn.id)
    if idx < 0 {
        return Result::Ok(false)
    }
    return Result::Ok(ws_peer_enqueue(conn.hub, idx, ws::encode_binary_frame(bytes, false)))
}

fn (conn: WsConn) ping(payload: String) -> Result<Bool, String> {
    let idx = ws_peer_index(conn.hub, conn.id)
    if idx < 0 {
        return Result::Ok(false)
    }
    return Result::Ok(ws_peer_enqueue(conn.hub, idx, ws::encode_ping_frame(c::bytes_from_string(payload), false)))
}

fn (conn: WsConn) close(code: Int, reason: String) -> Result<Bool, String> {
    let idx = ws_peer_index(conn.hub, conn.id)
    if idx < 0 {
        return Result::Ok(false)
    }
    return Result::Ok(ws_peer_queue_close(conn.hub, idx, code, reason))
}

fn (conn: WsConn) broadcast_text(text: String) -> Int {
    var sent = 0
    var i = 0
    while i < len(conn.hub.peers) {
        let peer = conn.hub.peers[i]
        if !peer.closed[0] && !peer.closing[0] {
            if ws_peer_enqueue(conn.hub, i, ws::encode_text_frame(text, false)) {
                sent = sent + 1
            }
        }
        i = i + 1
    }
    return sent
}

/// Validate a Request as a WebSocket upgrade (no subprotocol). Returns the
/// accept value and the response header builder on success.
fn websocket(request: Request) -> Result<ws::Handshake, String> {
    let result = ws::server_handshake(request.method, request.version, request.headers, "")
    return match result {
        Result::Ok(h) => Result::Ok(h),
        Result::Err(e) => Result::Err(e.message),
    }
}

fn websocket_with_protocol(request: Request, protocol: String) -> Result<ws::Handshake, String> {
    let result = ws::server_handshake(request.method, request.version, request.headers, protocol)
    return match result {
        Result::Ok(h) => Result::Ok(h),
        Result::Err(e) => Result::Err(e.message),
    }
}

fn ws_try_upgrade(
    routes: List<WsRoute>,
    hub: WsHub,
    transport: WsPeerTransport,
    request: Request,
    scheme: String,
) -> Int {
    let r = ws_route_index(routes, request.path)
    if r < 0 {
        return 0
    }
    let route = routes[r]
    let hs_res = ws::server_handshake(request.method, request.version, request.headers, route.protocol)
    if hs_res.is_err() {
        let message = match hs_res {
            Result::Ok(_) => "",
            Result::Err(e) => e.message,
        }
        print(scheme + ": ws upgrade rejected " + request.path + ": " + message)
        let resp = serialize_response_mode(error_response(400, message), false, request.method)
        let ignored = ws_transport_write_all(transport, c::bytes_from_string(resp))
        return 2
    }
    let hs = match hs_res {
        Result::Ok(value) => value,
        Result::Err(_) => ws::Handshake { accept: "", protocol: "" },
    }
    let sent = ws_transport_write_all(transport, c::bytes_from_string(ws::handshake_response(hs)))
    if sent.is_err() {
        let message = match sent {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        print(scheme + ": ws handshake write failed: " + message)
        return 2
    }
    let id = hub.next_id[0]
    http_set_int(hub.next_id, 0, id + 1)
    let now = time::now_ms
    let peer = WsPeer {
        id: id,
        transport: transport,
        path: request.path,
        protocol: hs.protocol,
        inbox: [],
        outbox: [],
        queued: [0],
        closing: [false],
        closed: [false],
        closing_at: [0],
        stream: ws::stream_new(true, ws::default_max_bytes()),
        seen: [now],
        last_ping: [now],
    }
    push(hub.peers, peer)
    let tls_flag = ws_tls_flag(transport)
    var proto_part = ""
    if len(hs.protocol) > 0 {
        proto_part = " protocol=" + hs.protocol
    }
    print(
        scheme + ": 101 Switching Protocols " + request.path + " (websocket id=" + from_int(id) +
            ", tls=" + tls_flag + proto_part + ")",
    )
    // Connect event: the handler can send history and broadcast a join notice.
    ws_invoke(routes, hub, id)
    return 1
}

fn ws_tls_flag(t: WsPeerTransport) -> String {
    return match t {
        WsPeerTransport::Plain(_) => "no",
        WsPeerTransport::Tls(_) => "yes",
    }
}

fn ws_handle_chunk(
    routes: List<WsRoute>,
    hub: WsHub,
    fd: Int,
    chunk: List<Int>,
    scheme: String,
) {
    let idx = ws_peer_by_fd(hub, fd)
    if idx < 0 {
        return
    }
    let now = time::now_ms
    let peer = hub.peers[idx]
    http_set_int(peer.seen, 0, now)
    let fed = ws::feed(peer.stream, chunk)
    if fed.is_err() {
        let failure = match fed {
            Result::Ok(_) => ws::WsError { code: 1002, message: "" },
            Result::Err(e) => e,
        }
        print(
            scheme + ": ws protocol error id=" + from_int(peer.id) + ": " + failure.message +
                " (close code " + from_int(failure.code) + ")",
        )
        let queued = ws_peer_queue_close(hub, idx, failure.code, failure.message)
        if !queued {
            http_set_bool(peer.closed, 0, true)
        }
        return
    }
    let messages = match fed {
        Result::Ok(value) => value,
        Result::Err(_) => [],
    }
    var mi = 0
    while mi < len(messages) {
        let msg = messages[mi]
        let current = ws_peer_by_fd(hub, fd)
        if current < 0 {
            return
        }
        let p = hub.peers[current]
        if msg.kind == "ping" {
            let ignored = ws_peer_enqueue(hub, current, ws::encode_pong_frame(msg.binary, false))
        } else if msg.kind == "pong" {
            // ignore
        } else if msg.kind == "close" {
            print(
                scheme + ": ws close id=" + from_int(p.id) + " code=" + from_int(msg.code) +
                    " reason=" + msg.reason,
            )
            let queued = ws_peer_queue_close(hub, current, msg.code, msg.reason)
            if !queued {
                http_set_bool(p.closed, 0, true)
            }
        } else {
            push(p.inbox, msg)
            ws_invoke(routes, hub, p.id)
            // If the handler did not call recv(), drop the unread message so
            // the inbox stays bounded.
            while len(p.inbox) > 0 {
                remove_at(p.inbox, 0)
            }
        }
        mi = mi + 1
    }
}

fn ws_service(routes: List<WsRoute>, hub: WsHub, scheme: String) {
    let now = time::now_ms
    var i = 0
    while i < len(hub.peers) {
        let peer = hub.peers[i]
        if !peer.closed[0] {
            if !peer.closing[0] && now - peer.seen[0] >= connection_read_timeout_ms() {
                print(scheme + ": ws idle timeout id=" + from_int(peer.id))
                let ignored = ws_peer_queue_close(hub, i, 1001, "idle timeout")
            } else if !peer.closing[0] && now - peer.last_ping[0] >= 2000 {
                let ignored = ws_peer_enqueue(hub, i, ws::encode_ping_frame([], false))
                http_set_int(peer.last_ping, 0, now)
            }
            if peer.closing[0] && peer.closing_at[0] == 0 {
                http_set_int(peer.closing_at, 0, now)
            }
            if peer.closing[0] && now - peer.closing_at[0] > 300 {
                http_set_bool(peer.closed, 0, true)
            }
        }
        i = i + 1
    }
    ws_flush(routes, hub, scheme)
}

fn ws_flush(routes: List<WsRoute>, hub: WsHub, scheme: String) {
    var i = 0
    while i < len(hub.peers) {
        let peer = hub.peers[i]
        var failed = false
        if !peer.closed[0] {
            var wrote_block = false
            while len(peer.outbox) > 0 && !failed && !wrote_block {
                let frame = peer.outbox[0]
                let res = ws_transport_try_write(peer.transport, frame)
                if res.is_err() {
                    let message = match res {
                        Result::Ok(_) => "",
                        Result::Err(e) => e,
                    }
                    print(scheme + ": ws write failed id=" + from_int(peer.id) + ": " + message)
                    failed = true
                } else {
                    let n = match res {
                        Result::Ok(value) => value,
                        Result::Err(_) => 0,
                    }
                    if n <= 0 {
                        wrote_block = true
                    } else if n >= len(frame) {
                        remove_at(peer.outbox, 0)
                        http_set_int(peer.queued, 0, peer.queued[0] - len(frame))
                    } else {
                        http_drop_front(frame, n)
                        http_set_int(peer.queued, 0, peer.queued[0] - n)
                        wrote_block = true
                    }
                }
            }
        }
        let should_drop = peer.closed[0] || failed || (peer.closing[0] && len(peer.outbox) == 0)
        if should_drop {
            http_set_bool(peer.closed, 0, true)
            ws_invoke(routes, hub, peer.id)
            let ignored = ws_transport_close(peer.transport)
            remove_at(hub.peers, i)
        } else {
            i = i + 1
        }
    }
}

fn close_all_ws_clients(hub: WsHub) {
    var i = 0
    while i < len(hub.peers) {
        let ignored = ws_transport_close(hub.peers[i].transport)
        i = i + 1
    }
    while len(hub.peers) > 0 {
        remove_at(hub.peers, 0)
    }
}

fn empty_headers() -> Map<String, String> {
    let headers: Map<String, String> = Map::new()
    return headers
}

fn status_text(code: Int) -> String {
    if code == 200 {
        return "OK"
    }
    if code == 201 {
        return "Created"
    }
    if code == 204 {
        return "No Content"
    }
    if code == 400 {
        return "Bad Request"
    }
    if code == 404 {
        return "Not Found"
    }
    if code == 405 {
        return "Method Not Allowed"
    }
    if code == 500 {
        return "Internal Server Error"
    }
    if code == 503 {
        return "Service Unavailable"
    }
    return "OK"
}

fn collect_headers(lines: List<String>, start: Int) -> Result<Map<String, String>, String> {
    let headers: Map<String, String> = Map::new()
    var i = start
    while i < len(lines) {
        let line = trim(lines[i])
        if len(line) > 0 {
            let colon = index_of(line, ":")
            if colon < 0 {
                return Result::Err("bad header line: " + line)
            }
            let name = lower(trim(slice(line, 0, colon)))
            let value = trim(slice(line, colon + 1, len(line)))
            if len(name) == 0 {
                return Result::Err("empty header name")
            }
            if headers.contains(name) {
                headers.insert(name, headers.get_or(name, "") + ", " + value)
            } else {
                headers.insert(name, value)
            }
        }
        i = i + 1
    }
    return Result::Ok(headers)
}

fn parse_head(head: String) -> Result<Request, String> {
    let lines = split(replace(head, "\\r\\n", "\\n"), "\\n")
    if len(lines) == 0 {
        return Result::Err("empty request")
    }
    let parts = split(trim(lines[0]), " ")
    if len(parts) != 3 {
        return Result::Err("bad request line")
    }
    let method = upper(parts[0])
    let target = parts[1]
    let version = parts[2]
    if !starts_with(version, "HTTP/") {
        return Result::Err("bad HTTP version \`" + version + "\`")
    }
    var path = target
    var query = ""
    let mark = index_of(target, "?")
    if mark >= 0 {
        path = slice(target, 0, mark)
        query = slice(target, mark + 1, len(target))
    }
    if !starts_with(path, "/") {
        return Result::Err("request path must start with \`/\`")
    }
    let headers = collect_headers(lines, 1)?
    return Result::Ok(
        Request {
            method: method,
            path: path,
            query: query,
            version: version,
            headers: headers,
            body: "",
        },
    )
}

// Parse a full raw HTTP/1.1 request text (headers and body).
fn parse_request(raw: String) -> Result<Request, String> {
    let sep = index_of(raw, "\\r\\n\\r\\n")
    if sep < 0 {
        return Result::Err("request has no header terminator")
    }
    let head = slice(raw, 0, sep)
    let body = slice(raw, sep + 4, len(raw))
    let request = parse_head(head)?
    return Result::Ok(
        Request {
            method: request.method,
            path: request.path,
            query: request.query,
            version: request.version,
            headers: request.headers,
            body: body,
        },
    )
}

fn content_length(headers: Map<String, String>) -> Result<Int, String> {
    if !headers.contains("content-length") {
        return Result::Ok(0)
    }
    let text = trim(headers.get_or("content-length", ""))
    let parsed = parse_int(text)
    let length = match parsed {
        Result::Ok(value) => value,
        Result::Err(_) => -1,
    }
    if length < 0 {
        return Result::Err("bad content-length header \`" + text + "\`")
    }
    if length > 1048576 {
        return Result::Err("request body too large")
    }
    return Result::Ok(length)
}

fn read_request(stream: Int) -> Result<Request, String> {
    var raw = ""
    var header_end = -1
    var failure = ""
    while header_end < 0 && len(failure) == 0 {
        if len(raw) > 65536 {
            failure = "request headers too large"
        } else {
            let chunk_result = net::read(stream, 8192)
            if chunk_result.is_err() {
                failure = match chunk_result {
                    Result::Ok(_) => "",
                    Result::Err(message) => message,
                }
            } else {
                let chunk = chunk_result.unwrap_or("")
                if len(chunk) == 0 {
                    if len(raw) == 0 {
                        failure = "connection closed before request"
                    } else {
                        failure = "incomplete request headers"
                    }
                } else {
                    raw = raw + chunk
                    header_end = index_of(raw, "\\r\\n\\r\\n")
                }
            }
        }
    }
    if len(failure) > 0 {
        return Result::Err(failure)
    }
    let head = slice(raw, 0, header_end)
    var rest = slice(raw, header_end + 4, len(raw))
    let request = parse_head(head)?
    let length = content_length(request.headers)?
    var body_failure = ""
    while len(rest) < length && len(body_failure) == 0 {
        let chunk_result = net::read(stream, 8192)
        if chunk_result.is_err() {
            body_failure = match chunk_result {
                Result::Ok(_) => "",
                Result::Err(message) => message,
            }
        } else {
            let chunk = chunk_result.unwrap_or("")
            if len(chunk) == 0 {
                body_failure = "request body ended early"
            } else {
                rest = rest + chunk
            }
        }
    }
    if len(body_failure) > 0 {
        return Result::Err(body_failure)
    }
    if len(rest) < length {
        return Result::Err("request body ended early")
    }
    let body = slice(rest, 0, length)
    return Result::Ok(
        Request {
            method: request.method,
            path: request.path,
            query: request.query,
            version: request.version,
            headers: request.headers,
            body: body,
        },
    )
}

fn (request: Request) header(name: String) -> String {
    return request.headers.get_or(lower(trim(name)), "")
}

fn request_json(request: Request) -> Result<json::Json, String> {
    return json::parse_text(request.body)
}

fn (request: Request) parse_json() -> Result<json::Json, String> {
    return json::parse_text(request.body)
}

// A response with no headers; serialize adds Content-Type and Content-Length.
fn response(status: Int, body: String) -> Response {
    let headers: Map<String, String> = Map::new()
    return Response { status: status, headers: headers, body: body }
}

fn with_header(resp: Response, name: String, value: String) -> Response {
    resp.headers.insert(lower(trim(name)), trim(value))
    return resp
}

fn text_response(status: Int, body: String) -> Response {
    return with_header(response(status, body), "content-type", "text/plain; charset=utf-8")
}

fn json_response(status: Int, body: json::Json) -> Response {
    return with_header(response(status, json::serialize(body)), "content-type", "application/json")
}

fn error_response(status: Int, message: String) -> Response {
    let payload = json::set(json::object, "error", json::string(message))
    return json_response(status, payload)
}

fn hex_size(n: Int) -> String {
    if n <= 0 {
        return "0"
    }
    let digits = "0123456789abcdef"
    var out = ""
    var v = n
    while v > 0 {
        let d = v - v / 16 * 16
        out = slice(digits, d, d + 1) + out
        v = v / 16
    }
    return out
}

fn header_has_token(headers: Map<String, String>, name: String, token: String) -> Bool {
    let value = lower(trim(headers.get_or(name, "")))
    return contains(value, token)
}

fn request_wants_keep_alive(request: Request) -> Bool {
    let conn = lower(trim(request.header("connection")))
    if contains(conn, "close") {
        return false
    }
    if request.version == "HTTP/1.1" {
        return true
    }
    if contains(conn, "keep-alive") {
        return true
    }
    return false
}

// Serialize a response with keep-alive or close framing. The body is framed
// with Content-Length unless the handler set \`transfer-encoding: chunked\`, in
// which case one chunk is written. HEAD sends the same headers and no body.
fn serialize_response_mode(resp: Response, keep_alive: Bool, method: String) -> String {
    let chunked = header_has_token(resp.headers, "transfer-encoding", "chunked")
    var out = "HTTP/1.1 " + from_int(resp.status) + " " + status_text(resp.status) + "\\r\\n"
    if !resp.headers.contains("content-type") {
        out = out + "content-type: text/plain; charset=utf-8\\r\\n"
    }
    for key in resp.headers.keys() {
        if key != "content-length" && key != "connection" && key != "transfer-encoding" {
            out = out + key + ": " + resp.headers.get_or(key, "") + "\\r\\n"
        }
    }
    if chunked {
        out = out + "transfer-encoding: chunked\\r\\n"
    } else {
        out = out + "content-length: " + from_int(len(resp.body)) + "\\r\\n"
    }
    if keep_alive {
        out = out + "connection: keep-alive\\r\\n"
    } else {
        out = out + "connection: close\\r\\n"
    }
    out = out + "\\r\\n"
    if upper(method) == "HEAD" || resp.status == 204 || resp.status == 304 {
        return out
    }
    if chunked {
        if len(resp.body) > 0 {
            out = out + hex_size(len(resp.body)) + "\\r\\n" + resp.body + "\\r\\n"
        }
        out = out + "0\\r\\n\\r\\n"
    } else {
        out = out + resp.body
    }
    return out
}

fn serialize_response(resp: Response) -> String {
    var out = "HTTP/1.1 " + from_int(resp.status) + " " + status_text(resp.status) + "\\r\\n"
    if !resp.headers.contains("content-type") {
        out = out + "content-type: text/plain; charset=utf-8\\r\\n"
    }
    for key in resp.headers.keys() {
        if key != "content-length" && key != "connection" {
            out = out + key + ": " + resp.headers.get_or(key, "") + "\\r\\n"
        }
    }
    out = out + "content-length: " + from_int(len(resp.body)) + "\\r\\n"
    out = out + "connection: close\\r\\n\\r\\n"
    out = out + resp.body
    return out
}

fn send_response(stream: Int, resp: Response) -> Result<Bool, String> {
    let payload = serialize_response(resp)
    return match net::write_all(stream, payload) {
        Result::Ok(_) => Result::Ok(true),
        Result::Err(message) => Result::Err(message),
    }
}

fn server(host: String, port: Int) -> Server {
    let routes: List<Route> = []
    let ws_routes: List<WsRoute> = []
    return Server { host: host, port: port, routes: routes, ws_routes: ws_routes, keep_alive: true }
}

/// The old one-request-per-connection server: each response sends
/// \`connection: close\` and the connection is closed after the response.
fn server_once(host: String, port: Int) -> Server {
    let routes: List<Route> = []
    let ws_routes: List<WsRoute> = []
    return Server { host: host, port: port, routes: routes, ws_routes: ws_routes, keep_alive: false }
}

fn (s: Server) route(method: String, path: String, handler: fn(Request) -> Response) {
    push(s.routes, Route { method: upper(method), path: path, handler: handler })
}

fn (s: Server) ws(path: String, handler: fn(WsConn) -> Unit) {
    push(s.ws_routes, WsRoute { path: path, protocol: "", handler: handler })
}

fn (s: Server) ws_protocol(path: String, protocol: String, handler: fn(WsConn) -> Unit) {
    push(s.ws_routes, WsRoute { path: path, protocol: protocol, handler: handler })
}

fn (s: Server) dispatch(request: Request) -> Response {
    let routes = s.routes
    var path_matched = false
    var i = 0
    while i < len(routes) {
        let route = routes[i]
        if route.path == request.path {
            path_matched = true
            if route.method == request.method {
                return route.handler(request)
            }
        }
        i = i + 1
    }
    if path_matched {
        return error_response(405, "method not allowed")
    }
    return error_response(404, "not found")
}

fn close_stream(stream: Int) {
    let closed = net::close(stream)
    match closed {
        Result::Ok(_) => 0,
        Result::Err(_) => 0,
    }
}

// Limits for the server loop (v0.34).
fn max_open_connections() -> Int {
    return 64
}

fn connection_read_timeout_ms() -> Int {
    return 5000
}

fn server_poll_ms() -> Int {
    return 100
}

fn empty_request() -> Request {
    let headers: Map<String, String> = Map::new()
    return Request { method: "", path: "", query: "", version: "", headers: headers, body: "" }
}

fn find_client(streams: List<Int>, fd: Int) -> Int {
    var i = 0
    while i < len(streams) {
        if streams[i] == fd {
            return i
        }
        i = i + 1
    }
    return -1
}

fn close_all_clients(streams: List<Int>) {
    var i = 0
    while i < len(streams) {
        close_stream(streams[i])
        i = i + 1
    }
}

fn drop_client(streams: List<Int>, buffers: List<String>, seen: List<Int>, index: Int) {
    close_stream(streams[index])
    remove_at(streams, index)
    remove_at(buffers, index)
    remove_at(seen, index)
}

fn reply_and_drop(
    streams: List<Int>,
    buffers: List<String>,
    seen: List<Int>,
    index: Int,
    resp: Response,
) {
    let fd = streams[index]
    let send_result = send_response(fd, resp)
    if send_result.is_err() {
        let message = match send_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("http: response write failed: " + message)
    }
    drop_client(streams, buffers, seen, index)
}

fn (s: Server) accept_client(
    listener: Int,
    streams: List<Int>,
    buffers: List<String>,
    seen: List<Int>,
    cap: Int,
    read_timeout: Int,
) -> Result<Bool, String> {
    let stream = net::accept(listener)?
    if len(streams) >= cap {
        let busy = error_response(503, "server busy: too many open connections")
        let send_result = send_response(stream, busy)
        match send_result {
            Result::Ok(_) => 0,
            Result::Err(_) => 0,
        }
        close_stream(stream)
        return Result::Ok(true)
    }
    let timeout_result = net::set_timeout(stream, read_timeout)
    if timeout_result.is_err() {
        close_stream(stream)
        return Result::Ok(true)
    }
    push(streams, stream)
    push(buffers, "")
    push(seen, time::now_ms)
    return Result::Ok(true)
}

fn plain_handle_buffer(
    s: Server,
    hub: WsHub,
    streams: List<Int>,
    buffers: List<String>,
    seen: List<Int>,
    idx: Int,
    updated: String,
) {
    let sep = index_of(updated, "\\r\\n\\r\\n")
    if sep < 0 {
        if len(updated) > 65536 {
            print("http: malformed request: request headers too large")
            reply_and_drop(
                streams,
                buffers,
                seen,
                idx,
                error_response(400, "request headers too large"),
            )
        }
        return
    }
    if sep > 65536 {
        print("http: malformed request: request headers too large")
        reply_and_drop(
            streams,
            buffers,
            seen,
            idx,
            error_response(400, "request headers too large"),
        )
        return
    }
    let head = slice(updated, 0, sep)
    let head_result = parse_head(head)
    if head_result.is_err() {
        let message = match head_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("http: malformed request: " + message)
        reply_and_drop(streams, buffers, seen, idx, error_response(400, message))
        return
    }
    let request = match head_result {
        Result::Ok(value) => value,
        Result::Err(_) => empty_request(),
    }
    let length_result = content_length(request.headers)
    if length_result.is_err() {
        let message = match length_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("http: malformed request: " + message)
        reply_and_drop(streams, buffers, seen, idx, error_response(400, message))
        return
    }
    let length = match length_result {
        Result::Ok(value) => value,
        Result::Err(_) => 0,
    }
    let body_start = sep + 4
    if len(updated) - body_start < length {
        if len(updated) > 1114112 {
            print("http: malformed request: request body too large")
            reply_and_drop(
                streams,
                buffers,
                seen,
                idx,
                error_response(400, "request body too large"),
            )
        }
        return
    }
    let body = slice(updated, body_start, body_start + length)
    let complete = Request {
        method: request.method,
        path: request.path,
        query: request.query,
        version: request.version,
        headers: request.headers,
        body: body,
    }
    var keep = false
    if s.keep_alive {
        keep = request_wants_keep_alive(complete)
    }
    let ws_outcome = ws_try_upgrade(s.ws_routes, hub, WsPeerTransport::Plain(streams[idx]), complete, "http")
    if ws_outcome == 1 {
        remove_at(streams, idx)
        remove_at(buffers, idx)
        remove_at(seen, idx)
        return
    }
    if ws_outcome == 2 {
        drop_client(streams, buffers, seen, idx)
        return
    }
    let resp = s.dispatch(complete)
    let payload = serialize_response_mode(resp, keep, complete.method)
    let write_result = net::write_all(streams[idx], payload)
    if write_result.is_err() {
        let message = match write_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("http: response write failed: " + message)
        drop_client(streams, buffers, seen, idx)
        return
    }
    if !keep {
        drop_client(streams, buffers, seen, idx)
        return
    }
    let rest = slice(updated, body_start + length, len(updated))
    if len(rest) > 65536 {
        print("http: malformed request: request headers too large")
        drop_client(streams, buffers, seen, idx)
        return
    }
    remove_at(buffers, idx)
    insert(buffers, idx, rest)
    remove_at(seen, idx)
    insert(seen, idx, time::now_ms)
}

// Listen and answer requests in one thread with a poll loop. Many connections
// can be open at once, so a slow client does not block the others. By default
// a connection stays open and handles requests one after another (keep-alive,
// no pipelining); a client can send \`Connection: close\` to end it, and an idle
// connection is closed after 5 seconds. \`server_once\` keeps the old
// one-request-per-connection behavior. At most 64 clients are open; another
// client gets a JSON 503 and is closed. SIGINT or SIGTERM closes open
// connections and the listener and returns Ok(true).
fn (s: Server) serve() -> Result<Bool, String> {
    let listener = net::listen(s.host, s.port)?
    print("http server listening on " + s.host + ":" + from_int(s.port))
    let cap = max_open_connections()
    let read_timeout = connection_read_timeout_ms()
    let poll_wait = server_poll_ms()
    var streams: List<Int> = []
    var buffers: List<String> = []
    var seen: List<Int> = []
    let hub = ws_hub_new()
    while true {
        if net::interrupted {
            print("http server shutting down on signal")
            close_all_clients(streams)
            close_all_ws_clients(hub)
            close_stream(listener)
            return Result::Ok(true)
        }
        let now = time::now_ms
        var i = 0
        while i < len(streams) {
            if now - seen[i] >= read_timeout {
                drop_client(streams, buffers, seen, i)
            } else {
                i = i + 1
            }
        }
        ws_service(s.ws_routes, hub, "http")
        var wait_ms = poll_wait
        if len(hub.peers) > 0 {
            wait_ms = 20
        }
        var watch: List<Int> = [listener]
        var w = 0
        while w < len(streams) {
            push(watch, streams[w])
            w = w + 1
        }
        var ww = 0
        while ww < len(hub.peers) {
            if !hub.peers[ww].closed[0] {
                push(watch, ws_transport_fd(hub.peers[ww].transport))
            }
            ww = ww + 1
        }
        let poll_result = net::poll(watch, wait_ms)
        if poll_result.is_err() {
            let message = match poll_result {
                Result::Ok(_) => "poll failed",
                Result::Err(error) => error,
            }
            close_all_clients(streams)
            close_stream(listener)
            return Result::Err(message)
        }
        let ready = match poll_result {
            Result::Ok(list) => list,
            Result::Err(_) => watch,
        }
        var r = 0
        while r < len(ready) {
            let fd = ready[r]
            if fd == listener {
                let accepted = s.accept_client(listener, streams, buffers, seen, cap, read_timeout)
                if accepted.is_err() {
                    let message = match accepted {
                        Result::Ok(_) => "accept failed",
                        Result::Err(error) => error,
                    }
                    close_all_clients(streams)
                    close_stream(listener)
                    return Result::Err(message)
                }
            } else {
                let ws_idx = ws_peer_by_fd(hub, fd)
                if ws_idx >= 0 {
                    let peer = hub.peers[ws_idx]
                    let ws_read = ws_transport_read(peer.transport, 8192)
                    if ws_read.is_err() {
                        http_set_bool(peer.closed, 0, true)
                    } else {
                        let chunk = match ws_read {
                            Result::Ok(value) => value,
                            Result::Err(_) => [],
                        }
                        if len(chunk) == 0 {
                            http_set_bool(peer.closed, 0, true)
                        } else {
                            ws_handle_chunk(s.ws_routes, hub, fd, chunk, "http")
                        }
                    }
                } else {
                    let idx = find_client(streams, fd)
                    if idx >= 0 {
                        let chunk_result = net::read(fd, 8192)
                        if chunk_result.is_err() {
                            drop_client(streams, buffers, seen, idx)
                        } else {
                            let chunk = chunk_result.unwrap_or("")
                            if len(chunk) == 0 {
                                drop_client(streams, buffers, seen, idx)
                            } else {
                                let updated = buffers[idx] + chunk
                                remove_at(buffers, idx)
                                insert(buffers, idx, updated)
                                remove_at(seen, idx)
                                insert(seen, idx, time::now_ms)
                                plain_handle_buffer(s, hub, streams, buffers, seen, idx, updated)
                            }
                        }
                    }
                }
            }
            r = r + 1
        }
        ws_flush(s.ws_routes, hub, "http")
    }
    return Result::Ok(true)
}

// ---- client ----
fn build_get(host: String, port: Int, path: String, headers: Map<String, String>) -> String {
    var out = "GET " + path + " HTTP/1.1\\r\\n"
    out = out + "host: " + host + ":" + from_int(port) + "\\r\\n"
    for name in headers.keys() {
        let key = lower(trim(name))
        if key != "host" && key != "connection" {
            out = out + key + ": " + trim(headers.get_or(name, "")) + "\\r\\n"
        }
    }
    out = out + "connection: close\\r\\n\\r\\n"
    return out
}

fn parse_response(raw: String) -> Result<ClientResponse, String> {
    let sep = index_of(raw, "\\r\\n\\r\\n")
    if sep < 0 {
        return Result::Err("response has no header terminator")
    }
    let head = slice(raw, 0, sep)
    var body = slice(raw, sep + 4, len(raw))
    let lines = split(replace(head, "\\r\\n", "\\n"), "\\n")
    if len(lines) == 0 {
        return Result::Err("empty response")
    }
    let parts = split(trim(lines[0]), " ")
    if len(parts) < 2 {
        return Result::Err("bad status line")
    }
    let parsed = parse_int(parts[1])
    let status = match parsed {
        Result::Ok(value) => value,
        Result::Err(_) => -1,
    }
    if status < 0 {
        return Result::Err("bad status code \`" + parts[1] + "\`")
    }
    let headers = collect_headers(lines, 1)?
    if headers.contains("content-length") {
        let text = trim(headers.get_or("content-length", ""))
        let parsed_length = parse_int(text)
        let length = match parsed_length {
            Result::Ok(value) => value,
            Result::Err(_) => -1,
        }
        if length < 0 {
            return Result::Err("bad content-length header \`" + text + "\`")
        }
        if length > len(body) {
            return Result::Err("response body ended early")
        }
        body = slice(body, 0, length)
    }
    return Result::Ok(
        ClientResponse {
            status: status,
            headers: headers,
            body: body,
            final_url: "",
            redirects: 0,
            cipher_suite: 0,
            group: 0,
            cert_subject: "",
            cert_issuer: "",
            chain_length: 0,
            cert_sha256: "",
            spki_sha256: "",
            bytes_sent: 0,
            bytes_received: 0,
            elapsed_ms: 0,
        },
    )
}

fn read_response_raw(stream: Int) -> Result<String, String> {
    var raw = ""
    var failure = ""
    var done = false
    while !done && len(failure) == 0 {
        let chunk_result = net::read(stream, 8192)
        if chunk_result.is_err() {
            failure = match chunk_result {
                Result::Ok(_) => "",
                Result::Err(message) => message,
            }
        } else {
            let chunk = chunk_result.unwrap_or("")
            if len(chunk) == 0 {
                done = true
            } else {
                raw = raw + chunk
                if len(raw) > 1048576 {
                    failure = "response too large"
                } else {
                    let sep = index_of(raw, "\\r\\n\\r\\n")
                    if sep >= 0 && contains(lower(slice(raw, 0, sep)), "content-length") {
                        let complete = parse_response(raw)
                        if complete.is_ok() {
                            done = true
                        }
                    }
                }
            }
        }
    }
    if len(failure) > 0 {
        return Result::Err(failure)
    }
    return Result::Ok(raw)
}

fn get(
    host: String,
    port: Int,
    path: String,
    headers: Map<String, String>,
    timeout_ms: Int,
) -> Result<ClientResponse, String> {
    if timeout_ms <= 0 {
        return Result::Err("timeout_ms must be positive")
    }
    let stream = net::connect_timeout(host, port, timeout_ms)?
    let timeout_result = net::set_timeout(stream, timeout_ms)
    if timeout_result.is_err() {
        let message = match timeout_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        close_stream(stream)
        return Result::Err(message)
    }
    let write_result = net::write_all(stream, build_get(host, port, path, headers))
    if write_result.is_err() {
        let message = match write_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        close_stream(stream)
        return Result::Err(message)
    }
    let raw_result = read_response_raw(stream)
    close_stream(stream)
    let raw = raw_result?
    return parse_response(raw)
}

fn get_simple(
    host: String,
    port: Int,
    path: String,
    timeout_ms: Int,
) -> Result<ClientResponse, String> {
    return get(host, port, path, empty_headers(), timeout_ms)
}

fn get_json(
    host: String,
    port: Int,
    path: String,
    headers: Map<String, String>,
    timeout_ms: Int,
) -> Result<json::Json, String> {
    let resp = get(host, port, path, headers, timeout_ms)?
    return json::parse_text(resp.body)
}

fn (resp: ClientResponse) header(name: String) -> String {
    return resp.headers.get_or(lower(trim(name)), "")
}

fn (resp: ClientResponse) parse_json() -> Result<json::Json, String> {
    return json::parse_text(resp.body)
}

// ---- HTTPS client (v0.41) ----
// Native builds only: this path uses std::tls_client over std::net. On Wasm the
// compiler rejects those calls with E0401 (native target required). Certificate
// verification is always on; there is no option to disable it. The trust store
// is a PEM bundle (shipped bundle or a caller-supplied PEM/path). Pinning adds
// a leaf certificate or SPKI SHA-256 check on top of normal verification.
struct HttpsUrl {
    scheme: String,
    host: String,
    port: Int,
    path: String,
    host_header: String,
}

struct HttpsOptions {
    method: String,
    headers: Map<String, String>,
    body: String,
    trust_store: String,
    timeout_ms: Int,
    follow_redirects: Bool,
    max_redirects: Int,
    max_response_bytes: Int,
    pin_kind: String,
    pin_sha256: String,
    user_agent: String,
}

struct HttpsHead {
    status: Int,
    headers: Map<String, String>,
}

fn https_version() -> String {
    return "0.41.0"
}

fn https_max_request_body() -> Int {
    return 1048576
}

fn https_max_header_bytes() -> Int {
    return 65536
}

fn https_default_bundle_path() -> Result<String, String> {
    let from_env = trim(io::env("VELITH_CA_BUNDLE"))
    if len(from_env) > 0 {
        return Result::Ok(from_env)
    }
    let candidates = [
        "stdlib/ca-bundle.pem",
        "../stdlib/ca-bundle.pem",
        "../../stdlib/ca-bundle.pem",
    ]
    var i = 0
    while i < len(candidates) {
        if io::file_exists(candidates[i]) {
            return Result::Ok(candidates[i])
        }
        i = i + 1
    }
    let home = trim(io::env("HOME"))
    if len(home) > 0 {
        let installed = home + "/.velith/share/velith-" + https_version() + "/stdlib/ca-bundle.pem"
        if io::file_exists(installed) {
            return Result::Ok(installed)
        }
    }
    return Result::Err(
        "https: default CA bundle not found (looked for stdlib/ca-bundle.pem); set VELITH_CA_BUNDLE or pass a trust store path or PEM to https_get",
    )
}

/// Load the shipped CA bundle. Callers can replace stdlib/ca-bundle.pem or
/// point VELITH_CA_BUNDLE at a different file. Never uses compiled-in roots.
fn https_default_trust_store() -> Result<String, String> {
    let path = https_default_bundle_path()?
    let text_res = io::read_file(path)
    if text_res.is_err() {
        let message = match text_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err("https: could not read CA bundle \`" + path + "\`: " + message)
    }
    let text = match text_res {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    if len(trim(text)) == 0 {
        return Result::Err("https: CA bundle \`" + path + "\` is empty")
    }
    return Result::Ok(text)
}

fn https_resolve_trust(value: String) -> Result<String, String> {
    let text = trim(value)
    if len(text) == 0 {
        return Result::Err(
            "https: trust store is empty; pass a PEM, a path, or use https_get_default with the shipped bundle",
        )
    }
    if contains(text, "-----BEGIN CERTIFICATE-----") {
        return Result::Ok(value)
    }
    if io::file_exists(text) {
        let read_res = io::read_file(text)
        if read_res.is_err() {
            let message = match read_res {
                Result::Ok(_) => "",
                Result::Err(error) => error,
            }
            return Result::Err("https: could not read trust store \`" + text + "\`: " + message)
        }
        let pem = match read_res {
            Result::Ok(content) => content,
            Result::Err(_) => "",
        }
        if len(trim(pem)) == 0 {
            return Result::Err("https: trust store file \`" + text + "\` is empty")
        }
        return Result::Ok(pem)
    }
    return Result::Err(
        "https: trust store is empty or not a readable file (no PEM block and no such path): " +
            text,
    )
}

/// Default HTTPS options: GET, shipped CA bundle, 15 s timeout, redirects on
/// with limit 10, 4 MiB response cap, no pin.
fn https_options(trust_store: String) -> HttpsOptions {
    let headers: Map<String, String> = Map::new()
    return HttpsOptions {
        method: "GET",
        headers: headers,
        body: "",
        trust_store: trust_store,
        timeout_ms: 15000,
        follow_redirects: true,
        max_redirects: 10,
        max_response_bytes: 4194304,
        pin_kind: "spki",
        pin_sha256: "",
        user_agent: "velith/" + https_version(),
    }
}

fn https_options_default() -> Result<HttpsOptions, String> {
    let trust = https_default_trust_store()?
    return Result::Ok(https_options(trust))
}

fn https_with_timeout(opts: HttpsOptions, timeout_ms: Int) -> HttpsOptions {
    return HttpsOptions {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
        trust_store: opts.trust_store,
        timeout_ms: timeout_ms,
        follow_redirects: opts.follow_redirects,
        max_redirects: opts.max_redirects,
        max_response_bytes: opts.max_response_bytes,
        pin_kind: opts.pin_kind,
        pin_sha256: opts.pin_sha256,
        user_agent: opts.user_agent,
    }
}

fn https_with_redirects(
    opts: HttpsOptions,
    follow_redirects: Bool,
    max_redirects: Int,
) -> HttpsOptions {
    return HttpsOptions {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
        trust_store: opts.trust_store,
        timeout_ms: opts.timeout_ms,
        follow_redirects: follow_redirects,
        max_redirects: max_redirects,
        max_response_bytes: opts.max_response_bytes,
        pin_kind: opts.pin_kind,
        pin_sha256: opts.pin_sha256,
        user_agent: opts.user_agent,
    }
}

fn https_with_max_response_bytes(opts: HttpsOptions, max_response_bytes: Int) -> HttpsOptions {
    return HttpsOptions {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
        trust_store: opts.trust_store,
        timeout_ms: opts.timeout_ms,
        follow_redirects: opts.follow_redirects,
        max_redirects: opts.max_redirects,
        max_response_bytes: max_response_bytes,
        pin_kind: opts.pin_kind,
        pin_sha256: opts.pin_sha256,
        user_agent: opts.user_agent,
    }
}

fn https_with_user_agent(opts: HttpsOptions, user_agent: String) -> HttpsOptions {
    return HttpsOptions {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
        trust_store: opts.trust_store,
        timeout_ms: opts.timeout_ms,
        follow_redirects: opts.follow_redirects,
        max_redirects: opts.max_redirects,
        max_response_bytes: opts.max_response_bytes,
        pin_kind: opts.pin_kind,
        pin_sha256: opts.pin_sha256,
        user_agent: user_agent,
    }
}

/// Enable pinning. kind is "spki" (SHA-256 of the leaf SubjectPublicKeyInfo
/// DER) or "cert" (SHA-256 of the leaf certificate DER). Normal chain and
/// hostname verification still runs; a mismatch refuses the connection.
fn https_with_pin(opts: HttpsOptions, kind: String, sha256_hex: String) -> HttpsOptions {
    return HttpsOptions {
        method: opts.method,
        headers: opts.headers,
        body: opts.body,
        trust_store: opts.trust_store,
        timeout_ms: opts.timeout_ms,
        follow_redirects: opts.follow_redirects,
        max_redirects: opts.max_redirects,
        max_response_bytes: opts.max_response_bytes,
        pin_kind: lower(trim(kind)),
        pin_sha256: trim(sha256_hex),
        user_agent: opts.user_agent,
    }
}

fn https_options_post(
    opts: HttpsOptions,
    headers: Map<String, String>,
    body: String,
) -> HttpsOptions {
    return HttpsOptions {
        method: "POST",
        headers: headers,
        body: body,
        trust_store: opts.trust_store,
        timeout_ms: opts.timeout_ms,
        follow_redirects: opts.follow_redirects,
        max_redirects: opts.max_redirects,
        max_response_bytes: opts.max_response_bytes,
        pin_kind: opts.pin_kind,
        pin_sha256: opts.pin_sha256,
        user_agent: opts.user_agent,
    }
}

fn https_parse_url(url: String) -> Result<HttpsUrl, String> {
    let text = trim(url)
    let low = lower(text)
    if starts_with(low, "http://") {
        return Result::Err("https: http:// URLs are refused; only https:// is supported")
    }
    if !starts_with(low, "https://") {
        return Result::Err("https: URL must start with https://")
    }
    let rest = slice(text, 8, len(text))
    if len(rest) == 0 {
        return Result::Err("https: URL has no host")
    }
    var authority = rest
    var path = "/"
    let slash = index_of(rest, "/")
    let question = index_of(rest, "?")
    if slash >= 0 {
        authority = slice(rest, 0, slash)
        path = slice(rest, slash, len(rest))
    } else if question >= 0 {
        let query = slice(rest, question, len(rest))
        authority = slice(rest, 0, question)
        path = "/" + query
    }
    let hash_pos = index_of(path, "#")
    if hash_pos >= 0 {
        path = slice(path, 0, hash_pos)
    }
    if len(authority) == 0 {
        return Result::Err("https: URL has no host")
    }
    if contains(authority, "@") {
        return Result::Err("https: userinfo in URLs is not supported")
    }
    if starts_with(authority, "[") {
        return Result::Err("https: IPv6 literal hosts are not supported")
    }
    var host = authority
    var port = 443
    let colon = index_of(authority, ":")
    if colon >= 0 {
        host = slice(authority, 0, colon)
        let port_text = slice(authority, colon + 1, len(authority))
        let parsed = parse_int(port_text)
        if parsed.is_err() {
            return Result::Err("https: bad port \`" + port_text + "\`")
        }
        port = match parsed {
            Result::Ok(value) => value,
            Result::Err(_) => 0,
        }
        if port < 1 || port > 65535 {
            return Result::Err("https: port out of range \`" + port_text + "\`")
        }
    }
    if len(host) == 0 {
        return Result::Err("https: URL has no host")
    }
    if contains(host, ":") {
        return Result::Err("https: IPv6 literal hosts are not supported")
    }
    let normalized = lower(host)
    var host_header = normalized
    if port != 443 {
        host_header = normalized + ":" + from_int(port)
    }
    return Result::Ok(
        HttpsUrl {
            scheme: "https",
            host: normalized,
            port: port,
            path: path,
            host_header: host_header,
        },
    )
}

fn https_format_url(url: HttpsUrl) -> String {
    return "https://" + url.host_header + url.path
}

fn https_resolve_location(base: HttpsUrl, location: String) -> Result<HttpsUrl, String> {
    let loc = trim(location)
    if len(loc) == 0 {
        return Result::Err("https: redirect Location header is empty")
    }
    let low = lower(loc)
    if starts_with(low, "http://") {
        return Result::Err("https: redirect to http:// refused (HTTPS downgrade)")
    }
    if starts_with(loc, "//") {
        return https_parse_url("https:" + loc)
    }
    if starts_with(low, "https://") {
        return https_parse_url(loc)
    }
    var new_path = loc
    if !starts_with(loc, "/") {
        var base_path = base.path
        let q = index_of(base_path, "?")
        if q >= 0 {
            base_path = slice(base_path, 0, q)
        }
        var slash = -1
        var i = 0
        while i < len(base_path) {
            if byte_at(base_path, i) == 47 {
                slash = i
            }
            i = i + 1
        }
        let directory = slice(base_path, 0, slash + 1)
        new_path = directory + loc
    }
    let hash_pos = index_of(new_path, "#")
    if hash_pos >= 0 {
        new_path = slice(new_path, 0, hash_pos)
    }
    return Result::Ok(
        HttpsUrl {
            scheme: "https",
            host: base.host,
            port: base.port,
            path: new_path,
            host_header: base.host_header,
        },
    )
}

fn https_find_header_end(buf: List<Int>) -> Int {
    var i = 0
    while i + 3 < len(buf) {
        if buf[i] == 13 && buf[i + 1] == 10 && buf[i + 2] == 13 && buf[i + 3] == 10 {
            return i
        }
        i = i + 1
    }
    return -1
}

fn https_find_crlf(buf: List<Int>, start: Int) -> Int {
    var i = start
    while i + 1 < len(buf) {
        if buf[i] == 13 && buf[i + 1] == 10 {
            return i
        }
        i = i + 1
    }
    return -1
}

fn https_bytes_to_text(bytes: List<Int>, start: Int, end: Int) -> Result<String, String> {
    var out = ""
    var i = start
    while i < end {
        let b = bytes[i]
        if b < 128 {
            out = out + from_codepoint(b)
            i = i + 1
        } else if b >= 194 && b <= 223 {
            if i + 1 >= end {
                return Result::Err("https: truncated UTF-8 sequence in response")
            }
            let b1 = bytes[i + 1]
            if b1 < 128 || b1 > 191 {
                return Result::Err("https: invalid UTF-8 continuation byte in response")
            }
            out = out + from_codepoint((b - 192) * 64 + (b1 - 128))
            i = i + 2
        } else if b >= 224 && b <= 239 {
            if i + 2 >= end {
                return Result::Err("https: truncated UTF-8 sequence in response")
            }
            let b1 = bytes[i + 1]
            let b2 = bytes[i + 2]
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 {
                return Result::Err("https: invalid UTF-8 continuation byte in response")
            }
            if b == 224 && b1 < 160 {
                return Result::Err("https: overlong UTF-8 sequence in response")
            }
            if b == 237 && b1 > 159 {
                return Result::Err("https: UTF-8 surrogate code point in response")
            }
            out = out + from_codepoint((b - 224) * 4096 + (b1 - 128) * 64 + (b2 - 128))
            i = i + 3
        } else if b >= 240 && b <= 244 {
            if i + 3 >= end {
                return Result::Err("https: truncated UTF-8 sequence in response")
            }
            let b1 = bytes[i + 1]
            let b2 = bytes[i + 2]
            let b3 = bytes[i + 3]
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191 {
                return Result::Err("https: invalid UTF-8 continuation byte in response")
            }
            if b == 240 && b1 < 144 {
                return Result::Err("https: overlong UTF-8 sequence in response")
            }
            if b == 244 && b1 > 143 {
                return Result::Err("https: UTF-8 code point out of range in response")
            }
            let cp = (b - 240) * 262144 + (b1 - 128) * 4096 + (b2 - 128) * 64 + (b3 - 128)
            out = out + from_codepoint(cp)
            i = i + 4
        } else {
            return Result::Err("https: invalid UTF-8 leading byte in response")
        }
    }
    return Result::Ok(out)
}

fn https_parse_head(text: String) -> Result<HttpsHead, String> {
    let lines = split(replace(text, "\\r\\n", "\\n"), "\\n")
    if len(lines) == 0 {
        return Result::Err("https: bad status line: empty response")
    }
    let parts = split(trim(lines[0]), " ")
    if len(parts) < 2 || !starts_with(parts[0], "HTTP/1.") || len(parts[1]) != 3 {
        return Result::Err("https: bad status line \`" + lines[0] + "\`")
    }
    let parsed = parse_int(parts[1])
    if parsed.is_err() {
        return Result::Err("https: bad status line \`" + lines[0] + "\`")
    }
    let status = match parsed {
        Result::Ok(value) => value,
        Result::Err(_) => 0,
    }
    if status < 100 || status > 599 {
        return Result::Err("https: bad status code \`" + parts[1] + "\`")
    }
    let headers_res = collect_headers(lines, 1)
    if headers_res.is_err() {
        let message = match headers_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err("https: " + message)
    }
    let headers = match headers_res {
        Result::Ok(value) => value,
        Result::Err(_) => empty_headers(),
    }
    return Result::Ok(HttpsHead { status: status, headers: headers })
}

fn https_parse_hex_size(text: String) -> Result<Int, String> {
    var digits = trim(text)
    let semi = index_of(digits, ";")
    if semi >= 0 {
        digits = trim(slice(digits, 0, semi))
    }
    if len(digits) == 0 {
        return Result::Err("https: malformed chunked response (empty chunk size)")
    }
    var value = 0
    var i = 0
    while i < len(digits) {
        let code = byte_at(digits, i)
        var d = -1
        if code >= 48 && code <= 57 {
            d = code - 48
        } else if code >= 97 && code <= 102 {
            d = code - 87
        } else if code >= 65 && code <= 70 {
            d = code - 55
        }
        if d < 0 {
            return Result::Err(
                "https: malformed chunked response (bad chunk size \`" + digits + "\`)",
            )
        }
        if value > 1048576 {
            return Result::Err("https: malformed chunked response (chunk size too large)")
        }
        value = value * 16 + d
        i = i + 1
    }
    return Result::Ok(value)
}

fn https_validate_pin_hex(value: String) -> Result<String, String> {
    var out = ""
    var i = 0
    while i < len(value) {
        let code = byte_at(value, i)
        if code != 58 && code != 32 {
            if code >= 48 && code <= 57 {
                out = out + from_codepoint(code)
            } else if code >= 97 && code <= 102 {
                out = out + from_codepoint(code)
            } else if code >= 65 && code <= 70 {
                out = out + from_codepoint(code + 32)
            } else {
                return Result::Err("https: pin must be a SHA-256 hex digest")
            }
        }
        i = i + 1
    }
    if len(out) != 64 {
        return Result::Err("https: pin must be a 64-character SHA-256 hex digest")
    }
    return Result::Ok(out)
}

fn https_check_pin(conn: tc::TlsClientConnection, opts: HttpsOptions) -> Result<Bool, String> {
    if len(trim(opts.pin_sha256)) == 0 {
        return Result::Ok(true)
    }
    let kind = lower(trim(opts.pin_kind))
    let expected = https_validate_pin_hex(opts.pin_sha256)?
    var actual = ""
    if kind == "spki" {
        actual = conn.spki_sha256
    } else if kind == "cert" {
        actual = conn.cert_sha256
    } else {
        return Result::Err("https: pin kind must be \`spki\` or \`cert\`")
    }
    if lower(actual) != expected {
        return Result::Err(
            "https: certificate pin mismatch (" + kind + " expected " + expected + ", got " +
                lower(actual) +
                ")",
        )
    }
    return Result::Ok(true)
}

fn https_validate_options(opts: HttpsOptions) -> Result<Bool, String> {
    if opts.timeout_ms < 1 || opts.timeout_ms > 600000 {
        return Result::Err("https: timeout_ms must be between 1 and 600000")
    }
    if opts.max_redirects < 0 || opts.max_redirects > 20 {
        return Result::Err("https: max_redirects must be between 0 and 20")
    }
    if opts.max_response_bytes < 1 || opts.max_response_bytes > 8388608 {
        return Result::Err("https: max_response_bytes must be between 1 and 8388608")
    }
    let pin = trim(opts.pin_sha256)
    if len(pin) > 0 {
        let kind = lower(trim(opts.pin_kind))
        if kind != "spki" && kind != "cert" {
            return Result::Err("https: pin kind must be \`spki\` or \`cert\`")
        }
        let checked = https_validate_pin_hex(pin)?
    }
    return Result::Ok(true)
}

fn https_build_request(
    method: String,
    url: HttpsUrl,
    headers: Map<String, String>,
    body: String,
    opts: HttpsOptions,
) -> Result<String, String> {
    var out = method + " " + url.path + " HTTP/1.1\\r\\n"
    out = out + "Host: " + url.host_header + "\\r\\n"
    var has_user_agent = false
    var has_accept = false
    var has_accept_encoding = false
    for name in headers.keys() {
        let key = lower(trim(name))
        let value = trim(headers.get_or(name, ""))
        if contains(key, "\\r") || contains(key, "\\n") || contains(value, "\\r") ||
            contains(value, "\\n") {
            return Result::Err("https: header contains CR or LF")
        }
        if len(key) == 0 {
            return Result::Err("https: empty header name")
        }
        if key != "host" && key != "connection" && key != "content-length" &&
            key != "transfer-encoding" {
            out = out + key + ": " + value + "\\r\\n"
            if key == "user-agent" {
                has_user_agent = true
            }
            if key == "accept" {
                has_accept = true
            }
            if key == "accept-encoding" {
                has_accept_encoding = true
            }
        }
    }
    if !has_user_agent {
        out = out + "User-Agent: " + opts.user_agent + "\\r\\n"
    }
    if !has_accept {
        out = out + "Accept: */*\\r\\n"
    }
    if !has_accept_encoding {
        out = out + "Accept-Encoding: identity\\r\\n"
    }
    let body_length = len(c::bytes_from_string(body))
    if method == "POST" || body_length > 0 {
        out = out + "Content-Length: " + from_int(body_length) + "\\r\\n"
    }
    out = out + "Connection: close\\r\\n\\r\\n"
    out = out + body
    return Result::Ok(out)
}

fn https_read_response(
    conn: tc::TlsClientConnection,
    opts: HttpsOptions,
    start_ms: Int,
    sent_bytes: Int,
) -> Result<ClientResponse, String> {
    var buf: List<Int> = []
    var total_received = 0
    var head_parsed = false
    var status = 0
    var headers: Map<String, String> = Map::new()
    var header_end = 0
    var chunked = false
    var content_length = -1
    var body_bytes: List<Int> = []
    var body_done = false
    var peer_closed = false
    var chunk_state = 0
    var chunk_pos = 0
    var chunk_remaining = 0
    var chunk_done = false
    while !body_done {
        let elapsed = time::now_ms - start_ms
        if elapsed > opts.timeout_ms {
            let closed = tc::tls_client_close(conn)
            return Result::Err(
                "https: request timed out after " + from_int(opts.timeout_ms) + " ms",
            )
        }
        if !peer_closed {
            let rec_res = tc::tls_client_receive(conn)
            if rec_res.is_err() {
                let message = match rec_res {
                    Result::Ok(_) => "",
                    Result::Err(error) => error,
                }
                let closed = tc::tls_client_close(conn)
                if contains(lower(message), "timed out") {
                    return Result::Err(
                        "https: request timed out after " + from_int(opts.timeout_ms) + " ms",
                    )
                }
                return Result::Err("https: TLS receive failed: " + message)
            }
            let chunk = match rec_res {
                Result::Ok(value) => value,
                Result::Err(_) => [],
            }
            if len(chunk) > 0 {
                total_received = total_received + len(chunk)
                var j = 0
                while j < len(chunk) {
                    push(buf, chunk[j])
                    j = j + 1
                }
            } else if tc::tls_client_peer_closed(conn) {
                peer_closed = true
            }
            if len(buf) > opts.max_response_bytes * 2 + 131072 {
                let closed = tc::tls_client_close(conn)
                return Result::Err(
                    "https: response too large (limit " + from_int(opts.max_response_bytes) +
                        " bytes)",
                )
            }
        }
        if !head_parsed {
            let sep = https_find_header_end(buf)
            if sep >= 0 {
                if sep > https_max_header_bytes() {
                    let closed = tc::tls_client_close(conn)
                    return Result::Err("https: response headers too large")
                }
                let head_res = https_bytes_to_text(buf, 0, sep)
                if head_res.is_err() {
                    let message = match head_res {
                        Result::Ok(_) => "",
                        Result::Err(error) => error,
                    }
                    let closed = tc::tls_client_close(conn)
                    return Result::Err(message)
                }
                let head_text = match head_res {
                    Result::Ok(value) => value,
                    Result::Err(_) => "",
                }
                let parsed_res = https_parse_head(head_text)
                if parsed_res.is_err() {
                    let message = match parsed_res {
                        Result::Ok(_) => "",
                        Result::Err(error) => error,
                    }
                    let closed = tc::tls_client_close(conn)
                    return Result::Err(message)
                }
                let head = match parsed_res {
                    Result::Ok(value) => value,
                    Result::Err(_) => HttpsHead { status: 0, headers: empty_headers() },
                }
                status = head.status
                headers = head.headers
                header_end = sep + 4
                head_parsed = true
                if contains(lower(headers.get_or("transfer-encoding", "")), "chunked") {
                    chunked = true
                    chunk_pos = header_end
                } else if headers.contains("content-length") {
                    let cl_text = trim(headers.get_or("content-length", ""))
                    let cl_res = parse_int(cl_text)
                    if cl_res.is_err() {
                        let closed = tc::tls_client_close(conn)
                        return Result::Err("https: bad content-length header \`" + cl_text + "\`")
                    }
                    content_length = match cl_res {
                        Result::Ok(value) => value,
                        Result::Err(_) => -1,
                    }
                    if content_length < 0 {
                        let closed = tc::tls_client_close(conn)
                        return Result::Err("https: bad content-length header \`" + cl_text + "\`")
                    }
                    if content_length > opts.max_response_bytes {
                        let closed = tc::tls_client_close(conn)
                        return Result::Err(
                            "https: response too large (Content-Length " + from_int(content_length) +
                                " exceeds limit " +
                                from_int(opts.max_response_bytes) +
                                " bytes)",
                        )
                    }
                    if content_length == 0 {
                        body_done = true
                    }
                }
            }
        }
        if head_parsed && !body_done {
            if chunked {
                var progress = true
                while progress && !chunk_done {
                    if chunk_state == 0 {
                        let line_end = https_find_crlf(buf, chunk_pos)
                        if line_end < 0 {
                            progress = false
                        } else {
                            let size_res = https_bytes_to_text(buf, chunk_pos, line_end)
                            if size_res.is_err() {
                                let message = match size_res {
                                    Result::Ok(_) => "",
                                    Result::Err(error) => error,
                                }
                                let closed = tc::tls_client_close(conn)
                                return Result::Err(message)
                            }
                            let size_text = match size_res {
                                Result::Ok(value) => value,
                                Result::Err(_) => "",
                            }
                            let hex_res = https_parse_hex_size(size_text)
                            if hex_res.is_err() {
                                let message = match hex_res {
                                    Result::Ok(_) => "",
                                    Result::Err(error) => error,
                                }
                                let closed = tc::tls_client_close(conn)
                                return Result::Err(message)
                            }
                            let size = match hex_res {
                                Result::Ok(value) => value,
                                Result::Err(_) => 0,
                            }
                            chunk_pos = line_end + 2
                            if size == 0 {
                                chunk_state = 4
                            } else {
                                if len(body_bytes) + size > opts.max_response_bytes {
                                    let closed = tc::tls_client_close(conn)
                                    return Result::Err(
                                        "https: response too large (chunked body exceeds limit " +
                                            from_int(opts.max_response_bytes) +
                                            " bytes)",
                                    )
                                }
                                chunk_remaining = size
                                chunk_state = 1
                            }
                        }
                    } else if chunk_state == 1 {
                        let available = len(buf) - chunk_pos
                        if available <= 0 {
                            progress = false
                        } else {
                            var take = chunk_remaining
                            if available < take {
                                take = available
                            }
                            var k = 0
                            while k < take {
                                push(body_bytes, buf[chunk_pos + k])
                                k = k + 1
                            }
                            chunk_pos = chunk_pos + take
                            chunk_remaining = chunk_remaining - take
                            if chunk_remaining == 0 {
                                chunk_state = 2
                            }
                        }
                    } else if chunk_state == 2 {
                        if len(buf) - chunk_pos < 2 {
                            progress = false
                        } else {
                            if buf[chunk_pos] != 13 || buf[chunk_pos + 1] != 10 {
                                let closed = tc::tls_client_close(conn)
                                return Result::Err(
                                    "https: malformed chunked response (missing CRLF after chunk data)",
                                )
                            }
                            chunk_pos = chunk_pos + 2
                            chunk_state = 0
                        }
                    } else if chunk_state == 4 {
                        let line_end = https_find_crlf(buf, chunk_pos)
                        if line_end < 0 {
                            progress = false
                        } else {
                            if line_end == chunk_pos {
                                chunk_pos = line_end + 2
                                chunk_done = true
                            } else {
                                chunk_pos = line_end + 2
                            }
                        }
                    }
                }
                if chunk_done {
                    body_done = true
                }
            } else if content_length >= 0 {
                let available = len(buf) - header_end
                if available >= content_length {
                    var k = 0
                    while k < content_length {
                        push(body_bytes, buf[header_end + k])
                        k = k + 1
                    }
                    body_done = true
                } else if peer_closed {
                    let closed = tc::tls_client_close(conn)
                    return Result::Err(
                        "https: response body ended early (got " + from_int(available) + " of " +
                            from_int(content_length) +
                            " bytes)",
                    )
                }
            } else {
                let available = len(buf) - header_end
                if available > opts.max_response_bytes {
                    let closed = tc::tls_client_close(conn)
                    return Result::Err(
                        "https: response too large (limit " + from_int(opts.max_response_bytes) +
                            " bytes)",
                    )
                }
                if peer_closed {
                    var k = 0
                    while k < available {
                        push(body_bytes, buf[header_end + k])
                        k = k + 1
                    }
                    body_done = true
                }
            }
        }
        if peer_closed && !body_done {
            if !head_parsed {
                let closed = tc::tls_client_close(conn)
                return Result::Err("https: connection closed before response headers")
            }
            if chunked && !chunk_done {
                let closed = tc::tls_client_close(conn)
                return Result::Err("https: connection closed before end of chunked response")
            }
            if content_length >= 0 {
                let available = len(buf) - header_end
                if available < content_length {
                    let closed = tc::tls_client_close(conn)
                    return Result::Err(
                        "https: response body ended early (got " + from_int(available) + " of " +
                            from_int(content_length) +
                            " bytes)",
                    )
                }
            }
        }
    }
    let elapsed_ms = time::now_ms - start_ms
    let body_res = https_bytes_to_text(body_bytes, 0, len(body_bytes))
    let closed = tc::tls_client_close(conn)
    if body_res.is_err() {
        let message = match body_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err(message)
    }
    let body = match body_res {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    return Result::Ok(
        ClientResponse {
            status: status,
            headers: headers,
            body: body,
            final_url: "",
            redirects: 0,
            cipher_suite: conn.cipher_suite,
            group: conn.group,
            cert_subject: conn.cert_subject,
            cert_issuer: conn.cert_issuer,
            chain_length: conn.chain_length,
            cert_sha256: conn.cert_sha256,
            spki_sha256: conn.spki_sha256,
            bytes_sent: sent_bytes,
            bytes_received: total_received,
            elapsed_ms: elapsed_ms,
        },
    )
}

fn https_single(
    url: HttpsUrl,
    method: String,
    headers: Map<String, String>,
    body: String,
    opts: HttpsOptions,
    trust_pem: String,
    start_ms: Int,
) -> Result<ClientResponse, String> {
    let tls_opts = tc::tls_client_options(
        url.host,
        url.port,
        url.host,
        trust_pem,
        [],
        time::now_secs,
        300,
        opts.timeout_ms,
    )
    let conn_res = tc::tls_client_connect(tls_opts)
    if conn_res.is_err() {
        let message = match conn_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        let low = lower(message)
        if contains(low, "timed out") || contains(low, "timeout") {
            return Result::Err(
                "https: request timed out after " + from_int(opts.timeout_ms) + " ms: " + message,
            )
        }
        return Result::Err("https: TLS failure: " + message)
    }
    let conn = match conn_res {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("https: TLS failure: " + message)?,
    }
    let pin_res = https_check_pin(conn, opts)
    if pin_res.is_err() {
        let message = match pin_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        let closed = tc::tls_client_close(conn)
        return Result::Err(message)
    }
    let req_res = https_build_request(method, url, headers, body, opts)
    if req_res.is_err() {
        let message = match req_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        let closed = tc::tls_client_close(conn)
        return Result::Err(message)
    }
    let request = match req_res {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    let sent_bytes = len(c::bytes_from_string(request))
    let send_res = tc::tls_client_send_text(conn, request)
    if send_res.is_err() {
        let message = match send_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        let closed = tc::tls_client_close(conn)
        return Result::Err("https: TLS send failed: " + message)
    }
    let resp_res = https_read_response(conn, opts, start_ms, sent_bytes)
    if resp_res.is_err() {
        let message = match resp_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err(message)
    }
    let resp = match resp_res {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err(message)?,
    }
    return Result::Ok(
        ClientResponse {
            status: resp.status,
            headers: resp.headers,
            body: resp.body,
            final_url: https_format_url(url),
            redirects: 0,
            cipher_suite: resp.cipher_suite,
            group: resp.group,
            cert_subject: resp.cert_subject,
            cert_issuer: resp.cert_issuer,
            chain_length: resp.chain_length,
            cert_sha256: resp.cert_sha256,
            spki_sha256: resp.spki_sha256,
            bytes_sent: resp.bytes_sent,
            bytes_received: resp.bytes_received,
            elapsed_ms: resp.elapsed_ms,
        },
    )
}

/// Make an HTTPS request. method is GET or POST. headers are lowercased on the
/// wire; Host, Content-Length, Connection and Transfer-Encoding are managed by
/// the client. trust_store is PEM text or a path; pass "" to get a clear empty
/// trust store error. Use https_get_default for the shipped CA bundle.
fn https_request(
    method: String,
    url_text: String,
    headers: Map<String, String>,
    body: String,
    opts: HttpsOptions,
) -> Result<ClientResponse, String> {
    let verb = upper(trim(method))
    if verb != "GET" && verb != "POST" {
        return Result::Err("https: only GET and POST are supported (got \`" + method + "\`)")
    }
    let body_size = len(c::bytes_from_string(body))
    if body_size > https_max_request_body() {
        return Result::Err(
            "https: request body too large (" + from_int(body_size) + " bytes; limit " +
                from_int(https_max_request_body()) +
                " bytes)",
        )
    }
    let valid_res = https_validate_options(opts)
    if valid_res.is_err() {
        let message = match valid_res {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err(message)
    }
    let trust_pem = https_resolve_trust(opts.trust_store)?
    let start_ms = time::now_ms
    var current_url = https_parse_url(url_text)?
    var current_method = verb
    var current_body = body
    var redirects = 0
    var done = false
    while !done {
        let single = https_single(
            current_url,
            current_method,
            headers,
            current_body,
            opts,
            trust_pem,
            start_ms,
        )?
        let is_redirect = single.status == 301 || single.status == 302 || single.status == 303 ||
            single.status == 307 ||
            single.status == 308
        if opts.follow_redirects && is_redirect && single.headers.contains("location") {
            if redirects >= opts.max_redirects {
                return Result::Err(
                    "https: too many redirects (limit " + from_int(opts.max_redirects) + ")",
                )
            }
            let location = single.headers.get_or("location", "")
            current_url = https_resolve_location(current_url, location)?
            redirects = redirects + 1
            if single.status == 301 || single.status == 302 || single.status == 303 {
                if current_method == "POST" {
                    current_method = "GET"
                    current_body = ""
                }
            }
        } else {
            done = true
            return Result::Ok(
                ClientResponse {
                    status: single.status,
                    headers: single.headers,
                    body: single.body,
                    final_url: https_format_url(current_url),
                    redirects: redirects,
                    cipher_suite: single.cipher_suite,
                    group: single.group,
                    cert_subject: single.cert_subject,
                    cert_issuer: single.cert_issuer,
                    chain_length: single.chain_length,
                    cert_sha256: single.cert_sha256,
                    spki_sha256: single.spki_sha256,
                    bytes_sent: single.bytes_sent,
                    bytes_received: single.bytes_received,
                    elapsed_ms: time::now_ms - start_ms,
                },
            )
        }
    }
    return Result::Err("https: request ended without a response")
}

/// GET with a caller-supplied trust store (PEM text or path).
fn https_get(url: String, trust_store: String) -> Result<ClientResponse, String> {
    let opts = https_options(trust_store)
    let headers: Map<String, String> = Map::new()
    return https_request("GET", url, headers, "", opts)
}

/// GET using the shipped CA bundle (or VELITH_CA_BUNDLE).
fn https_get_default(url: String) -> Result<ClientResponse, String> {
    let opts = https_options_default()?
    let headers: Map<String, String> = Map::new()
    return https_request("GET", url, headers, "", opts)
}

/// GET with a specific leaf SPKI or certificate SHA-256 pin on top of normal
/// trust and hostname verification.
fn https_get_pinned(
    url: String,
    trust_store: String,
    kind: String,
    sha256_hex: String,
) -> Result<ClientResponse, String> {
    let opts = https_with_pin(https_options(trust_store), kind, sha256_hex)
    let headers: Map<String, String> = Map::new()
    return https_request("GET", url, headers, "", opts)
}

fn https_get_default_pinned(
    url: String,
    kind: String,
    sha256_hex: String,
) -> Result<ClientResponse, String> {
    let opts = https_with_pin(https_options_default()?, kind, sha256_hex)
    let headers: Map<String, String> = Map::new()
    return https_request("GET", url, headers, "", opts)
}

/// POST with headers and body using a caller-supplied trust store.
fn https_post(
    url: String,
    headers: Map<String, String>,
    body: String,
    trust_store: String,
) -> Result<ClientResponse, String> {
    let opts = https_options_post(https_options(trust_store), headers, body)
    return https_request("POST", url, headers, body, opts)
}

fn https_post_default(
    url: String,
    headers: Map<String, String>,
    body: String,
) -> Result<ClientResponse, String> {
    let opts = https_options_post(https_options_default()?, headers, body)
    return https_request("POST", url, headers, body, opts)
}

// ---- HTTPS server (v0.42) ----
// TLS 1.3 over std/tls_server, then the same HTTP/1.1 request parsing and
// response serialization as the plain server. Native only. The server keeps
// the plain server's 64-connection cap and 5 s read timeout. The certificate
// and key are validated before the listener opens, so an unreadable cert, a
// bad key or a key/cert mismatch fails at startup with a clear Err.
/// Build an HTTPS server with the same route/serve shape as http::server.
/// Call \`.route(...)\` and \`.serve()\`.
fn https_server(host: String, port: Int, cert_path: String, key_path: String) -> HttpsServer {
    let routes: List<Route> = []
    let ws_routes: List<WsRoute> = []
    return HttpsServer {
        host: host,
        port: port,
        cert_path: cert_path,
        key_path: key_path,
        routes: routes,
        ws_routes: ws_routes,
        keep_alive: true,
    }
}

/// The old one-request-per-connection HTTPS server: each response sends
/// \`connection: close\` and the TLS connection is closed after the response.
fn https_server_once(host: String, port: Int, cert_path: String, key_path: String) -> HttpsServer {
    let routes: List<Route> = []
    let ws_routes: List<WsRoute> = []
    return HttpsServer {
        host: host,
        port: port,
        cert_path: cert_path,
        key_path: key_path,
        routes: routes,
        ws_routes: ws_routes,
        keep_alive: false,
    }
}

fn (s: HttpsServer) route(method: String, path: String, handler: fn(Request) -> Response) {
    push(s.routes, Route { method: upper(method), path: path, handler: handler })
}

fn (s: HttpsServer) ws(path: String, handler: fn(WsConn) -> Unit) {
    push(s.ws_routes, WsRoute { path: path, protocol: "", handler: handler })
}

fn (s: HttpsServer) ws_protocol(path: String, protocol: String, handler: fn(WsConn) -> Unit) {
    push(s.ws_routes, WsRoute { path: path, protocol: protocol, handler: handler })
}

fn (s: HttpsServer) dispatch(request: Request) -> Response {
    let routes = s.routes
    var path_matched = false
    var i = 0
    while i < len(routes) {
        let route = routes[i]
        if route.method == "*" && route.path == "*" {
            return route.handler(request)
        }
        if route.path == request.path {
            path_matched = true
            if route.method == request.method {
                return route.handler(request)
            }
        }
        i = i + 1
    }
    if path_matched {
        return error_response(405, "method not allowed")
    }
    return error_response(404, "not found")
}

fn https_find_client(conns: List<ts::TlsServerConnection>, fd: Int) -> Int {
    var i = 0
    while i < len(conns) {
        if conns[i].fd == fd {
            return i
        }
        i = i + 1
    }
    return -1
}

fn drop_https_client(
    conns: List<ts::TlsServerConnection>,
    buffers: List<String>,
    seen: List<Int>,
    index: Int,
) {
    let closed = ts::tls_server_close(conns[index])
    match closed {
        Result::Ok(_) => 0,
        Result::Err(_) => 0,
    }
    remove_at(conns, index)
    remove_at(buffers, index)
    remove_at(seen, index)
}

fn close_all_https_clients(
    conns: List<ts::TlsServerConnection>,
    buffers: List<String>,
    seen: List<Int>,
) {
    var i = 0
    while i < len(conns) {
        drop_https_client(conns, buffers, seen, 0)
        i = i + 1
    }
}

fn https_reply_and_drop(
    conns: List<ts::TlsServerConnection>,
    buffers: List<String>,
    seen: List<Int>,
    index: Int,
    resp: Response,
) {
    let payload = serialize_response(resp)
    let sent = ts::tls_server_send(conns[index], c::bytes_from_string(payload))
    if sent.is_err() {
        let message = match sent {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("https: response write failed: " + message)
    }
    drop_https_client(conns, buffers, seen, index)
}

fn https_handle_buffer(
    server: HttpsServer,
    hub: WsHub,
    conns: List<ts::TlsServerConnection>,
    buffers: List<String>,
    seen: List<Int>,
    idx: Int,
    updated: String,
) {
    let sep = index_of(updated, "\\r\\n\\r\\n")
    if sep < 0 {
        if len(updated) > 65536 {
            print("https: malformed request: request headers too large")
            https_reply_and_drop(
                conns,
                buffers,
                seen,
                idx,
                error_response(400, "request headers too large"),
            )
        }
        return
    }
    if sep > 65536 {
        print("https: malformed request: request headers too large")
        https_reply_and_drop(
            conns,
            buffers,
            seen,
            idx,
            error_response(400, "request headers too large"),
        )
        return
    }
    let head = slice(updated, 0, sep)
    let head_result = parse_head(head)
    if head_result.is_err() {
        let message = match head_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("https: malformed request: " + message)
        https_reply_and_drop(conns, buffers, seen, idx, error_response(400, message))
        return
    }
    let request = match head_result {
        Result::Ok(value) => value,
        Result::Err(_) => empty_request(),
    }
    let length_result = content_length(request.headers)
    if length_result.is_err() {
        let message = match length_result {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("https: malformed request: " + message)
        https_reply_and_drop(conns, buffers, seen, idx, error_response(400, message))
        return
    }
    let length = match length_result {
        Result::Ok(value) => value,
        Result::Err(_) => 0,
    }
    let body_start = sep + 4
    if len(updated) - body_start < length {
        if len(updated) > 1114112 {
            print("https: malformed request: request body too large")
            https_reply_and_drop(
                conns,
                buffers,
                seen,
                idx,
                error_response(400, "request body too large"),
            )
        }
        return
    }
    let body = slice(updated, body_start, body_start + length)
    let complete = Request {
        method: request.method,
        path: request.path,
        query: request.query,
        version: request.version,
        headers: request.headers,
        body: body,
    }
    var keep = false
    if server.keep_alive {
        keep = request_wants_keep_alive(complete)
    }
    let ws_outcome = ws_try_upgrade(
        server.ws_routes,
        hub,
        WsPeerTransport::Tls(conns[idx]),
        complete,
        "https",
    )
    if ws_outcome == 1 {
        remove_at(conns, idx)
        remove_at(buffers, idx)
        remove_at(seen, idx)
        return
    }
    if ws_outcome == 2 {
        drop_https_client(conns, buffers, seen, idx)
        return
    }
    let resp = server.dispatch(complete)
    let payload = serialize_response_mode(resp, keep, complete.method)
    let sent = ts::tls_server_send(conns[idx], c::bytes_from_string(payload))
    if sent.is_err() {
        let message = match sent {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        print("https: response write failed: " + message)
        drop_https_client(conns, buffers, seen, idx)
        return
    }
    if !keep {
        drop_https_client(conns, buffers, seen, idx)
        return
    }
    let rest = slice(updated, body_start + length, len(updated))
    if len(rest) > 65536 {
        print("https: malformed request: request headers too large")
        drop_https_client(conns, buffers, seen, idx)
        return
    }
    remove_at(buffers, idx)
    insert(buffers, idx, rest)
    remove_at(seen, idx)
    insert(seen, idx, time::now_ms)
}

/// Listen for HTTPS and answer requests in one thread with a poll loop, like
/// the plain server. Credentials are loaded and checked first. Each connection
/// completes a TLS 1.3 handshake (P-256 or Ed25519 certificate key), then
/// handles requests one after another with keep-alive by default (no
/// pipelining, \`Connection: close\` ends the connection, idle timeout 5 s).
/// \`https_server_once\` keeps the old one-request-per-connection path. At most
/// 64 clients are open; a client that sends nothing for 5 seconds is closed.
/// SIGINT or SIGTERM closes open connections and the listener.
fn (s: HttpsServer) serve() -> Result<Bool, String> {
    let creds = match ts::tls_server_load_credentials(s.cert_path, s.key_path) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err(message)?,
    }
    let listener = net::listen(s.host, s.port)?
    print("https server listening on " + s.host + ":" + from_int(s.port))
    let cap = max_open_connections()
    let read_timeout = connection_read_timeout_ms()
    let poll_wait = server_poll_ms()
    var conns: List<ts::TlsServerConnection> = []
    var buffers: List<String> = []
    var seen: List<Int> = []
    let hub = ws_hub_new()
    while true {
        if net::interrupted {
            print("https server shutting down on signal")
            close_all_https_clients(conns, buffers, seen)
            close_all_ws_clients(hub)
            close_stream(listener)
            return Result::Ok(true)
        }
        let now = time::now_ms
        var i = 0
        while i < len(conns) {
            if now - seen[i] >= read_timeout {
                drop_https_client(conns, buffers, seen, i)
            } else {
                i = i + 1
            }
        }
        ws_service(s.ws_routes, hub, "https")
        var wait_ms = poll_wait
        if len(hub.peers) > 0 {
            wait_ms = 20
        }
        var watch: List<Int> = [listener]
        var w = 0
        while w < len(conns) {
            push(watch, conns[w].fd)
            w = w + 1
        }
        var ww = 0
        while ww < len(hub.peers) {
            if !hub.peers[ww].closed[0] {
                push(watch, ws_transport_fd(hub.peers[ww].transport))
            }
            ww = ww + 1
        }
        let poll_result = net::poll(watch, wait_ms)
        if poll_result.is_err() {
            let message = match poll_result {
                Result::Ok(_) => "poll failed",
                Result::Err(error) => error,
            }
            close_all_https_clients(conns, buffers, seen)
            close_stream(listener)
            return Result::Err(message)
        }
        let ready = match poll_result {
            Result::Ok(list) => list,
            Result::Err(_) => watch,
        }
        var r = 0
        while r < len(ready) {
            let fd = ready[r]
            if fd == listener {
                let accepted = net::accept(listener)
                if accepted.is_err() {
                    let message = match accepted {
                        Result::Ok(_) => "accept failed",
                        Result::Err(error) => error,
                    }
                    close_all_https_clients(conns, buffers, seen)
                    close_stream(listener)
                    return Result::Err(message)
                }
                let stream = match accepted {
                    Result::Ok(value) => value,
                    Result::Err(_) => -1,
                }
                if stream >= 0 {
                    if len(conns) >= cap {
                        // Over the cap: no TLS handshake, close immediately.
                        close_stream(stream)
                    } else {
                        let timeout_result = net::set_timeout(stream, read_timeout)
                        if timeout_result.is_err() {
                            close_stream(stream)
                        } else {
                            let handshake = ts::tls_server_accept(stream, creds)
                            if handshake.is_ok() {
                                let conn = match handshake {
                                    Result::Ok(value) => value,
                                    Result::Err(_) => ts::tls_server_accept(stream, creds)?,
                                }
                                push(conns, conn)
                                push(buffers, "")
                                push(seen, time::now_ms)
                            }
                            // On handshake failure tls_server_accept already closed the socket.
                        }
                    }
                }
            } else {
                let ws_idx = ws_peer_by_fd(hub, fd)
                if ws_idx >= 0 {
                    let peer = hub.peers[ws_idx]
                    let ws_read = ws_transport_read(peer.transport, 8192)
                    if ws_read.is_err() {
                        http_set_bool(peer.closed, 0, true)
                    } else {
                        let chunk = match ws_read {
                            Result::Ok(value) => value,
                            Result::Err(_) => [],
                        }
                        if len(chunk) == 0 {
                            http_set_bool(peer.closed, 0, true)
                        } else {
                            ws_handle_chunk(s.ws_routes, hub, fd, chunk, "https")
                        }
                    }
                } else {
                    let idx = https_find_client(conns, fd)
                    if idx >= 0 {
                        let chunk_result = ts::tls_server_read(conns[idx])
                        if chunk_result.is_err() {
                            drop_https_client(conns, buffers, seen, idx)
                        } else {
                            let chunk = match chunk_result {
                                Result::Ok(value) => value,
                                Result::Err(_) => [],
                            }
                            if len(chunk) == 0 {
                                drop_https_client(conns, buffers, seen, idx)
                            } else {
                                let updated = buffers[idx] + tls::ascii_to_string(chunk)
                                remove_at(buffers, idx)
                                insert(buffers, idx, updated)
                                remove_at(seen, idx)
                                insert(seen, idx, time::now_ms)
                                https_handle_buffer(s, hub, conns, buffers, seen, idx, updated)
                            }
                        }
                    }
                }
            }
            r = r + 1
        }
        ws_flush(s.ws_routes, hub, "https")
    }
    return Result::Ok(true)
}

/// Convenience: serve every method/path on 127.0.0.1 with one handler.
/// \`https_serve(port, cert_path, key_path, handler)\`.
fn https_serve(
    port: Int,
    cert_path: String,
    key_path: String,
    handler: fn(Request) -> Response,
) -> Result<Bool, String> {
    return https_serve_on("127.0.0.1", port, cert_path, key_path, handler)
}

fn https_serve_on(
    host: String,
    port: Int,
    cert_path: String,
    key_path: String,
    handler: fn(Request) -> Response,
) -> Result<Bool, String> {
    let s = https_server(host, port, cert_path, key_path)
    push(s.routes, Route { method: "*", path: "*", handler: handler })
    return s.serve()
}
`,json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
// Works on C and Wasm. See docs/spec/14-cli-packages-and-native-stdlib.md.
import std::text

enum Json {
    Null,
    Bool(Bool),
    Number(Float),
    String(String),
    Array(List<Json>),
    Object(List<JsonField>),
}

struct JsonField {
    key: String,
    value: Json,
}

fn invalid(msg: String) {
    assert(false, "invalid JSON: " + msg)
}

fn bad_call(msg: String) {
    assert(false, msg)
}

fn fail_object() -> Json {
    bad_call("json::set: value is not an object")
    return Json::Null
}

fn fail_array_set() -> Json {
    bad_call("json::set_index: value is not an array")
    return Json::Null
}

fn fail_array_push() -> Json {
    bad_call("json::array_push: value is not an array")
    return Json::Null
}

fn fail_string() -> String {
    bad_call("json::as_string: value is not a string")
    return ""
}

fn fail_bool() -> Bool {
    bad_call("json::as_bool: value is not a bool")
    return false
}

fn fail_number() -> Float {
    bad_call("json::as_number: value is not a number")
    return 0.0
}

fn set_pos(st: List<Int>, value: Int) {
    remove_at(st, 0)
    insert(st, 0, value)
}

fn is_ws_byte(c: Int) -> Bool {
    return c == 32 || c == 9 || c == 10 || c == 13
}

fn is_digit_byte(c: Int) -> Bool {
    return c >= 48 && c <= 57
}

fn is_hex_byte(c: Int) -> Bool {
    return c >= 48 && c <= 57 || c >= 97 && c <= 102 || c >= 65 && c <= 70
}

fn hex_byte_value(c: Int) -> Int {
    if c >= 48 && c <= 57 {
        return c - 48
    }
    if c >= 97 && c <= 102 {
        return c - 97 + 10
    }
    return c - 65 + 10
}

fn skip_ws(s: String, n: Int, st: List<Int>) {
    var i = st[0]
    while i < n && is_ws_byte(byte_at(s, i)) {
        i = i + 1
    }
    set_pos(st, i)
}

fn parse_hex4(s: String, n: Int, at: Int) -> Result<Int, String> {
    if at + 4 > n {
        return Result::Err("short \\\\u escape at byte " + from_int(at))
    }
    var value = 0
    var i = 0
    while i < 4 {
        let c = byte_at(s, at + i)
        if !is_hex_byte(c) {
            return Result::Err("bad hex digit in \\\\u escape at byte " + from_int(at + i))
        }
        value = value * 16 + hex_byte_value(c)
        i = i + 1
    }
    return Result::Ok(value)
}

fn parse_escape(s: String, n: Int, st: List<Int>) -> Result<String, String> {
    // The caller consumed the backslash and put st at the escape letter.
    if st[0] >= n {
        return Result::Err("unterminated escape in string")
    }
    let esc = byte_at(s, st[0])
    set_pos(st, st[0] + 1)
    if esc == 34 {
        return Result::Ok("\\"")
    }
    if esc == 92 {
        return Result::Ok("\\\\")
    }
    if esc == 47 {
        return Result::Ok("/")
    }
    if esc == 98 {
        return Result::Ok(from_codepoint(8))
    }
    if esc == 102 {
        return Result::Ok(from_codepoint(12))
    }
    if esc == 110 {
        return Result::Ok("\\n")
    }
    if esc == 114 {
        return Result::Ok("\\r")
    }
    if esc == 116 {
        return Result::Ok("\\t")
    }
    if esc == 117 {
        var code = parse_hex4(s, n, st[0])?
        set_pos(st, st[0] + 4)
        if code >= 55296 && code <= 56319 {
            if st[0] + 2 > n || byte_at(s, st[0]) != 92 || byte_at(s, st[0] + 1) != 117 {
                return Result::Err(
                    "high surrogate must be followed by a low surrogate at byte " + from_int(st[0]),
                )
            }
            let low = parse_hex4(s, n, st[0] + 2)?
            if low < 56320 || low > 57343 {
                return Result::Err("bad low surrogate in \\\\u escape at byte " + from_int(st[0] + 2))
            }
            set_pos(st, st[0] + 6)
            code = 65536 + (code - 55296) * 1024 + (low - 56320)
        } else if code >= 56320 && code <= 57343 {
            return Result::Err("lone low surrogate in \\\\u escape at byte " + from_int(st[0]))
        }
        let ch = from_codepoint(code)
        if len(ch) == 0 {
            return Result::Err("bad Unicode code point in \\\\u escape at byte " + from_int(st[0]))
        }
        return Result::Ok(ch)
    }
    let shown = char_at(s, st[0] - 1)
    return Result::Err("unknown string escape \\\\" + shown + " at byte " + from_int(st[0] - 1))
}

fn parse_string(s: String, n: Int, st: List<Int>) -> Result<String, String> {
    // Caller saw the opening quote at st[0]; consume it.
    set_pos(st, st[0] + 1)
    let out = text::Builder { parts: [] }
    var i = st[0]
    var run = i
    while i < n {
        let c = byte_at(s, i)
        if c == 34 {
            if i > run {
                out.push(slice(s, run, i))
            }
            set_pos(st, i + 1)
            return Result::Ok(out.to_string())
        }
        if c == 92 {
            if i > run {
                out.push(slice(s, run, i))
            }
            set_pos(st, i + 1)
            let piece = parse_escape(s, n, st)?
            out.push(piece)
            i = st[0]
            run = i
        } else {
            i = i + 1
        }
    }
    return Result::Err("unterminated string")
}

fn parse_literal(
    s: String,
    n: Int,
    st: List<Int>,
    word: String,
    kind: Int,
) -> Result<Json, String> {
    let end = st[0] + len(word)
    if end > n || slice(s, st[0], end) != word {
        return Result::Err("expected \`" + word + "\` at byte " + from_int(st[0]))
    }
    set_pos(st, end)
    if kind == 0 {
        return Result::Ok(Json::Bool(true))
    }
    if kind == 1 {
        return Result::Ok(Json::Bool(false))
    }
    return Result::Ok(Json::Null)
}

fn parse_number(s: String, n: Int, st: List<Int>) -> Result<Json, String> {
    let start = st[0]
    var i = start
    if i < n && byte_at(s, i) == 45 {
        i = i + 1
    }
    if i >= n || !is_digit_byte(byte_at(s, i)) {
        return Result::Err("expected digits in number at byte " + from_int(start))
    }
    let first_digit = i
    while i < n && is_digit_byte(byte_at(s, i)) {
        i = i + 1
    }
    if i - first_digit > 1 && byte_at(s, first_digit) == 48 {
        return Result::Err("number cannot have a leading zero at byte " + from_int(start))
    }
    if i < n && byte_at(s, i) == 46 {
        i = i + 1
        var frac = 0
        while i < n && is_digit_byte(byte_at(s, i)) {
            frac = frac + 1
            i = i + 1
        }
        if frac == 0 {
            return Result::Err("expected digits after decimal point at byte " + from_int(i))
        }
    }
    if i < n && (byte_at(s, i) == 101 || byte_at(s, i) == 69) {
        i = i + 1
        if i < n && (byte_at(s, i) == 43 || byte_at(s, i) == 45) {
            i = i + 1
        }
        var exp_digits = 0
        while i < n && is_digit_byte(byte_at(s, i)) {
            exp_digits = exp_digits + 1
            i = i + 1
        }
        if exp_digits == 0 {
            return Result::Err("expected digits in exponent at byte " + from_int(i))
        }
    }
    let token = text::Builder { parts: [] }
    token.push(slice(s, start, i))
    set_pos(st, i)
    let value = parse_float(token.to_string())?
    return Result::Ok(Json::Number(value))
}

fn parse_array(s: String, n: Int, st: List<Int>) -> Result<Json, String> {
    set_pos(st, st[0] + 1)
    let items: List<Json> = []
    skip_ws(s, n, st)
    if st[0] < n && byte_at(s, st[0]) == 93 {
        set_pos(st, st[0] + 1)
        return Result::Ok(Json::Array(items))
    }
    while true {
        skip_ws(s, n, st)
        if st[0] >= n {
            return Result::Err("unterminated array")
        }
        if byte_at(s, st[0]) == 93 {
            return Result::Err("trailing comma in array at byte " + from_int(st[0]))
        }
        push(items, parse_value(s, n, st)?)
        skip_ws(s, n, st)
        if st[0] >= n {
            return Result::Err("unterminated array")
        }
        let c = byte_at(s, st[0])
        if c == 44 {
            set_pos(st, st[0] + 1)
        } else if c == 93 {
            set_pos(st, st[0] + 1)
            return Result::Ok(Json::Array(items))
        } else {
            return Result::Err("expected \`,\` or \`]\` in array at byte " + from_int(st[0]))
        }
    }
    return Result::Ok(Json::Array(items))
}

fn parse_object(s: String, n: Int, st: List<Int>) -> Result<Json, String> {
    set_pos(st, st[0] + 1)
    let fields: List<JsonField> = []
    skip_ws(s, n, st)
    if st[0] < n && byte_at(s, st[0]) == 125 {
        set_pos(st, st[0] + 1)
        return Result::Ok(Json::Object(fields))
    }
    while true {
        skip_ws(s, n, st)
        if st[0] >= n {
            return Result::Err("unterminated object")
        }
        if byte_at(s, st[0]) != 34 {
            return Result::Err("expected a string key at byte " + from_int(st[0]))
        }
        let key = parse_string(s, n, st)?
        skip_ws(s, n, st)
        if st[0] >= n || byte_at(s, st[0]) != 58 {
            return Result::Err("expected \`:\` after object key at byte " + from_int(st[0]))
        }
        set_pos(st, st[0] + 1)
        skip_ws(s, n, st)
        let value = parse_value(s, n, st)?
        push(fields, JsonField { key: key, value: value })
        skip_ws(s, n, st)
        if st[0] >= n {
            return Result::Err("unterminated object")
        }
        let c = byte_at(s, st[0])
        if c == 44 {
            set_pos(st, st[0] + 1)
        } else if c == 125 {
            set_pos(st, st[0] + 1)
            return Result::Ok(Json::Object(fields))
        } else {
            return Result::Err("expected \`,\` or \`\\}\` in object at byte " + from_int(st[0]))
        }
    }
    return Result::Ok(Json::Object(fields))
}

fn parse_value(s: String, n: Int, st: List<Int>) -> Result<Json, String> {
    skip_ws(s, n, st)
    if st[0] >= n {
        return Result::Err("unexpected end of input")
    }
    let c = byte_at(s, st[0])
    if c == 123 {
        return parse_object(s, n, st)
    }
    if c == 91 {
        return parse_array(s, n, st)
    }
    if c == 34 {
        return Result::Ok(Json::String(parse_string(s, n, st)?))
    }
    if c == 116 {
        return parse_literal(s, n, st, "true", 0)
    }
    if c == 102 {
        return parse_literal(s, n, st, "false", 1)
    }
    if c == 110 {
        return parse_literal(s, n, st, "null", 2)
    }
    if c == 45 || is_digit_byte(c) {
        return parse_number(s, n, st)
    }
    let shown = char_at(s, st[0])
    return Result::Err("unexpected character \`" + shown + "\` at byte " + from_int(st[0]))
}

fn hex_digit(n: Int) -> String {
    let digits = "0123456789abcdef"
    return char_at(digits, n)
}

fn write_control_escape(out: text::Builder, c: Int) {
    if c == 9 {
        out.push("\\\\t")
    } else if c == 10 {
        out.push("\\\\n")
    } else if c == 13 {
        out.push("\\\\r")
    } else if c == 8 {
        out.push("\\\\b")
    } else if c == 12 {
        out.push("\\\\f")
    } else {
        out.push("\\\\u00")
        out.push_char(hex_digit(c / 16))
        out.push_char(hex_digit(c % 16))
    }
}

fn write_quoted(s: String, out: text::Builder) {
    out.push("\\"")
    let n = len(s)
    var i = 0
    var run = 0
    while i < n {
        let c = byte_at(s, i)
        if c == 34 || c == 92 || c < 32 {
            if i > run {
                out.push(slice(s, run, i))
            }
            if c == 34 {
                out.push("\\\\\\"")
            } else if c == 92 {
                out.push("\\\\\\\\")
            } else {
                write_control_escape(out, c)
            }
            i = i + 1
            run = i
        } else {
            i = i + 1
        }
    }
    if run < n {
        out.push(slice(s, run, n))
    }
    out.push("\\"")
}

fn write_array(xs: List<Json>, out: text::Builder) {
    out.push("[")
    var i = 0
    while i < len(xs) {
        if i > 0 {
            out.push(",")
        }
        write_value(xs[i], out)
        i = i + 1
    }
    out.push("]")
}

fn write_object(fields: List<JsonField>, out: text::Builder) {
    out.push("\\{")
    var i = 0
    while i < len(fields) {
        if i > 0 {
            out.push(",")
        }
        let f = fields[i]
        write_quoted(f.key, out)
        out.push(":")
        write_value(f.value, out)
        i = i + 1
    }
    out.push("\\}")
}

fn bool_text(value: Bool) -> String {
    if value {
        return "true"
    }
    return "false"
}

fn write_value(value: Json, out: text::Builder) {
    match value {
        Json::Null => out.push("null"),
        Json::Bool(v) => out.push(bool_text(v)),
        Json::Number(v) => out.push(from_float(v)),
        Json::String(v) => write_quoted(v, out),
        Json::Array(xs) => write_array(xs, out),
        Json::Object(fields) => write_object(fields, out),
    }
}

fn serialize(value: Json) -> String {
    let out = text::Builder { parts: [] }
    write_value(value, out)
    return out.to_string()
}

fn parse_text(source: String) -> Result<Json, String> {
    let st: List<Int> = [0]
    let n = len(source)
    skip_ws(source, n, st)
    if st[0] >= n {
        return Result::Err("unexpected end of input")
    }
    let value = parse_value(source, n, st)?
    skip_ws(source, n, st)
    if st[0] < n {
        return Result::Err("unexpected text after value at byte " + from_int(st[0]))
    }
    return Result::Ok(value)
}

// Kept for compatibility: parse() always took JSON text, not a path.
fn parse(text: String) -> Result<Json, String> {
    return parse_text(text)
}

fn get_obj(fields: List<JsonField>, key: String) -> Json {
    var i = 0
    while i < len(fields) {
        if fields[i].key == key {
            return fields[i].value
        }
        i = i + 1
    }
    return Json::Null
}

fn get(value: Json, key: String) -> Json {
    return match value {
        Json::Object(fields) => get_obj(fields, key),
        Json::Bool(other) => Json::Null,
        Json::Number(other) => Json::Null,
        Json::String(other) => Json::Null,
        Json::Array(other) => Json::Null,
        Json::Null => Json::Null,
    }
}

fn get_index(value: Json, index: Int) -> Json {
    return match value {
        Json::Array(xs) => get_array(xs, index),
        Json::Bool(other) => Json::Null,
        Json::Number(other) => Json::Null,
        Json::String(other) => Json::Null,
        Json::Object(other) => Json::Null,
        Json::Null => Json::Null,
    }
}

fn get_array(xs: List<Json>, index: Int) -> Json {
    if index < 0 || index >= len(xs) {
        return Json::Null
    }
    return xs[index]
}

fn set_obj(fields: List<JsonField>, key: String, value: Json) -> Json {
    let out: List<JsonField> = []
    var replaced = false
    var i = 0
    while i < len(fields) {
        let f = fields[i]
        if f.key == key {
            push(out, JsonField { key: key, value: value })
            replaced = true
        } else {
            push(out, f)
        }
        i = i + 1
    }
    if !replaced {
        push(out, JsonField { key: key, value: value })
    }
    return Json::Object(out)
}

fn set(value: Json, key: String, newValue: Json) -> Json {
    return match value {
        Json::Object(fields) => set_obj(fields, key, newValue),
        Json::Null => Json::Object([JsonField { key: key, value: newValue }]),
        Json::Bool(other) => fail_object(),
        Json::Number(other) => fail_object(),
        Json::String(other) => fail_object(),
        Json::Array(other) => fail_object(),
    }
}

fn set_index_list(xs: List<Json>, index: Int, value: Json) -> Json {
    if index < 0 || index >= len(xs) {
        bad_call(
            "json::set_index: index " + from_int(index) + " is out of range (length " +
                from_int(len(xs)) +
                ")",
        )
        return Json::Null
    }
    let out: List<Json> = []
    var i = 0
    while i < len(xs) {
        if i == index {
            push(out, value)
        } else {
            push(out, xs[i])
        }
        i = i + 1
    }
    return Json::Array(out)
}

fn set_index(value: Json, index: Int, newValue: Json) -> Json {
    return match value {
        Json::Array(xs) => set_index_list(xs, index, newValue),
        Json::Bool(other) => fail_array_set(),
        Json::Number(other) => fail_array_set(),
        Json::String(other) => fail_array_set(),
        Json::Object(other) => fail_array_set(),
        Json::Null => fail_array_set(),
    }
}

fn array_push_list(xs: List<Json>, item: Json) -> Json {
    let out: List<Json> = []
    for x in xs {
        push(out, x)
    }
    push(out, item)
    return Json::Array(out)
}

fn array_push(value: Json, item: Json) -> Json {
    return match value {
        Json::Array(xs) => array_push_list(xs, item),
        Json::Bool(other) => fail_array_push(),
        Json::Number(other) => fail_array_push(),
        Json::String(other) => fail_array_push(),
        Json::Object(other) => fail_array_push(),
        Json::Null => fail_array_push(),
    }
}

fn length(value: Json) -> Int {
    return match value {
        Json::Array(xs) => len(xs),
        Json::Object(fields) => len(fields),
        Json::Bool(other) => 0,
        Json::Number(other) => 0,
        Json::String(other) => 0,
        Json::Null => 0,
    }
}

fn null_value() -> Json {
    return Json::Null
}

fn boolean(value: Bool) -> Json {
    return Json::Bool(value)
}

fn number(value: Float) -> Json {
    return Json::Number(value)
}

fn integer(value: Int) -> Json {
    return Json::Number(float(value))
}

fn string(value: String) -> Json {
    return Json::String(value)
}

fn object() -> Json {
    return Json::Object([])
}

fn array() -> Json {
    return Json::Array([])
}

fn as_string(value: Json) -> String {
    return match value {
        Json::String(s) => s,
        Json::Bool(other) => fail_string(),
        Json::Number(other) => fail_string(),
        Json::Array(other) => fail_string(),
        Json::Object(other) => fail_string(),
        Json::Null => fail_string(),
    }
}

fn as_bool(value: Json) -> Bool {
    return match value {
        Json::Bool(b) => b,
        Json::Number(other) => fail_bool(),
        Json::String(other) => fail_bool(),
        Json::Array(other) => fail_bool(),
        Json::Object(other) => fail_bool(),
        Json::Null => fail_bool(),
    }
}

fn as_number(value: Json) -> Float {
    return match value {
        Json::Number(n) => n,
        Json::Bool(other) => fail_number(),
        Json::String(other) => fail_number(),
        Json::Array(other) => fail_number(),
        Json::Object(other) => fail_number(),
        Json::Null => fail_number(),
    }
}

fn as_int(value: Json) -> Int {
    return int(as_number(value))
}
`,json_file:`// Native-only file helper for std::json (v0.23).
// std::json is pure text and works on C and Wasm. This module reads a file with
// std::io, so importing it is native-only; browser programs use json.parse_text.
import std::io as io
import std::json as json

fn read_text(path: String) -> Result<String, String> {
    return io::read_file(path)
}

fn parse_file(path: String) -> Result<json::Json, String> {
    let text = io::read_file(path)?
    return json::parse_text(text)
}
`,net:`// std/net: TCP sockets (v0.33, readiness poll in v0.34). Native builds only.
// The low-level calls connect, connect_timeout, listen, accept, read, write,
// write_all, set_timeout, poll and close are provided by the compiler and
// runtime. poll(fds, timeout_ms) returns the descriptors that are readable.
// This file adds a small SocketAddr type and address helpers in pure Velith.
struct SocketAddr {
    host: String,
    port: Int,
}

// Address from a host and a numeric port.
fn socket_addr(host: String, port: Int) -> SocketAddr {
    return SocketAddr { host: host, port: port }
}

// Parse "host:port". IPv6 literals with colons are not supported.
fn parse_addr(text: String) -> Result<SocketAddr, String> {
    let trimmed = trim(text)
    let parts = split(trimmed, ":")
    if len(parts) != 2 {
        return Result::Err("socket address must look like host:port")
    }
    let host = trim(parts[0])
    let port_text = trim(parts[1])
    if len(host) == 0 {
        return Result::Err("socket address needs a host")
    }
    if len(port_text) == 0 {
        return Result::Err("socket address needs a port")
    }
    let parsed = parse_int(port_text)
    let port = match parsed {
        Result::Ok(value) => value,
        Result::Err(_) => 0,
    }
    if port < 1 || port > 65535 {
        return Result::Err("bad port \`" + port_text + "\`: expected a number from 1 to 65535")
    }
    return Result::Ok(SocketAddr { host: host, port: port })
}

fn (addr: SocketAddr) text() -> String {
    return addr.host + ":" + from_int(addr.port)
}
`,nn:`// Velith standard library: a small linear layer, MSE loss and SGD update (v0.9).
// Built on the tensor module. See docs/spec/11-tensors.md and D-0031.
import tensor

struct Linear {
    weight: tensor::Tensor,
}

// Deterministic LCG step for weight initialization. The seed is also the
// parameter id used by autodiff, so each layer needs a different seed.
fn linear(in_dim: Int, out_dim: Int, seed: Int) -> Linear {
    if in_dim <= 0 {
        assert(false, "nn linear: input dimension must be positive, got " + str(in_dim))
    }
    if out_dim <= 0 {
        assert(false, "nn linear: output dimension must be positive, got " + str(out_dim))
    }
    if seed <= 0 {
        assert(false, "nn linear: seed must be positive, got " + str(seed))
    }
    let rows = in_dim + 1
    let count = rows * out_dim
    var data: List<Float> = []
    var state = seed * 7919 + 17
    var i = 0
    while i < count {
        state = state * 1103515245 + 12345
        state = state % 2147483647
        if state < 0 {
            state = state + 2147483647
        }
        let r = float(state) / 2147483647.0 - 0.5
        push(data, r)
        i = i + 1
    }
    let w = tensor::variable(data, [rows, out_dim], seed)
    return Linear { weight: w }
}

// x has shape [batch, in_dim]. The last row of the weight is the bias, so the
// input gets a column of 1.0 at the end and forward is one matmul.
fn forward(layer: Linear, x: tensor::Tensor) -> tensor::Tensor {
    if len(x.shape) != 2 {
        assert(
            false,
            "nn forward: input must have shape [batch, in_dim], got " + tensor::shape_text(x.shape),
        )
    }
    if len(layer.weight.shape) != 2 {
        assert(
            false,
            "nn forward: weight must have shape [in_dim + 1, out_dim], got " +
                tensor::shape_text(layer.weight.shape),
        )
    }
    let in_dim = x.shape[1]
    let rows = layer.weight.shape[0]
    if rows != in_dim + 1 {
        assert(
            false,
            "nn forward: input shape " + tensor::shape_text(x.shape) +
                " does not match weight shape " +
                tensor::shape_text(layer.weight.shape),
        )
    }
    let aug = tensor::augment(x)
    return tensor::matmul(aug, layer.weight)
}

fn mse(pred: tensor::Tensor, target: tensor::Tensor) -> tensor::Tensor {
    let diff = tensor::sub(pred, target)
    let sq = tensor::mul(diff, diff)
    return tensor::mean(sq)
}

fn sgd_one(param: tensor::Tensor, grad: tensor::Tensor, lr: Float) -> tensor::Tensor {
    if len(param.shape) != len(grad.shape) || !tensor::shape_equal(param.shape, grad.shape) {
        assert(
            false,
            "nn sgd: parameter shape " + tensor::shape_text(param.shape) +
                " does not match gradient shape " +
                tensor::shape_text(grad.shape),
        )
    }
    if len(param.data) != len(grad.data) {
        assert(
            false,
            "nn sgd: parameter has " + str(len(param.data)) + " elements but gradient has " +
                str(len(grad.data)),
        )
    }
    var data: List<Float> = []
    var i = 0
    while i < len(param.data) {
        push(data, param.data[i] - lr * grad.data[i])
        i = i + 1
    }
    return tensor::variable(data, param.shape, param.tag)
}

fn sgd(
    params: List<tensor::Tensor>,
    grads: List<tensor::Tensor>,
    lr: Float,
) -> List<tensor::Tensor> {
    if len(params) != len(grads) {
        assert(
            false,
            "nn sgd: got " + str(len(params)) + " parameters and " + str(len(grads)) + " gradients",
        )
    }
    var out: List<tensor::Tensor> = []
    var i = 0
    while i < len(params) {
        push(out, sgd_one(params[i], grads[i], lr))
        i = i + 1
    }
    return out
}

// Copy the values of a tensor for display.
fn predict(pred: tensor::Tensor) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(pred.data) {
        push(out, pred.data[i])
        i = i + 1
    }
    return out
}
`,sig:`// Velith standard library: public-key signature verification (v0.38).
//
// Pure Velith on C and Wasm. No network calls, no certificate parsing and no
// trust store. This module verifies signatures; it does not sign.
//
//   - Ed25519 (RFC 8032 section 5.1.7)
//   - ECDSA over P-256 (secp256r1) with SHA-256, DER or fixed r||s signatures
//   - P-256 ECDH key agreement and public-key derivation
//   - RSA-PSS with SHA-256 (MGF1-SHA-256, salt length 32)
//   - RSASSA-PKCS1-v1_5 with SHA-256
//   - TLS 1.3 SignatureScheme dispatch for the five schemes in v0.38
//
// Big integers are little-endian lists of 16-bit limbs. Modular multiplication
// uses Montgomery multiplication, which works because every modulus here is odd.
// Correctness comes first; speed is not yet optimized.
import std::crypto as c

// ---- small helpers ----
fn sig_set_at(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn sig_copy(xs: List<Int>) -> List<Int> {
    return c::list_copy(xs)
}

fn sig_zero_list(n: Int) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < n {
        push(out, 0)
        i = i + 1
    }
    return out
}

fn sig_bit_pow2(n: Int) -> Int {
    var v = 1
    var i = 0
    while i < n {
        v = v * 2
        i = i + 1
    }
    return v
}

fn sig_low8(x: Int) -> Int {
    return x % 256
}

// ---- unsigned big integers: little-endian base 2^16 limbs ----
fn bi_limb(a: List<Int>, i: Int) -> Int {
    if i < 0 || i >= len(a) {
        return 0
    }
    return a[i] % 65536
}

fn bi_trim(a: List<Int>) -> List<Int> {
    var out = sig_copy(a)
    while len(out) > 0 && out[len(out) - 1] == 0 {
        remove_at(out, len(out) - 1)
    }
    return out
}

fn bi_eff_len(a: List<Int>) -> Int {
    var n = len(a)
    while n > 0 && a[n - 1] == 0 {
        n = n - 1
    }
    return n
}

fn bi_from_int(v: Int) -> List<Int> {
    if v <= 0 {
        return []
    }
    return bi_trim([v % 65536, v / 65536])
}

fn bi_from_bytes_be(bytes: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = len(bytes)
    while i > 0 {
        var v = bytes[i - 1] % 256
        if i >= 2 {
            v = v + bytes[i - 2] % 256 * 256
        }
        push(out, v)
        i = i - 2
    }
    return bi_trim(out)
}

fn bi_from_bytes_le(bytes: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i + 1 < len(bytes) {
        push(out, bytes[i] % 256 + bytes[i + 1] % 256 * 256)
        i = i + 2
    }
    if i < len(bytes) {
        push(out, bytes[i] % 256)
    }
    return bi_trim(out)
}

fn bi_to_bytes_be(a: List<Int>, length: Int) -> List<Int> {
    var le: List<Int> = []
    var i = 0
    while i < len(a) {
        let v = a[i] % 65536
        push(le, v % 256)
        push(le, v / 256)
        i = i + 1
    }
    var out: List<Int> = []
    var j = length - 1
    while j >= 0 {
        if j < len(le) {
            push(out, le[j])
        } else {
            push(out, 0)
        }
        j = j - 1
    }
    return out
}

fn bi_to_bytes_le(a: List<Int>, length: Int) -> List<Int> {
    var le: List<Int> = []
    var i = 0
    while i < len(a) {
        let v = a[i] % 65536
        push(le, v % 256)
        push(le, v / 256)
        i = i + 1
    }
    var out: List<Int> = []
    var j = 0
    while j < length {
        if j < len(le) {
            push(out, le[j])
        } else {
            push(out, 0)
        }
        j = j + 1
    }
    return out
}

fn bi_from_hex_be(text: String) -> List<Int> {
    let bytes = c::hex_decode(text).unwrap()
    return bi_from_bytes_be(bytes)
}

fn bi_from_hex_le(text: String) -> List<Int> {
    let bytes = c::hex_decode(text).unwrap()
    return bi_from_bytes_le(bytes)
}

fn bi_cmp(a: List<Int>, b: List<Int>) -> Int {
    let la = bi_eff_len(a)
    let lb = bi_eff_len(b)
    if la < lb {
        return -1
    }
    if la > lb {
        return 1
    }
    var i = la - 1
    while i >= 0 {
        let av = a[i] % 65536
        let bv = b[i] % 65536
        if av < bv {
            return -1
        }
        if av > bv {
            return 1
        }
        i = i - 1
    }
    return 0
}

fn bi_is_zero(a: List<Int>) -> Bool {
    return bi_eff_len(a) == 0
}

fn bi_add(a: List<Int>, b: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var carry = 0
    var i = 0
    while i < len(a) || i < len(b) || carry > 0 {
        let cur = bi_limb(a, i) + bi_limb(b, i) + carry
        push(out, cur % 65536)
        carry = cur / 65536
        i = i + 1
    }
    return bi_trim(out)
}

fn bi_sub(a: List<Int>, b: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var borrow = 0
    var i = 0
    while i < len(a) {
        var d = bi_limb(a, i) - bi_limb(b, i) - borrow
        if d < 0 {
            d = d + 65536
            borrow = 1
        } else {
            borrow = 0
        }
        push(out, d)
        i = i + 1
    }
    return bi_trim(out)
}

fn bi_div_small(a: List<Int>, d: Int) -> List<Int> {
    var q_be: List<Int> = []
    var rem = 0
    var i = len(a) - 1
    while i >= 0 {
        let cur = rem * 65536 + bi_limb(a, i)
        push(q_be, cur / d)
        rem = cur % d
        i = i - 1
    }
    var q: List<Int> = []
    var j = len(q_be) - 1
    while j >= 0 {
        push(q, q_be[j])
        j = j - 1
    }
    return bi_trim(q)
}

fn bi_bit_len(a: List<Int>) -> Int {
    let n = bi_eff_len(a)
    if n == 0 {
        return 0
    }
    var bits = (n - 1) * 16
    var top = a[n - 1] % 65536
    while top > 0 {
        bits = bits + 1
        top = top / 2
    }
    return bits
}

fn bi_bit(a: List<Int>, i: Int) -> Int {
    if i < 0 {
        return 0
    }
    let limb = i / 16
    if limb >= len(a) {
        return 0
    }
    return bi_limb(a, limb) / sig_bit_pow2(i % 16) % 2
}

fn bi_reduce_mod(x: List<Int>, m: List<Int>) -> List<Int> {
    var r: List<Int> = []
    var i = bi_bit_len(x) - 1
    while i >= 0 {
        r = bi_add(r, r)
        if bi_bit(x, i) == 1 {
            r = bi_add(r, [1])
        }
        if bi_cmp(r, m) >= 0 {
            r = bi_sub(r, m)
        }
        i = i - 1
    }
    return r
}

fn bi_public_limbs_to_hex(a: List<Int>, length: Int) -> String {
    return c::hex_encode(bi_to_bytes_be(a, length))
}

// ---- Montgomery arithmetic for odd moduli ----
struct Mont {
    m: List<Int>,
    n: Int,
    n0inv: Int,
    r2: List<Int>,
    one: List<Int>,
}

fn mont_new(modulus: List<Int>) -> Mont {
    let m = bi_trim(modulus)
    let n = len(m)
    let m0 = m[0] % 65536
    var inv = 1
    var it = 0
    while it < 4 {
        var t = (2 - m0 * inv % 65536) % 65536
        if t < 0 {
            t = t + 65536
        }
        inv = inv * t % 65536
        it = it + 1
    }
    let n0inv = (65536 - inv) % 65536
    var x: List<Int> = [1]
    var k = 0
    let half = 16 * n
    let steps = 32 * n
    var one: List<Int> = []
    while k < steps {
        x = bi_add(x, x)
        if bi_cmp(x, m) >= 0 {
            x = bi_sub(x, m)
        }
        if k == half - 1 {
            one = sig_copy(x)
        }
        k = k + 1
    }
    return Mont { m: m, n: n, n0inv: n0inv, r2: x, one: one }
}

fn mont_mul(ctx: Mont, a: List<Int>, b: List<Int>) -> List<Int> {
    let m = ctx.m
    let n = ctx.n
    var t = sig_zero_list(n + 2)
    var outer = 0
    while outer < n {
        let ai = bi_limb(a, outer)
        var nt: List<Int> = []
        var carry = 0
        var j = 0
        while j < n {
            let cur = bi_limb(t, j) + ai * bi_limb(b, j) + carry
            push(nt, cur % 65536)
            carry = cur / 65536
            j = j + 1
        }
        var cur = bi_limb(t, n) + carry
        push(nt, cur % 65536)
        carry = cur / 65536
        push(nt, bi_limb(t, n + 1) + carry)
        t = nt
        let mcoef = bi_limb(t, 0) * ctx.n0inv % 65536
        var nt2: List<Int> = []
        var c2 = (bi_limb(t, 0) + mcoef * bi_limb(m, 0)) / 65536
        var j2 = 1
        while j2 < n {
            let cur2 = bi_limb(t, j2) + mcoef * bi_limb(m, j2) + c2
            push(nt2, cur2 % 65536)
            c2 = cur2 / 65536
            j2 = j2 + 1
        }
        let curn = bi_limb(t, n) + c2
        push(nt2, curn % 65536)
        c2 = curn / 65536
        push(nt2, bi_limb(t, n + 1) + c2)
        t = nt2
        outer = outer + 1
    }
    var res = bi_trim(t)
    if bi_cmp(res, m) >= 0 {
        res = bi_sub(res, m)
    }
    return res
}

fn mont_to(ctx: Mont, a: List<Int>) -> List<Int> {
    return mont_mul(ctx, a, ctx.r2)
}

fn mont_from(ctx: Mont, a: List<Int>) -> List<Int> {
    return mont_mul(ctx, a, [1])
}

fn mont_pow(ctx: Mont, base_m: List<Int>, exp: List<Int>) -> List<Int> {
    var res = ctx.one
    var i = bi_bit_len(exp) - 1
    while i >= 0 {
        res = mont_mul(ctx, res, res)
        if bi_bit(exp, i) == 1 {
            res = mont_mul(ctx, res, base_m)
        }
        i = i - 1
    }
    return res
}

fn mont_inv(ctx: Mont, a: List<Int>) -> List<Int> {
    let exp = bi_sub(ctx.m, bi_from_int(2))
    return mont_pow(ctx, a, exp)
}

fn f_add(ctx: Mont, a: List<Int>, b: List<Int>) -> List<Int> {
    var r = bi_add(a, b)
    if bi_cmp(r, ctx.m) >= 0 {
        r = bi_sub(r, ctx.m)
    }
    return r
}

fn f_sub(ctx: Mont, a: List<Int>, b: List<Int>) -> List<Int> {
    if bi_cmp(a, b) >= 0 {
        return bi_sub(a, b)
    }
    return bi_sub(bi_add(a, ctx.m), b)
}

fn f_mul(ctx: Mont, a: List<Int>, b: List<Int>) -> List<Int> {
    return mont_mul(ctx, a, b)
}

fn f_small(ctx: Mont, v: Int) -> List<Int> {
    return mont_to(ctx, bi_from_int(v))
}

// ---- Ed25519 (RFC 8032 section 5.1.7) ----
struct EdCtx {
    p: Mont,
    l: Mont,
    d_m: List<Int>,
    two_d_m: List<Int>,
    sqrt_m1_m: List<Int>,
    two_m: List<Int>,
    base: List<Int>,
}

struct EdPoint {
    x: List<Int>,
    y: List<Int>,
    z: List<Int>,
    t: List<Int>,
}

fn ed_p_bytes() -> List<Int> {
    return bi_from_hex_le("edffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f")
}

fn ed_l_bytes() -> List<Int> {
    return bi_from_hex_le("edd3f55c1a631258d69cf7a2def9de1400000000000000000000000000000010")
}

fn ed_ctx_new() -> EdCtx {
    let p_bi = ed_p_bytes()
    let p = mont_new(p_bi)
    let l = mont_new(ed_l_bytes())
    let d = mont_to(
        p,
        bi_from_hex_le("a3785913ca4deb75abd841414d0a700098e879777940c78c73fe6f2bee6c0352"),
    )
    let two_d = mont_to(
        p,
        bi_from_hex_le("59f1b226949bd6eb56b183829a14e00030d1f3eef2808e19e7fcdf56dcd90624"),
    )
    let sqrt_m1 = mont_to(
        p,
        bi_from_hex_le("b0a00e4a271beec478e42fad0618432fa7d7fb3d99004d2b0bdfc14f8024832b"),
    )
    return EdCtx {
        p: p,
        l: l,
        d_m: d,
        two_d_m: two_d,
        sqrt_m1_m: sqrt_m1,
        two_m: f_small(p, 2),
        base: c::hex_decode("5866666666666666666666666666666666666666666666666666666666666666").unwrap(),
    }
}

fn ed_identity(ctx: EdCtx) -> EdPoint {
    return EdPoint { x: [], y: ctx.p.one, z: ctx.p.one, t: [] }
}

fn ed_double(ctx: EdCtx, p: EdPoint) -> EdPoint {
    let pctx = ctx.p
    let a = f_mul(pctx, p.x, p.x)
    let b = f_mul(pctx, p.y, p.y)
    let c = f_mul(pctx, ctx.two_m, f_mul(pctx, p.z, p.z))
    let d = f_sub(pctx, [], a)
    let xy = f_add(pctx, p.x, p.y)
    let e = f_sub(pctx, f_sub(pctx, f_mul(pctx, xy, xy), a), b)
    let g = f_add(pctx, d, b)
    let f = f_sub(pctx, g, c)
    let h = f_sub(pctx, d, b)
    return EdPoint {
        x: f_mul(pctx, e, f),
        y: f_mul(pctx, g, h),
        z: f_mul(pctx, f, g),
        t: f_mul(pctx, e, h),
    }
}

fn ed_add(ctx: EdCtx, p: EdPoint, q: EdPoint) -> EdPoint {
    let pctx = ctx.p
    let a = f_mul(pctx, f_sub(pctx, p.y, p.x), f_sub(pctx, q.y, q.x))
    let b = f_mul(pctx, f_add(pctx, p.y, p.x), f_add(pctx, q.y, q.x))
    let cc = f_mul(pctx, f_mul(pctx, p.t, ctx.two_d_m), q.t)
    let d = f_mul(pctx, ctx.two_m, f_mul(pctx, p.z, q.z))
    let e = f_sub(pctx, b, a)
    let f = f_sub(pctx, d, cc)
    let g = f_add(pctx, d, cc)
    let h = f_add(pctx, b, a)
    return EdPoint {
        x: f_mul(pctx, e, f),
        y: f_mul(pctx, g, h),
        z: f_mul(pctx, f, g),
        t: f_mul(pctx, e, h),
    }
}

fn ed_neg(ctx: EdCtx, p: EdPoint) -> EdPoint {
    return EdPoint { x: f_sub(ctx.p, [], p.x), y: p.y, z: p.z, t: f_sub(ctx.p, [], p.t) }
}

fn ed_decode(ctx: EdCtx, bytes: List<Int>, label: String) -> Result<EdPoint, String> {
    if len(bytes) != 32 {
        return Result::Err("sig: ed25519 " + label + " must be 32 bytes")
    }
    let sign = bytes[31] / 128
    var yb = sig_copy(bytes)
    sig_set_at(yb, 31, bytes[31] % 128)
    let y = bi_from_bytes_le(yb)
    if bi_cmp(y, ctx.p.m) >= 0 {
        return Result::Err("sig: ed25519 " + label + " is not canonical")
    }
    let pctx = ctx.p
    let ym = mont_to(pctx, y)
    let y2 = f_mul(pctx, ym, ym)
    let u = f_sub(pctx, y2, pctx.one)
    let v = f_add(pctx, f_mul(pctx, ctx.d_m, y2), pctx.one)
    let x2 = f_mul(pctx, u, mont_inv(pctx, v))
    let exp = bi_div_small(bi_add(pctx.m, bi_from_int(3)), 8)
    var x = mont_pow(pctx, x2, exp)
    if bi_cmp(f_mul(pctx, x, x), x2) != 0 {
        x = f_mul(pctx, x, ctx.sqrt_m1_m)
        if bi_cmp(f_mul(pctx, x, x), x2) != 0 {
            return Result::Err("sig: ed25519 " + label + " is not on curve")
        }
    }
    let x_can = mont_from(pctx, x)
    let x_odd = bi_limb(x_can, 0) % 2
    if bi_is_zero(x_can) {
        if sign == 1 {
            return Result::Err("sig: ed25519 " + label + " has invalid sign")
        }
    } else if x_odd != sign {
        x = f_sub(pctx, [], x)
    }
    return Result::Ok(EdPoint { x: x, y: ym, z: pctx.one, t: f_mul(pctx, x, ym) })
}

fn ed_encode(ctx: EdCtx, p: EdPoint) -> List<Int> {
    let pctx = ctx.p
    let zinv = mont_inv(pctx, p.z)
    let x = mont_from(pctx, f_mul(pctx, p.x, zinv))
    let y = mont_from(pctx, f_mul(pctx, p.y, zinv))
    let xb = bi_to_bytes_le(x, 32)
    var yb = bi_to_bytes_le(y, 32)
    if bi_limb(xb, 0) % 2 == 1 {
        sig_set_at(yb, 31, yb[31] + 128)
    }
    return yb
}

fn ed_is_small_order(ctx: EdCtx, p: EdPoint) -> Bool {
    let q = ed_double(ctx, ed_double(ctx, ed_double(ctx, p)))
    return bi_is_zero(q.x) && bi_cmp(q.y, q.z) == 0
}

fn ed_double_scalar(ctx: EdCtx, s1: List<Int>, p1: EdPoint, s2: List<Int>, p2: EdPoint) -> EdPoint {
    let psum = ed_add(ctx, p1, p2)
    var r = ed_identity(ctx)
    var bl = bi_bit_len(s1)
    if bi_bit_len(s2) > bl {
        bl = bi_bit_len(s2)
    }
    var i = bl - 1
    while i >= 0 {
        r = ed_double(ctx, r)
        let b1 = bi_bit(s1, i)
        let b2 = bi_bit(s2, i)
        if b1 == 1 && b2 == 1 {
            r = ed_add(ctx, r, psum)
        } else if b1 == 1 {
            r = ed_add(ctx, r, p1)
        } else if b2 == 1 {
            r = ed_add(ctx, r, p2)
        }
        i = i - 1
    }
    return r
}

/// Verify an Ed25519 signature (RFC 8032 section 5.1.7). Returns Ok(false) for a
/// well-formed signature that does not verify, and Err for malformed input,
/// non-canonical encodings, points off the curve, S out of range or a small-order
/// public key.
fn ed25519_verify(
    public_key: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if len(public_key) != 32 {
        return Result::Err("sig: ed25519 public key must be 32 bytes")
    }
    if len(signature) != 64 {
        return Result::Err("sig: ed25519 signature must be 64 bytes")
    }
    let ctx = ed_ctx_new()
    let a = ed_decode(ctx, public_key, "public key")?
    if ed_is_small_order(ctx, a) {
        return Result::Err("sig: ed25519 public key has small order")
    }
    var rbytes: List<Int> = []
    var sbytes: List<Int> = []
    var i = 0
    while i < 32 {
        push(rbytes, signature[i])
        push(sbytes, signature[i + 32])
        i = i + 1
    }
    let r_point = ed_decode(ctx, rbytes, "signature R")?
    if ed_is_small_order(ctx, r_point) {
        return Result::Err("sig: ed25519 signature R has small order")
    }
    let s = bi_from_bytes_le(sbytes)
    if bi_cmp(s, ctx.l.m) >= 0 {
        return Result::Err("sig: ed25519 signature S is out of range")
    }
    var hinput: List<Int> = []
    i = 0
    while i < 32 {
        push(hinput, rbytes[i])
        i = i + 1
    }
    i = 0
    while i < 32 {
        push(hinput, public_key[i])
        i = i + 1
    }
    i = 0
    while i < len(message) {
        push(hinput, message[i] % 256)
        i = i + 1
    }
    let k = bi_reduce_mod(bi_from_bytes_le(c::sha512(hinput)), ctx.l.m)
    let base = ed_decode(ctx, ctx.base, "base point")?
    let neg_a = ed_neg(ctx, a)
    let rcalc = ed_double_scalar(ctx, s, base, k, neg_a)
    let enc = ed_encode(ctx, rcalc)
    var same = true
    i = 0
    while i < 32 {
        if enc[i] != rbytes[i] {
            same = false
        }
        i = i + 1
    }
    return Result::Ok(same)
}

// ---- P-256 (secp256r1): ECDH and ECDSA over SHA-256 ----
struct P256Ctx {
    p: Mont,
    n: Mont,
    b_m: List<Int>,
    three_m: List<Int>,
    two_m: List<Int>,
    eight_m: List<Int>,
    gx: List<Int>,
    gy: List<Int>,
}

struct P256FieldPoint {
    x: List<Int>,
    y: List<Int>,
    z: List<Int>,
}

struct P256Affine {
    x: List<Int>,
    y: List<Int>,
    inf: Bool,
}

fn p256_p_hex() -> String {
    return "ffffffff00000001000000000000000000000000ffffffffffffffffffffffff"
}

fn p256_n_hex() -> String {
    return "ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"
}

fn p256_ctx_new() -> P256Ctx {
    let p_bi = bi_from_hex_be(p256_p_hex())
    let p = mont_new(p_bi)
    let n = mont_new(bi_from_hex_be(p256_n_hex()))
    let b = bi_from_hex_be("5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b")
    return P256Ctx {
        p: p,
        n: n,
        b_m: mont_to(p, b),
        three_m: f_small(p, 3),
        two_m: f_small(p, 2),
        eight_m: f_small(p, 8),
        gx: bi_from_hex_be("6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
        gy: bi_from_hex_be("4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"),
    }
}

fn p256_inf() -> P256FieldPoint {
    return P256FieldPoint { x: [], y: [], z: [] }
}

fn p256_is_inf(p: P256FieldPoint) -> Bool {
    return bi_is_zero(p.z)
}

fn p256_make(ctx: P256Ctx, x: List<Int>, y: List<Int>) -> P256FieldPoint {
    return P256FieldPoint { x: mont_to(ctx.p, x), y: mont_to(ctx.p, y), z: ctx.p.one }
}

fn p256_double(ctx: P256Ctx, p: P256FieldPoint) -> P256FieldPoint {
    if p256_is_inf(p) || bi_is_zero(p.y) {
        return p256_inf()
    }
    let f = ctx.p
    let delta = f_mul(f, p.z, p.z)
    let gamma = f_mul(f, p.y, p.y)
    let beta = f_mul(f, p.x, gamma)
    let alpha = f_mul(f, ctx.three_m, f_mul(f, f_sub(f, p.x, delta), f_add(f, p.x, delta)))
    let two_beta = f_add(f, beta, beta)
    let four_beta = f_add(f, two_beta, two_beta)
    let eight_beta = f_add(f, four_beta, four_beta)
    let x3 = f_sub(f, f_mul(f, alpha, alpha), eight_beta)
    let yz = f_add(f, p.y, p.z)
    let z3 = f_sub(f, f_sub(f, f_mul(f, yz, yz), gamma), delta)
    let g2 = f_mul(f, gamma, gamma)
    let g2_2 = f_add(f, g2, g2)
    let g2_4 = f_add(f, g2_2, g2_2)
    let g2_8 = f_add(f, g2_4, g2_4)
    let y3 = f_sub(f, f_mul(f, alpha, f_sub(f, four_beta, x3)), g2_8)
    return P256FieldPoint { x: x3, y: y3, z: z3 }
}

fn p256_add(ctx: P256Ctx, p: P256FieldPoint, q: P256FieldPoint) -> P256FieldPoint {
    if p256_is_inf(p) {
        return q
    }
    if p256_is_inf(q) {
        return p
    }
    let f = ctx.p
    let z1z1 = f_mul(f, p.z, p.z)
    let z2z2 = f_mul(f, q.z, q.z)
    let u1 = f_mul(f, p.x, z2z2)
    let u2 = f_mul(f, q.x, z1z1)
    let s1 = f_mul(f, f_mul(f, p.y, q.z), z2z2)
    let s2 = f_mul(f, f_mul(f, q.y, p.z), z1z1)
    let h = f_sub(f, u2, u1)
    let r = f_sub(f, s2, s1)
    if bi_is_zero(h) {
        if bi_is_zero(r) {
            return p256_double(ctx, p)
        }
        return p256_inf()
    }
    let hh = f_mul(f, h, h)
    let hhh = f_mul(f, h, hh)
    let v = f_mul(f, u1, hh)
    let x3 = f_sub(f, f_sub(f, f_mul(f, r, r), hhh), f_add(f, v, v))
    let y3 = f_sub(f, f_mul(f, r, f_sub(f, v, x3)), f_mul(f, s1, hhh))
    let z3 = f_mul(f, f_mul(f, p.z, q.z), h)
    return P256FieldPoint { x: x3, y: y3, z: z3 }
}

fn p256_scalar_mul(ctx: P256Ctx, scalar_be: List<Int>, point: P256FieldPoint) -> P256FieldPoint {
    var r = p256_inf()
    var i = 0
    while i < 256 {
        r = p256_double(ctx, r)
        let bit = scalar_be[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        if bit == 1 {
            r = p256_add(ctx, r, point)
        }
        i = i + 1
    }
    return r
}

fn p256_double_scalar(
    ctx: P256Ctx,
    k1: List<Int>,
    p1: P256FieldPoint,
    k2: List<Int>,
    p2: P256FieldPoint,
) -> P256FieldPoint {
    let psum = p256_add(ctx, p1, p2)
    var r = p256_inf()
    var i = 0
    while i < 256 {
        r = p256_double(ctx, r)
        let b1 = k1[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        let b2 = k2[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        if b1 == 1 && b2 == 1 {
            r = p256_add(ctx, r, psum)
        } else if b1 == 1 {
            r = p256_add(ctx, r, p1)
        } else if b2 == 1 {
            r = p256_add(ctx, r, p2)
        }
        i = i + 1
    }
    return r
}

fn p256_affine_from_jac(ctx: P256Ctx, p: P256FieldPoint) -> P256Affine {
    if p256_is_inf(p) || bi_is_zero(p.z) {
        return P256Affine { x: [], y: [], inf: true }
    }
    let f = ctx.p
    let zinv = mont_inv(f, p.z)
    let zinv2 = f_mul(f, zinv, zinv)
    let zinv3 = f_mul(f, zinv2, zinv)
    let x = mont_from(f, f_mul(f, p.x, zinv2))
    let y = mont_from(f, f_mul(f, p.y, zinv3))
    return P256Affine { x: x, y: y, inf: false }
}

fn p256_on_curve(ctx: P256Ctx, x: List<Int>, y: List<Int>) -> Bool {
    let f = ctx.p
    let xm = mont_to(f, x)
    let ym = mont_to(f, y)
    let lhs = f_mul(f, ym, ym)
    let x2 = f_mul(f, xm, xm)
    let x3 = f_mul(f, x2, xm)
    let rhs = f_add(f, f_sub(f, x3, f_mul(f, ctx.three_m, xm)), ctx.b_m)
    return bi_cmp(lhs, rhs) == 0
}

fn p256_decode_public(ctx: P256Ctx, public_key: List<Int>) -> Result<P256FieldPoint, String> {
    if len(public_key) != 65 {
        return Result::Err("sig: P-256 public key must be 65 bytes (uncompressed)")
    }
    if public_key[0] != 4 {
        return Result::Err("sig: P-256 public key must be uncompressed (0x04)")
    }
    var xb: List<Int> = []
    var yb: List<Int> = []
    var i = 0
    while i < 32 {
        push(xb, public_key[1 + i])
        push(yb, public_key[33 + i])
        i = i + 1
    }
    let x = bi_from_bytes_be(xb)
    let y = bi_from_bytes_be(yb)
    if bi_cmp(x, ctx.p.m) >= 0 || bi_cmp(y, ctx.p.m) >= 0 {
        return Result::Err("sig: P-256 point coordinates out of range")
    }
    if !p256_on_curve(ctx, x, y) {
        return Result::Err("sig: P-256 point is not on curve")
    }
    return Result::Ok(p256_make(ctx, x, y))
}

fn p256_encode_point(a: P256Affine) -> List<Int> {
    var out: List<Int> = [4]
    var xb = bi_to_bytes_be(a.x, 32)
    var yb = bi_to_bytes_be(a.y, 32)
    var i = 0
    while i < 32 {
        push(out, xb[i])
        i = i + 1
    }
    i = 0
    while i < 32 {
        push(out, yb[i])
        i = i + 1
    }
    return out
}

fn p256_check_private(private_key: List<Int>, order: List<Int>) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("sig: P-256 private key must be 32 bytes")
    }
    let d = bi_from_bytes_be(private_key)
    if bi_is_zero(d) || bi_cmp(d, order) >= 0 {
        return Result::Err("sig: P-256 private key out of range")
    }
    return Result::Ok(d)
}

/// P-256 public key derivation: private scalar (32 bytes) -> 0x04 || x || y (65 bytes).
fn p256_public_key_from_private(private_key: List<Int>) -> Result<List<Int>, String> {
    let ctx = p256_ctx_new()
    let d = p256_check_private(private_key, ctx.n.m)?
    let g = p256_make(ctx, ctx.gx, ctx.gy)
    let r = p256_affine_from_jac(ctx, p256_scalar_mul(ctx, private_key, g))
    if r.inf {
        return Result::Err("sig: P-256 public key is the point at infinity")
    }
    return Result::Ok(p256_encode_point(r))
}

/// P-256 ECDH: returns the 32-byte x coordinate of d * peer_public. Rejects a
/// malformed, off-curve, out-of-range or infinite peer point.
fn p256_ecdh(private_key: List<Int>, peer_public: List<Int>) -> Result<List<Int>, String> {
    let ctx = p256_ctx_new()
    let d = p256_check_private(private_key, ctx.n.m)?
    let q = p256_decode_public(ctx, peer_public)?
    let r = p256_affine_from_jac(ctx, p256_scalar_mul(ctx, private_key, q))
    if r.inf || bi_is_zero(r.x) {
        return Result::Err("sig: P-256 ECDH produced the point at infinity")
    }
    return Result::Ok(bi_to_bytes_be(r.x, 32))
}

struct DerValue {
    value: List<Int>,
    next: Int,
}

fn ecdsa_parse_der_int(sig: List<Int>, start: Int, total: Int) -> Result<DerValue, String> {
    if start >= total || sig[start] != 2 {
        return Result::Err("sig: invalid DER signature (expected INTEGER)")
    }
    let lp = start + 1
    if lp >= total {
        return Result::Err("sig: invalid DER signature (truncated INTEGER length)")
    }
    let l = sig[lp]
    if l == 0 {
        return Result::Err("sig: invalid DER signature (zero-length INTEGER)")
    }
    if l >= 128 {
        return Result::Err("sig: invalid DER signature (long form INTEGER length)")
    }
    if lp + 1 + l > total {
        return Result::Err("sig: invalid DER signature (truncated INTEGER)")
    }
    let data_start = lp + 1
    let first = sig[data_start]
    if first >= 128 {
        return Result::Err("sig: invalid DER signature (negative INTEGER)")
    }
    if l > 1 && first == 0 && sig[data_start + 1] < 128 {
        return Result::Err("sig: invalid DER signature (non-minimal INTEGER)")
    }
    if l > 33 {
        return Result::Err("sig: invalid DER signature (INTEGER too long for P-256)")
    }
    var real_start = data_start
    if l > 1 && first == 0 {
        real_start = data_start + 1
    }
    var bytes: List<Int> = []
    var i = real_start
    while i < data_start + l {
        push(bytes, sig[i])
        i = i + 1
    }
    return Result::Ok(DerValue { value: bi_from_bytes_be(bytes), next: data_start + l })
}

fn ecdsa_parse_der(sig: List<Int>) -> Result<List<Int>, String> {
    let total = len(sig)
    if total < 8 {
        return Result::Err("sig: invalid DER signature (too short)")
    }
    if sig[0] != 48 {
        return Result::Err("sig: invalid DER signature (missing SEQUENCE)")
    }
    let l = sig[1]
    if l >= 128 {
        return Result::Err("sig: invalid DER signature (long form SEQUENCE length)")
    }
    if total != 2 + l {
        return Result::Err("sig: invalid DER signature (length mismatch)")
    }
    let rv = ecdsa_parse_der_int(sig, 2, total)?
    let sv = ecdsa_parse_der_int(sig, rv.next, total)?
    if sv.next != total {
        return Result::Err("sig: invalid DER signature (trailing bytes)")
    }
    var out: List<Int> = []
    var out: List<Int> = []
    // Pack r and s as fixed 32-byte big-endian values; the caller checks the
    // P-256 order range.
    let rb = bi_to_bytes_be(rv.value, 32)
    let sb = bi_to_bytes_be(sv.value, 32)
    var i = 0
    while i < 32 {
        push(out, rb[i])
        i = i + 1
    }
    i = 0
    while i < 32 {
        push(out, sb[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn ecdsa_decode_rs(signature: List<Int>) -> Result<List<Int>, String> {
    if len(signature) == 64 {
        if len(signature) >= 8 && signature[0] == 48 {
            let der = ecdsa_parse_der(signature)
            if match der {
                Result::Ok(_) => true,
                Result::Err(_) => false,
            } {
                return der
            }
        }
        var out: List<Int> = []
        var i = 0
        while i < 64 {
            push(out, signature[i])
            i = i + 1
        }
        return Result::Ok(out)
    }
    if len(signature) >= 2 && signature[0] == 48 {
        return ecdsa_parse_der(signature)
    }
    if len(signature) < 8 {
        return Result::Err("sig: invalid DER signature (too short)")
    }
    return Result::Err("sig: invalid DER signature (missing SEQUENCE)")
}

fn ecdsa_p256_verify_digest(
    public_key: List<Int>,
    digest: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if len(digest) != 32 {
        return Result::Err("sig: ECDSA digest must be 32 bytes (SHA-256)")
    }
    let ctx = p256_ctx_new()
    let q = p256_decode_public(ctx, public_key)?
    let rs = ecdsa_decode_rs(signature)?
    var rb: List<Int> = []
    var sb: List<Int> = []
    var i = 0
    while i < 32 {
        push(rb, rs[i])
        push(sb, rs[i + 32])
        i = i + 1
    }
    let r = bi_from_bytes_be(rb)
    let s = bi_from_bytes_be(sb)
    let order = ctx.n.m
    if bi_is_zero(r) || bi_cmp(r, order) >= 0 {
        return Result::Err("sig: ECDSA r out of range")
    }
    if bi_is_zero(s) || bi_cmp(s, order) >= 0 {
        return Result::Err("sig: ECDSA s out of range")
    }
    let nctx = ctx.n
    let z = bi_reduce_mod(bi_from_bytes_be(digest), order)
    let sm = mont_to(nctx, s)
    let wm = mont_inv(nctx, sm)
    let u1 = mont_from(nctx, f_mul(nctx, mont_to(nctx, z), wm))
    let u2 = mont_from(nctx, f_mul(nctx, mont_to(nctx, r), wm))
    let u1b = bi_to_bytes_be(u1, 32)
    let u2b = bi_to_bytes_be(u2, 32)
    let g = p256_make(ctx, ctx.gx, ctx.gy)
    let rp = p256_double_scalar(ctx, u1b, g, u2b, q)
    let aff = p256_affine_from_jac(ctx, rp)
    if aff.inf {
        return Result::Ok(false)
    }
    var x = aff.x
    while bi_cmp(x, order) >= 0 {
        x = bi_sub(x, order)
    }
    return Result::Ok(bi_cmp(x, r) == 0)
}

/// ECDSA P-256 verification over a 32-byte SHA-256 digest. Accepts strict ASN.1
/// DER signatures (X.509 form) and fixed 64-byte r||s signatures for tests.
fn ecdsa_p256_verify_digest_rs(
    public_key: List<Int>,
    digest: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if len(signature) != 64 {
        return Result::Err("sig: ECDSA fixed signature must be 64 bytes (r||s)")
    }
    return ecdsa_p256_verify_digest(public_key, digest, signature)
}

/// ECDSA P-256 verification over SHA-256(message). Accepts DER or fixed r||s.
fn ecdsa_p256_verify_sha256(
    public_key: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return ecdsa_p256_verify_digest(public_key, c::sha256(message), signature)
}

// ---- P-384 (secp384r1): certificate and ECDSA verification ----
// Used by std::x509 to verify P-384 certificate chains (KeyUpdate/ECDH TLS
// key exchange stays X25519/P-256). P-384 verification is not used for private
// keys and is not constant-time.
struct P384Ctx {
    p: Mont,
    n: Mont,
    b_m: List<Int>,
    three_m: List<Int>,
    two_m: List<Int>,
    eight_m: List<Int>,
    gx: List<Int>,
    gy: List<Int>,
}

struct P384FieldPoint {
    x: List<Int>,
    y: List<Int>,
    z: List<Int>,
}

struct P384Affine {
    x: List<Int>,
    y: List<Int>,
    inf: Bool,
}

fn p384_p_hex() -> String {
    return "fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000ffffffff"
}

fn p384_n_hex() -> String {
    return "ffffffffffffffffffffffffffffffffffffffffffffffffc7634d81f4372ddf581a0db248b0a77aecec196accc52973"
}

fn p384_b_hex() -> String {
    return "b3312fa7e23ee7e4988e056be3f82d19181d9c6efe8141120314088f5013875ac656398d8a2ed19d2a85c8edd3ec2aef"
}

fn p384_gx_hex() -> String {
    return "aa87ca22be8b05378eb1c71ef320ad746e1d3b628ba79b9859f741e082542a385502f25dbf55296c3a545e3872760ab7"
}

fn p384_gy_hex() -> String {
    return "3617de4a96262c6f5d9e98bf9292dc29f8f41dbd289a147ce9da3113b5f0b8c00a60b1ce1d7e819d7a431d7c90ea0e5f"
}

fn p384_ctx_new() -> P384Ctx {
    let p_bi = bi_from_hex_be(p384_p_hex())
    let p = mont_new(p_bi)
    let n = mont_new(bi_from_hex_be(p384_n_hex()))
    let b = bi_from_hex_be(p384_b_hex())
    return P384Ctx {
        p: p,
        n: n,
        b_m: mont_to(p, b),
        three_m: f_small(p, 3),
        two_m: f_small(p, 2),
        eight_m: f_small(p, 8),
        gx: bi_from_hex_be(p384_gx_hex()),
        gy: bi_from_hex_be(p384_gy_hex()),
    }
}

fn p384_inf() -> P384FieldPoint {
    return P384FieldPoint { x: [], y: [], z: [] }
}

fn p384_is_inf(p: P384FieldPoint) -> Bool {
    return bi_is_zero(p.z)
}

fn p384_make(ctx: P384Ctx, x: List<Int>, y: List<Int>) -> P384FieldPoint {
    return P384FieldPoint { x: mont_to(ctx.p, x), y: mont_to(ctx.p, y), z: ctx.p.one }
}

fn p384_double(ctx: P384Ctx, p: P384FieldPoint) -> P384FieldPoint {
    if p384_is_inf(p) || bi_is_zero(p.y) {
        return p384_inf()
    }
    let f = ctx.p
    let delta = f_mul(f, p.z, p.z)
    let gamma = f_mul(f, p.y, p.y)
    let beta = f_mul(f, p.x, gamma)
    let alpha = f_mul(f, ctx.three_m, f_mul(f, f_sub(f, p.x, delta), f_add(f, p.x, delta)))
    let two_beta = f_add(f, beta, beta)
    let four_beta = f_add(f, two_beta, two_beta)
    let eight_beta = f_add(f, four_beta, four_beta)
    let x3 = f_sub(f, f_mul(f, alpha, alpha), eight_beta)
    let yz = f_add(f, p.y, p.z)
    let z3 = f_sub(f, f_sub(f, f_mul(f, yz, yz), gamma), delta)
    let g2 = f_mul(f, gamma, gamma)
    let g2_2 = f_add(f, g2, g2)
    let g2_4 = f_add(f, g2_2, g2_2)
    let g2_8 = f_add(f, g2_4, g2_4)
    let y3 = f_sub(f, f_mul(f, alpha, f_sub(f, four_beta, x3)), g2_8)
    return P384FieldPoint { x: x3, y: y3, z: z3 }
}

fn p384_add(ctx: P384Ctx, p: P384FieldPoint, q: P384FieldPoint) -> P384FieldPoint {
    if p384_is_inf(p) {
        return q
    }
    if p384_is_inf(q) {
        return p
    }
    let f = ctx.p
    let z1z1 = f_mul(f, p.z, p.z)
    let z2z2 = f_mul(f, q.z, q.z)
    let u1 = f_mul(f, p.x, z2z2)
    let u2 = f_mul(f, q.x, z1z1)
    let s1 = f_mul(f, f_mul(f, p.y, q.z), z2z2)
    let s2 = f_mul(f, f_mul(f, q.y, p.z), z1z1)
    let h = f_sub(f, u2, u1)
    let r = f_sub(f, s2, s1)
    if bi_is_zero(h) {
        if bi_is_zero(r) {
            return p384_double(ctx, p)
        }
        return p384_inf()
    }
    let hh = f_mul(f, h, h)
    let hhh = f_mul(f, h, hh)
    let v = f_mul(f, u1, hh)
    let x3 = f_sub(f, f_sub(f, f_mul(f, r, r), hhh), f_add(f, v, v))
    let y3 = f_sub(f, f_mul(f, r, f_sub(f, v, x3)), f_mul(f, s1, hhh))
    let z3 = f_mul(f, f_mul(f, p.z, q.z), h)
    return P384FieldPoint { x: x3, y: y3, z: z3 }
}

fn p384_scalar_mul(ctx: P384Ctx, scalar_be: List<Int>, point: P384FieldPoint) -> P384FieldPoint {
    var r = p384_inf()
    var i = 0
    while i < 384 {
        r = p384_double(ctx, r)
        let bit = scalar_be[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        if bit == 1 {
            r = p384_add(ctx, r, point)
        }
        i = i + 1
    }
    return r
}

fn p384_double_scalar(
    ctx: P384Ctx,
    k1: List<Int>,
    p1: P384FieldPoint,
    k2: List<Int>,
    p2: P384FieldPoint,
) -> P384FieldPoint {
    let psum = p384_add(ctx, p1, p2)
    var r = p384_inf()
    var i = 0
    while i < 384 {
        r = p384_double(ctx, r)
        let b1 = k1[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        let b2 = k2[i / 8] / sig_bit_pow2(7 - i % 8) % 2
        if b1 == 1 && b2 == 1 {
            r = p384_add(ctx, r, psum)
        } else if b1 == 1 {
            r = p384_add(ctx, r, p1)
        } else if b2 == 1 {
            r = p384_add(ctx, r, p2)
        }
        i = i + 1
    }
    return r
}

fn p384_affine_from_jac(ctx: P384Ctx, p: P384FieldPoint) -> P384Affine {
    if p384_is_inf(p) || bi_is_zero(p.z) {
        return P384Affine { x: [], y: [], inf: true }
    }
    let f = ctx.p
    let zinv = mont_inv(f, p.z)
    let zinv2 = f_mul(f, zinv, zinv)
    let zinv3 = f_mul(f, zinv2, zinv)
    let x = mont_from(f, f_mul(f, p.x, zinv2))
    let y = mont_from(f, f_mul(f, p.y, zinv3))
    return P384Affine { x: x, y: y, inf: false }
}

fn p384_on_curve(ctx: P384Ctx, x: List<Int>, y: List<Int>) -> Bool {
    let f = ctx.p
    let xm = mont_to(f, x)
    let ym = mont_to(f, y)
    let lhs = f_mul(f, ym, ym)
    let x2 = f_mul(f, xm, xm)
    let x3 = f_mul(f, x2, xm)
    let rhs = f_add(f, f_sub(f, x3, f_mul(f, ctx.three_m, xm)), ctx.b_m)
    return bi_cmp(lhs, rhs) == 0
}

fn p384_decode_public(ctx: P384Ctx, public_key: List<Int>) -> Result<P384FieldPoint, String> {
    if len(public_key) != 97 {
        return Result::Err("sig: P-384 public key must be 97 bytes (uncompressed)")
    }
    if public_key[0] != 4 {
        return Result::Err("sig: P-384 public key must be uncompressed (0x04)")
    }
    var xb: List<Int> = []
    var yb: List<Int> = []
    var i = 0
    while i < 48 {
        push(xb, public_key[1 + i])
        push(yb, public_key[49 + i])
        i = i + 1
    }
    let x = bi_from_bytes_be(xb)
    let y = bi_from_bytes_be(yb)
    if bi_cmp(x, ctx.p.m) >= 0 || bi_cmp(y, ctx.p.m) >= 0 {
        return Result::Err("sig: P-384 point coordinates out of range")
    }
    if !p384_on_curve(ctx, x, y) {
        return Result::Err("sig: P-384 point is not on curve")
    }
    return Result::Ok(p384_make(ctx, x, y))
}

fn p384_public_key(public_key: List<Int>) -> Result<List<Int>, String> {
    let ctx = p384_ctx_new()
    let pt = p384_decode_public(ctx, public_key)?
    return Result::Ok(public_key)
}

fn ecdsa_p384_parse_der_int(sig: List<Int>, start: Int, total: Int) -> Result<DerValue, String> {
    if start >= total || sig[start] != 2 {
        return Result::Err("sig: invalid DER signature (expected INTEGER)")
    }
    let lp = start + 1
    if lp >= total {
        return Result::Err("sig: invalid DER signature (truncated INTEGER length)")
    }
    let l = sig[lp]
    if l == 0 {
        return Result::Err("sig: invalid DER signature (zero-length INTEGER)")
    }
    if l >= 128 {
        return Result::Err("sig: invalid DER signature (long form INTEGER length)")
    }
    if lp + 1 + l > total {
        return Result::Err("sig: invalid DER signature (truncated INTEGER)")
    }
    let data_start = lp + 1
    let first = sig[data_start]
    if first >= 128 {
        return Result::Err("sig: invalid DER signature (negative INTEGER)")
    }
    if l > 1 && first == 0 && sig[data_start + 1] < 128 {
        return Result::Err("sig: invalid DER signature (non-minimal INTEGER)")
    }
    if l > 49 {
        return Result::Err("sig: invalid DER signature (INTEGER too long for P-384)")
    }
    var real_start = data_start
    if l > 1 && first == 0 {
        real_start = data_start + 1
    }
    var bytes: List<Int> = []
    var i = real_start
    while i < data_start + l {
        push(bytes, sig[i])
        i = i + 1
    }
    return Result::Ok(DerValue { value: bi_from_bytes_be(bytes), next: data_start + l })
}

fn ecdsa_p384_parse_der(sig: List<Int>) -> Result<List<Int>, String> {
    let total = len(sig)
    if total < 8 {
        return Result::Err("sig: invalid DER signature (too short)")
    }
    if sig[0] != 48 {
        return Result::Err("sig: invalid DER signature (missing SEQUENCE)")
    }
    let l = sig[1]
    if l >= 128 {
        return Result::Err("sig: invalid DER signature (long form SEQUENCE length)")
    }
    if total != 2 + l {
        return Result::Err("sig: invalid DER signature (length mismatch)")
    }
    let rv = ecdsa_p384_parse_der_int(sig, 2, total)?
    let sv = ecdsa_p384_parse_der_int(sig, rv.next, total)?
    if sv.next != total {
        return Result::Err("sig: invalid DER signature (trailing bytes)")
    }
    let rb = bi_to_bytes_be(rv.value, 48)
    let sb = bi_to_bytes_be(sv.value, 48)
    var out: List<Int> = []
    var i = 0
    while i < 48 {
        push(out, rb[i])
        i = i + 1
    }
    i = 0
    while i < 48 {
        push(out, sb[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn ecdsa_p384_decode_rs(signature: List<Int>) -> Result<List<Int>, String> {
    if len(signature) == 96 {
        var out: List<Int> = []
        var i = 0
        while i < 96 {
            push(out, signature[i])
            i = i + 1
        }
        return Result::Ok(out)
    }
    if len(signature) >= 2 && signature[0] == 48 {
        return ecdsa_p384_parse_der(signature)
    }
    if len(signature) < 8 {
        return Result::Err("sig: invalid DER signature (too short)")
    }
    return Result::Err("sig: invalid DER signature (missing SEQUENCE)")
}

/// ECDSA P-384 verification over a 48-byte SHA-384 digest, DER or raw r||s.
fn ecdsa_p384_verify_digest(
    public_key: List<Int>,
    digest: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if len(digest) != 48 {
        return Result::Err("sig: ECDSA P-384 digest must be 48 bytes (SHA-384)")
    }
    let ctx = p384_ctx_new()
    let q = p384_decode_public(ctx, public_key)?
    let rs = ecdsa_p384_decode_rs(signature)?
    var rb: List<Int> = []
    var sb: List<Int> = []
    var i = 0
    while i < 48 {
        push(rb, rs[i])
        push(sb, rs[i + 48])
        i = i + 1
    }
    let r = bi_from_bytes_be(rb)
    let s = bi_from_bytes_be(sb)
    let order = ctx.n.m
    if bi_is_zero(r) || bi_cmp(r, order) >= 0 {
        return Result::Err("sig: ECDSA r out of range")
    }
    if bi_is_zero(s) || bi_cmp(s, order) >= 0 {
        return Result::Err("sig: ECDSA s out of range")
    }
    let nctx = ctx.n
    let z = bi_reduce_mod(bi_from_bytes_be(digest), order)
    let sm = mont_to(nctx, s)
    let wm = mont_inv(nctx, sm)
    let u1 = mont_from(nctx, f_mul(nctx, mont_to(nctx, z), wm))
    let u2 = mont_from(nctx, f_mul(nctx, mont_to(nctx, r), wm))
    let u1b = bi_to_bytes_be(u1, 48)
    let u2b = bi_to_bytes_be(u2, 48)
    let g = p384_make(ctx, ctx.gx, ctx.gy)
    let rp = p384_double_scalar(ctx, u1b, g, u2b, q)
    let aff = p384_affine_from_jac(ctx, rp)
    if aff.inf {
        return Result::Ok(false)
    }
    var x = aff.x
    while bi_cmp(x, order) >= 0 {
        x = bi_sub(x, order)
    }
    return Result::Ok(bi_cmp(x, r) == 0)
}

fn ecdsa_p384_verify_sha384(
    public_key: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return ecdsa_p384_verify_digest(public_key, c::sha384(message), signature)
}

// ---- RSA public operations, PSS (SHA-256) and PKCS#1 v1.5 (SHA-256) ----
struct RsaCtx {
    n: List<Int>,
    e: List<Int>,
    k: Int,
    bits: Int,
    mon: Mont,
}

fn rsa_ctx_new(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    min_bits: Int,
) -> Result<RsaCtx, String> {
    let n = bi_from_bytes_be(modulus_bytes)
    let e = bi_from_bytes_be(exponent_bytes)
    let bits = bi_bit_len(n)
    if bits < min_bits {
        return Result::Err("sig: RSA modulus must be at least " + from_int(min_bits) + " bits")
    }
    if bi_is_zero(n) || bi_limb(n, 0) % 2 == 0 {
        return Result::Err("sig: RSA modulus must be odd")
    }
    if bi_is_zero(e) || bi_cmp(e, bi_from_int(3)) < 0 || bi_bit(e, 0) != 1 {
        return Result::Err("sig: RSA public exponent must be odd and at least 3")
    }
    var k = (bits + 7) / 8
    return Result::Ok(RsaCtx { n: n, e: e, k: k, bits: bits, mon: mont_new(n) })
}

fn rsa_public_operation(ctx: RsaCtx, signature: List<Int>) -> Result<List<Int>, String> {
    if len(signature) != ctx.k {
        return Result::Err(
            "sig: RSA signature must be " + from_int(ctx.k) + " bytes for this modulus",
        )
    }
    let s = bi_from_bytes_be(signature)
    if bi_cmp(s, ctx.n) >= 0 {
        return Result::Err("sig: RSA signature representative out of range")
    }
    let sm = mont_to(ctx.mon, s)
    let em = mont_from(ctx.mon, mont_pow(ctx.mon, sm, ctx.e))
    return Result::Ok(bi_to_bytes_be(em, ctx.k))
}

fn mgf1_sha256(seed: List<Int>, length: Int) -> List<Int> {
    var out: List<Int> = []
    var counter = 0
    while len(out) < length {
        var input = sig_copy(seed)
        push(input, counter / 16777216 % 256)
        push(input, counter / 65536 % 256)
        push(input, counter / 256 % 256)
        push(input, counter % 256)
        let h = c::sha256(input)
        var i = 0
        while i < len(h) && len(out) < length {
            push(out, h[i])
            i = i + 1
        }
        counter = counter + 1
    }
    return out
}

fn rsa_pss_verify_sha256_salt_len(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
    salt_len: Int,
    min_bits: Int,
) -> Result<Bool, String> {
    if salt_len != 32 {
        return Result::Err("sig: RSA-PSS salt length must be 32 (SHA-256 digest length)")
    }
    let ctx = rsa_ctx_new(modulus_bytes, exponent_bytes, min_bits)?
    let em_full = rsa_public_operation(ctx, signature)?
    let em_bits = ctx.bits - 1
    let em_len = (em_bits + 7) / 8
    let skip = ctx.k - em_len
    var i = 0
    while i < skip {
        if em_full[i] != 0 {
            return Result::Ok(false)
        }
        i = i + 1
    }
    var em: List<Int> = []
    i = skip
    while i < ctx.k {
        push(em, em_full[i])
        i = i + 1
    }
    if em_len < 32 + salt_len + 2 {
        return Result::Ok(false)
    }
    if em[em_len - 1] != 188 {
        return Result::Ok(false)
    }
    let db_len = em_len - 32 - 1
    let unused = 8 * em_len - em_bits
    var top_mask = 256
    if unused > 0 {
        top_mask = sig_bit_pow2(8 - unused)
        if em[0] / top_mask != 0 {
            return Result::Ok(false)
        }
    }
    var masked: List<Int> = []
    var h: List<Int> = []
    i = 0
    while i < db_len {
        push(masked, em[i])
        i = i + 1
    }
    i = db_len
    while i < db_len + 32 {
        push(h, em[i])
        i = i + 1
    }
    let db_mask = mgf1_sha256(h, db_len)
    var db: List<Int> = []
    i = 0
    while i < db_len {
        push(db, c::byte_xor(masked[i], db_mask[i]))
        i = i + 1
    }
    if unused > 0 {
        sig_set_at(db, 0, db[0] % top_mask)
    }
    let ps_len = db_len - salt_len - 1
    if ps_len < 0 {
        return Result::Ok(false)
    }
    i = 0
    while i < ps_len {
        if db[i] != 0 {
            return Result::Ok(false)
        }
        i = i + 1
    }
    if db[ps_len] != 1 {
        return Result::Ok(false)
    }
    var salt: List<Int> = []
    i = ps_len + 1
    while i < db_len {
        push(salt, db[i])
        i = i + 1
    }
    var mprime: List<Int> = [0, 0, 0, 0, 0, 0, 0, 0]
    let mhash = c::sha256(message)
    i = 0
    while i < len(mhash) {
        push(mprime, mhash[i])
        i = i + 1
    }
    i = 0
    while i < len(salt) {
        push(mprime, salt[i])
        i = i + 1
    }
    let hprime = c::sha256(mprime)
    return Result::Ok(c::constant_time_eq(h, hprime))
}

/// RSA-PSS with SHA-256, MGF1-SHA-256 and salt length 32 (RFC 8017). Rejects
/// RSA moduli below 2048 bits.
fn rsa_pss_verify_sha256(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return rsa_pss_verify_sha256_salt_len(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        32,
        2048,
    )
}

/// RSA-PSS with an explicit salt length; only 32 (the SHA-256 digest length) is
/// accepted. Other values return a typed error. Rejects moduli below 2048 bits.
fn rsa_pss_verify_sha256_salt(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
    salt_len: Int,
) -> Result<Bool, String> {
    return rsa_pss_verify_sha256_salt_len(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        salt_len,
        2048,
    )
}

/// Same as rsa_pss_verify_sha256, but with an explicit minimum modulus size.
/// The RFC 8448 test certificate uses a 1024-bit RSA key; tests call this with
/// min_bits = 1024 to check that trace. TLS dispatch always uses 2048.
fn rsa_pss_verify_sha256_min_bits(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
    min_bits: Int,
) -> Result<Bool, String> {
    return rsa_pss_verify_sha256_salt_len(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        32,
        min_bits,
    )
}

fn rsa_pkcs1_digest_info_sha256() -> List<Int> {
    return c::hex_decode("3031300d060960864801650304020105000420").unwrap()
}

fn rsa_pkcs1_digest_info_sha384() -> List<Int> {
    return c::hex_decode("3041300d060960864801650304020205000430").unwrap()
}

fn rsa_pkcs1_digest_info_sha512() -> List<Int> {
    return c::hex_decode("3051300d060960864801650304020305000440").unwrap()
}

fn rsa_pkcs1_verify_digest(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
    digest: List<Int>,
    prefix: List<Int>,
    hash_name: String,
) -> Result<Bool, String> {
    let ctx = rsa_ctx_new(modulus_bytes, exponent_bytes, 2048)?
    let em = rsa_public_operation(ctx, signature)?
    let k = ctx.k
    let t_len = len(prefix) + len(digest)
    if k < t_len + 11 {
        return Result::Err("sig: RSA modulus too small for PKCS#1 v1.5 " + hash_name)
    }
    if em[0] != 0 || em[1] != 1 {
        return Result::Ok(false)
    }
    let ps_len = k - t_len - 3
    var i = 2
    while i < 2 + ps_len {
        if em[i] != 255 {
            return Result::Ok(false)
        }
        i = i + 1
    }
    if em[2 + ps_len] != 0 {
        return Result::Ok(false)
    }
    var expected: List<Int> = []
    i = 0
    while i < len(prefix) {
        push(expected, prefix[i])
        i = i + 1
    }
    i = 0
    while i < len(digest) {
        push(expected, digest[i])
        i = i + 1
    }
    var actual: List<Int> = []
    i = 3 + ps_len
    while i < k {
        push(actual, em[i])
        i = i + 1
    }
    return Result::Ok(c::constant_time_eq(expected, actual))
}

/// RSASSA-PKCS1-v1_5 with SHA-256 (RFC 8017 section 8.2.2). Rejects moduli
/// below 2048 bits.
fn rsa_pkcs1_verify_sha256(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return rsa_pkcs1_verify_digest(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        c::sha256(message),
        rsa_pkcs1_digest_info_sha256(),
        "SHA-256",
    )
}

/// RSASSA-PKCS1-v1_5 with SHA-384 for X.509 certificate signatures.
fn rsa_pkcs1_verify_sha384(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return rsa_pkcs1_verify_digest(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        c::sha384(message),
        rsa_pkcs1_digest_info_sha384(),
        "SHA-384",
    )
}

/// RSASSA-PKCS1-v1_5 with SHA-512 for X.509 certificate signatures.
fn rsa_pkcs1_verify_sha512(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    return rsa_pkcs1_verify_digest(
        modulus_bytes,
        exponent_bytes,
        message,
        signature,
        c::sha512(message),
        rsa_pkcs1_digest_info_sha512(),
        "SHA-512",
    )
}

// ---- TLS 1.3 SignatureScheme dispatch ----
enum PublicKey {
    Ed25519(List<Int>),
    EcdsaP256(List<Int>),
    Rsa(List<Int>, List<Int>),
}

fn ed25519_public_key(public_key: List<Int>) -> Result<PublicKey, String> {
    let ctx = ed_ctx_new()
    let pt = ed_decode(ctx, public_key, "public key")?
    if ed_is_small_order(ctx, pt) {
        return Result::Err("sig: ed25519 public key has small order")
    }
    return Result::Ok(PublicKey::Ed25519(public_key))
}

fn p256_public_key(public_key: List<Int>) -> Result<PublicKey, String> {
    let ctx = p256_ctx_new()
    let pt = p256_decode_public(ctx, public_key)?
    return Result::Ok(PublicKey::EcdsaP256(public_key))
}

fn rsa_public_key(
    modulus_bytes: List<Int>,
    exponent_bytes: List<Int>,
) -> Result<PublicKey, String> {
    let n = bi_from_bytes_be(modulus_bytes)
    let e = bi_from_bytes_be(exponent_bytes)
    let bits = bi_bit_len(n)
    if bits < 512 {
        return Result::Err("sig: RSA modulus too small (at least 512 bits for a key object)")
    }
    if bi_is_zero(n) || bi_limb(n, 0) % 2 == 0 {
        return Result::Err("sig: RSA modulus must be odd")
    }
    if bi_is_zero(e) || bi_cmp(e, bi_from_int(3)) < 0 || bi_bit(e, 0) != 1 {
        return Result::Err("sig: RSA public exponent must be odd and at least 3")
    }
    return Result::Ok(PublicKey::Rsa(modulus_bytes, exponent_bytes))
}

fn tls_scheme_ecdsa_secp256r1_sha256() -> Int {
    return 1027
}

fn tls_scheme_ed25519() -> Int {
    return 2055
}

fn tls_scheme_rsa_pss_rsae_sha256() -> Int {
    return 2052
}

fn tls_scheme_rsa_pss_pss_sha256() -> Int {
    return 2057
}

fn tls_scheme_rsa_pkcs1_sha256() -> Int {
    return 1025
}

fn tls_sig_scheme_supported(scheme: Int) -> Bool {
    return scheme == 1027 || scheme == 2055 || scheme == 2052 || scheme == 2057 || scheme == 1025
}

fn tls_sig_scheme_name(scheme: Int) -> String {
    if scheme == 1027 {
        return "ecdsa_secp256r1_sha256"
    }
    if scheme == 2055 {
        return "ed25519"
    }
    if scheme == 2052 {
        return "rsa_pss_rsae_sha256"
    }
    if scheme == 2057 {
        return "rsa_pss_pss_sha256"
    }
    if scheme == 1025 {
        return "rsa_pkcs1_sha256"
    }
    return "unsupported"
}

/// Verify a TLS 1.3 signature with the SignatureScheme code point, the public
/// key and the signed bytes (for CertificateVerify, the RFC 8446 section 4.4.3
/// input built by std::tls). Rejects any scheme not in the five supported here
/// and rejects a key type that does not match the scheme.
fn verify_dispatched(
    scheme: Int,
    public_key: PublicKey,
    signed_bytes: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if scheme == 1027 {
        return match public_key {
            PublicKey::EcdsaP256(key) => ecdsa_p256_verify_sha256(key, signed_bytes, signature),
            PublicKey::Ed25519(_) => Result::Err(
                "sig: public key type does not match ecdsa_secp256r1_sha256",
            ),
            PublicKey::Rsa(_, _) => Result::Err(
                "sig: public key type does not match ecdsa_secp256r1_sha256",
            ),
        }
    }
    if scheme == 2055 {
        return match public_key {
            PublicKey::Ed25519(key) => ed25519_verify(key, signed_bytes, signature),
            PublicKey::EcdsaP256(_) => Result::Err("sig: public key type does not match ed25519"),
            PublicKey::Rsa(_, _) => Result::Err("sig: public key type does not match ed25519"),
        }
    }
    if scheme == 2052 || scheme == 2057 {
        return match public_key {
            PublicKey::Rsa(modulus, exponent) => rsa_pss_verify_sha256(
                modulus,
                exponent,
                signed_bytes,
                signature,
            ),
            PublicKey::Ed25519(_) => Result::Err("sig: public key type does not match RSA-PSS"),
            PublicKey::EcdsaP256(_) => Result::Err("sig: public key type does not match RSA-PSS"),
        }
    }
    if scheme == 1025 {
        return match public_key {
            PublicKey::Rsa(modulus, exponent) => rsa_pkcs1_verify_sha256(
                modulus,
                exponent,
                signed_bytes,
                signature,
            ),
            PublicKey::Ed25519(_) => Result::Err(
                "sig: public key type does not match rsa_pkcs1_sha256",
            ),
            PublicKey::EcdsaP256(_) => Result::Err(
                "sig: public key type does not match rsa_pkcs1_sha256",
            ),
        }
    }
    return Result::Err("sig: unsupported TLS signature scheme")
}

// ---- Signing and private keys (v0.42) ----
// Ed25519 (RFC 8032) and deterministic ECDSA P-256 (RFC 6979, SHA-256).
// RSA PKCS#1/PSS signing is NOT implemented in v0.42; RSA private keys are
// refused with a clear Err. Private keys are parsed from PKCS#8 or SEC1
// ("EC PRIVATE KEY") PEM/DER. These operations are not constant-time and
// must not be used where timing side channels matter.
struct PrivateKey {
    kind: String,
    bytes: List<Int>,
    public_key: List<Int>,
}

fn sig_bytes_eq(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) {
        return false
    }
    var i = 0
    while i < len(a) {
        if a[i] % 256 != b[i] % 256 {
            return false
        }
        i = i + 1
    }
    return true
}

fn sig_append_bytes(out: List<Int>, bytes: List<Int>) {
    var i = 0
    while i < len(bytes) {
        push(out, bytes[i] % 256)
        i = i + 1
    }
}

fn ed_scalar_mul(ctx: EdCtx, scalar: List<Int>, point: EdPoint) -> EdPoint {
    var r = ed_identity(ctx)
    var i = bi_bit_len(scalar) - 1
    while i >= 0 {
        r = ed_double(ctx, r)
        if bi_bit(scalar, i) == 1 {
            r = ed_add(ctx, r, point)
        }
        i = i - 1
    }
    return r
}

fn sig_ed_clamped_a(h: List<Int>) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < 32 {
        let b = h[i] % 256
        if i == 0 {
            push(out, b - b % 8)
        } else if i == 31 {
            push(out, b % 64 + 64)
        } else {
            push(out, b)
        }
        i = i + 1
    }
    return out
}

fn ed25519_public_from_private(private_key: List<Int>) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("sig: ed25519 private key seed must be 32 bytes")
    }
    var seed: List<Int> = []
    var i = 0
    while i < 32 {
        push(seed, private_key[i] % 256)
        i = i + 1
    }
    let h = c::sha512(seed)
    let a = bi_from_bytes_le(sig_ed_clamped_a(h))
    let ctx = ed_ctx_new()
    let base = ed_decode(ctx, ctx.base, "base point")?
    let a_point = ed_scalar_mul(ctx, a, base)
    return Result::Ok(ed_encode(ctx, a_point))
}

/// Sign a message with an Ed25519 private seed (32 bytes, RFC 8032 section
/// 5.1.6). Returns a deterministic 64-byte signature R || S.
fn ed25519_sign(private_key: List<Int>, message: List<Int>) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("sig: ed25519 private key seed must be 32 bytes")
    }
    var seed: List<Int> = []
    var i = 0
    while i < 32 {
        push(seed, private_key[i] % 256)
        i = i + 1
    }
    let h = c::sha512(seed)
    let a = bi_from_bytes_le(sig_ed_clamped_a(h))
    var prefix: List<Int> = []
    i = 32
    while i < 64 {
        push(prefix, h[i] % 256)
        i = i + 1
    }
    let ctx = ed_ctx_new()
    let base = ed_decode(ctx, ctx.base, "base point")?
    let a_point = ed_scalar_mul(ctx, a, base)
    let public_key = ed_encode(ctx, a_point)
    var rinput: List<Int> = []
    sig_append_bytes(rinput, prefix)
    sig_append_bytes(rinput, message)
    let r = bi_reduce_mod(bi_from_bytes_le(c::sha512(rinput)), ctx.l.m)
    let r_point = ed_scalar_mul(ctx, r, base)
    let rbytes = ed_encode(ctx, r_point)
    var kinput: List<Int> = []
    sig_append_bytes(kinput, rbytes)
    sig_append_bytes(kinput, public_key)
    sig_append_bytes(kinput, message)
    let k = bi_reduce_mod(bi_from_bytes_le(c::sha512(kinput)), ctx.l.m)
    let ka = mont_from(ctx.l, mont_mul(ctx.l, mont_to(ctx.l, k), mont_to(ctx.l, a)))
    let s = bi_reduce_mod(bi_add(r, ka), ctx.l.m)
    let sbytes = bi_to_bytes_le(s, 32)
    var out: List<Int> = []
    sig_append_bytes(out, rbytes)
    sig_append_bytes(out, sbytes)
    return Result::Ok(out)
}

fn sig_hmac_sha256_bytes(key: List<Int>, data: List<Int>) -> List<Int> {
    return c::hmac_sha256(key, data)
}

fn sig_der_int_bytes32(bytes: List<Int>) -> List<Int> {
    var start = 0
    while start < len(bytes) - 1 && bytes[start] % 256 == 0 {
        start = start + 1
    }
    let body = slice(bytes, start, len(bytes))
    var out: List<Int> = [2]
    var needs_zero = false
    if len(body) > 0 && body[0] % 256 >= 128 {
        needs_zero = true
    }
    if needs_zero {
        push(out, len(body) + 1)
        push(out, 0)
    } else {
        push(out, len(body))
    }
    sig_append_bytes(out, body)
    return out
}

fn ecdsa_p256_der_from_rs(rs: List<Int>) -> Result<List<Int>, String> {
    if len(rs) != 64 {
        return Result::Err("sig: ECDSA fixed signature must be 64 bytes (r||s)")
    }
    var rb: List<Int> = []
    var sb: List<Int> = []
    var i = 0
    while i < 32 {
        push(rb, rs[i] % 256)
        push(sb, rs[i + 32] % 256)
        i = i + 1
    }
    let ri = sig_der_int_bytes32(rb)
    let si = sig_der_int_bytes32(sb)
    var body: List<Int> = []
    sig_append_bytes(body, ri)
    sig_append_bytes(body, si)
    var out: List<Int> = [48]
    if len(body) < 128 {
        push(out, len(body))
    } else {
        push(out, 129)
        push(out, len(body))
    }
    sig_append_bytes(out, body)
    return Result::Ok(out)
}

/// Deterministic ECDSA P-256 signature over a 32-byte SHA-256 digest, as fixed
/// 64-byte r||s, following RFC 6979 section 3.2 with HMAC-SHA-256.
fn ecdsa_p256_sign_digest_rs(
    private_key: List<Int>,
    digest: List<Int>,
) -> Result<List<Int>, String> {
    if len(private_key) != 32 {
        return Result::Err("sig: P-256 private key scalar must be 32 bytes")
    }
    if len(digest) != 32 {
        return Result::Err("sig: ECDSA digest must be 32 bytes (SHA-256)")
    }
    let ctx = p256_ctx_new()
    let order = ctx.n.m
    let x = bi_from_bytes_be(private_key)
    if bi_is_zero(x) || bi_cmp(x, order) >= 0 {
        return Result::Err("sig: P-256 private key scalar out of range")
    }
    let z = bi_reduce_mod(bi_from_bytes_be(digest), order)
    let xoct = bi_to_bytes_be(x, 32)
    let zoct = bi_to_bytes_be(z, 32)
    var v: List<Int> = []
    var kstate: List<Int> = []
    var i = 0
    while i < 32 {
        push(v, 1)
        push(kstate, 0)
        i = i + 1
    }
    var seed_material: List<Int> = []
    sig_append_bytes(seed_material, xoct)
    sig_append_bytes(seed_material, zoct)
    var buf: List<Int> = []
    sig_append_bytes(buf, v)
    push(buf, 0)
    sig_append_bytes(buf, seed_material)
    kstate = sig_hmac_sha256_bytes(kstate, buf)
    v = sig_hmac_sha256_bytes(kstate, v)
    buf = []
    sig_append_bytes(buf, v)
    push(buf, 1)
    sig_append_bytes(buf, seed_material)
    kstate = sig_hmac_sha256_bytes(kstate, buf)
    v = sig_hmac_sha256_bytes(kstate, v)
    let nctx = ctx.n
    let g = p256_make(ctx, ctx.gx, ctx.gy)
    var attempt = 0
    while attempt < 1000 {
        let t = sig_hmac_sha256_bytes(kstate, v)
        let k = bi_from_bytes_be(t)
        if !bi_is_zero(k) && bi_cmp(k, order) < 0 {
            let kp = p256_scalar_mul(ctx, bi_to_bytes_be(k, 32), g)
            let aff = p256_affine_from_jac(ctx, kp)
            if !aff.inf {
                var r = aff.x
                while bi_cmp(r, order) >= 0 {
                    r = bi_sub(r, order)
                }
                if !bi_is_zero(r) {
                    let kinv = mont_from(nctx, mont_inv(nctx, mont_to(nctx, k)))
                    let rx = mont_from(nctx, mont_mul(nctx, mont_to(nctx, r), mont_to(nctx, x)))
                    let zr = bi_reduce_mod(bi_add(z, rx), order)
                    let s = mont_from(nctx, mont_mul(nctx, mont_to(nctx, kinv), mont_to(nctx, zr)))
                    if !bi_is_zero(s) && bi_cmp(s, order) < 0 {
                        var out: List<Int> = []
                        sig_append_bytes(out, bi_to_bytes_be(r, 32))
                        sig_append_bytes(out, bi_to_bytes_be(s, 32))
                        return Result::Ok(out)
                    }
                }
            }
        }
        var retry: List<Int> = []
        sig_append_bytes(retry, v)
        push(retry, 0)
        kstate = sig_hmac_sha256_bytes(kstate, retry)
        v = sig_hmac_sha256_bytes(kstate, v)
        attempt = attempt + 1
    }
    return Result::Err("sig: RFC 6979 could not find a usable ECDSA nonce")
}

/// Deterministic ECDSA P-256 signature over SHA-256(message), ASN.1 DER.
fn ecdsa_p256_sign_sha256(private_key: List<Int>, message: List<Int>) -> Result<List<Int>, String> {
    let rs = ecdsa_p256_sign_digest_rs(private_key, c::sha256(message))?
    return ecdsa_p256_der_from_rs(rs)
}

/// Deterministic ECDSA P-256 signature over a 32-byte digest, ASN.1 DER.
fn ecdsa_p256_sign_digest(private_key: List<Int>, digest: List<Int>) -> Result<List<Int>, String> {
    let rs = ecdsa_p256_sign_digest_rs(private_key, digest)?
    return ecdsa_p256_der_from_rs(rs)
}

/// Sign with a parsed private key using one of the supported TLS 1.3 schemes:
/// 0x0807 (ed25519) or 0x0403 (ecdsa_secp256r1_sha256). The RSA schemes
/// 0x0804/0x0809/0x0401 return a clear Err because RSA signing is not
/// implemented in v0.42.
fn sign_dispatched(scheme: Int, key: PrivateKey, message: List<Int>) -> Result<List<Int>, String> {
    if scheme == 2055 {
        if key.kind != "ed25519" {
            return Result::Err("sig: ed25519 scheme needs an Ed25519 private key")
        }
        return ed25519_sign(key.bytes, message)
    }
    if scheme == 1027 {
        if key.kind != "p256" {
            return Result::Err("sig: ecdsa_secp256r1_sha256 scheme needs a P-256 private key")
        }
        return ecdsa_p256_sign_sha256(key.bytes, message)
    }
    if scheme == 2052 || scheme == 1025 || scheme == 2049 {
        return Result::Err(
            "sig: RSA signing (scheme " + from_int(scheme) +
                ") is not implemented in v0.42.0; use an Ed25519 or P-256 key",
        )
    }
    return Result::Err("sig: unsupported signature scheme " + from_int(scheme))
}

// ---- strict DER and PEM parsing for private keys ----
struct SigDerTlv {
    cls: Int,
    constructed: Bool,
    number: Int,
    start: Int,
    value_start: Int,
    end: Int,
}

fn sig_der_tlv(data: List<Int>, offset: Int) -> Result<SigDerTlv, String> {
    let n = len(data)
    if offset < 0 || offset >= n {
        return Result::Err("sig: DER truncated (no tag)")
    }
    let first = data[offset] % 256
    let cls = first / 64
    let constructed = first / 32 % 2 == 1
    let number = first % 32
    var p = offset + 1
    if number == 31 {
        return Result::Err("sig: DER high tag numbers are not accepted in keys")
    }
    if p >= n {
        return Result::Err("sig: DER truncated (no length)")
    }
    let lb = data[p] % 256
    p = p + 1
    var length = 0
    if lb < 128 {
        length = lb
    } else if lb == 128 {
        return Result::Err("sig: DER indefinite length is not allowed")
    } else {
        let count = lb - 128
        if count > 4 || p + count > n {
            return Result::Err("sig: DER bad long-form length")
        }
        if data[p] % 256 == 0 {
            return Result::Err("sig: DER non-minimal length")
        }
        var i = 0
        while i < count {
            length = length * 256 + data[p + i] % 256
            i = i + 1
        }
        p = p + count
        if length < 128 {
            return Result::Err("sig: DER long-form length for a short value")
        }
    }
    if length > n - p {
        return Result::Err("sig: DER length overruns input")
    }
    return Result::Ok(
        SigDerTlv {
            cls: cls,
            constructed: constructed,
            number: number,
            start: offset,
            value_start: p,
            end: p + length,
        },
    )
}

fn sig_der_children(data: List<Int>, parent: SigDerTlv) -> Result<List<SigDerTlv>, String> {
    if !parent.constructed {
        return Result::Err("sig: DER expected a constructed value")
    }
    var out: List<SigDerTlv> = []
    var p = parent.value_start
    while p < parent.end {
        let child = sig_der_tlv(data, p)?
        if child.end > parent.end {
            return Result::Err("sig: DER child overruns parent")
        }
        push(out, child)
        p = child.end
    }
    if p != parent.end {
        return Result::Err("sig: DER child length mismatch")
    }
    return Result::Ok(out)
}

fn sig_der_content(data: List<Int>, t: SigDerTlv) -> List<Int> {
    return slice(data, t.value_start, t.end)
}

fn sig_der_expect(
    t: SigDerTlv,
    cls: Int,
    constructed: Bool,
    number: Int,
    what: String,
) -> Result<Bool, String> {
    if t.cls != cls || t.constructed != constructed || t.number != number {
        return Result::Err("sig: expected " + what)
    }
    return Result::Ok(true)
}

fn sig_der_positive_int(data: List<Int>, t: SigDerTlv, what: String) -> Result<Int, String> {
    let _ok = sig_der_expect(t, 0, false, 2, what)?
    let body = sig_der_content(data, t)
    if len(body) == 0 || body[0] % 256 >= 128 {
        return Result::Err("sig: " + what + " must be a positive DER INTEGER")
    }
    if len(body) > 2 {
        return Result::Err("sig: " + what + " is too large")
    }
    var v = 0
    var i = 0
    while i < len(body) {
        v = v * 256 + body[i] % 256
        i = i + 1
    }
    return Result::Ok(v)
}

fn sig_der_oid_is(data: List<Int>, t: SigDerTlv, expected: List<Int>) -> Result<Bool, String> {
    let _ok = sig_der_expect(t, 0, false, 6, "OBJECT IDENTIFIER")?
    return Result::Ok(sig_bytes_eq(sig_der_content(data, t), expected))
}

fn sig_oid_ed25519() -> List<Int> {
    return [43, 101, 112]
}

fn sig_oid_rsa() -> List<Int> {
    return [42, 134, 72, 134, 247, 13, 1, 1, 1]
}

fn sig_oid_ec_public() -> List<Int> {
    return [42, 134, 72, 206, 61, 2, 1]
}

fn sig_oid_prime256v1() -> List<Int> {
    return [42, 134, 72, 206, 61, 3, 1, 7]
}

fn sig_parse_private_scalar(bytes: List<Int>, what: String) -> Result<List<Int>, String> {
    if len(bytes) != 32 {
        return Result::Err("sig: " + what + " scalar must be 32 bytes")
    }
    var out: List<Int> = []
    var i = 0
    while i < 32 {
        push(out, bytes[i] % 256)
        i = i + 1
    }
    let pubkey = p256_public_key_from_private(out)
    if pubkey.is_err() {
        let msg = match pubkey {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err("sig: " + what + " rejected: " + msg)
    }
    return Result::Ok(out)
}

fn sig_make_ed25519_key(seed: List<Int>) -> Result<PrivateKey, String> {
    if len(seed) != 32 {
        return Result::Err("sig: Ed25519 PKCS#8 key must contain a 32-byte seed")
    }
    var bytes: List<Int> = []
    var i = 0
    while i < 32 {
        push(bytes, seed[i] % 256)
        i = i + 1
    }
    let pubkey = ed25519_public_from_private(bytes)?
    return Result::Ok(PrivateKey { kind: "ed25519", bytes: bytes, public_key: pubkey })
}

fn sig_make_p256_key(scalar: List<Int>, what: String) -> Result<PrivateKey, String> {
    let checked = sig_parse_private_scalar(scalar, what)?
    let pubkey = p256_public_key_from_private(checked)
    let pk = match pubkey {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("sig: " + message)?,
    }
    return Result::Ok(PrivateKey { kind: "p256", bytes: checked, public_key: pk })
}

// SEC1 ECPrivateKey: SEQUENCE { INTEGER 1, OCTET STRING privateKey,
// [0] parameters OID (optional), [1] publicKey BIT STRING (optional) }.
fn sig_parse_sec1_p256(der: List<Int>, what: String) -> Result<PrivateKey, String> {
    let outer = sig_der_tlv(der, 0)?
    if outer.end != len(der) {
        return Result::Err("sig: trailing bytes after " + what + " EC private key")
    }
    let _ok = sig_der_expect(outer, 0, true, 16, what + " EC private key SEQUENCE")?
    let kids = sig_der_children(der, outer)?
    if len(kids) < 2 {
        return Result::Err("sig: " + what + " EC private key is too short")
    }
    let version = sig_der_positive_int(der, kids[0], what + " version")?
    if version != 1 {
        return Result::Err("sig: " + what + " EC private key version must be 1")
    }
    let _ok2 = sig_der_expect(kids[1], 0, false, 4, what + " privateKey OCTET STRING")?
    let scalar = sig_der_content(der, kids[1])
    var i = 2
    while i < len(kids) {
        let kid = kids[i]
        if kid.cls == 2 && kid.number == 0 {
            let pchildren = sig_der_children(der, kid)?
            if len(pchildren) != 1 {
                return Result::Err("sig: " + what + " EC parameters must be one OID")
            }
            let curve = sig_der_oid_is(der, pchildren[0], sig_oid_prime256v1())?
            if !curve {
                return Result::Err(
                    "sig: " + what +
                        " uses an unsupported EC curve (only prime256v1 / P-256 is supported)",
                )
            }
        } else if kid.cls == 2 && kid.number == 1 {
            if kid.constructed {
                let pchildren = sig_der_children(der, kid)?
                if len(pchildren) != 1 {
                    return Result::Err("sig: " + what + " publicKey [1] must hold one BIT STRING")
                }
                let _ok3 = sig_der_expect(pchildren[0], 0, false, 3, what + " publicKey BIT STRING")?
            }
        } else {
            return Result::Err("sig: " + what + " has an unexpected EC private key field")
        }
        i = i + 1
    }
    if len(scalar) == 0 || len(scalar) > 32 {
        return Result::Err("sig: " + what + " P-256 private key scalar must be 32 bytes")
    }
    var padded: List<Int> = []
    var pad = 32 - len(scalar)
    i = 0
    while i < pad {
        push(padded, 0)
        i = i + 1
    }
    sig_append_bytes(padded, scalar)
    return sig_make_p256_key(padded, what)
}

/// Parse a private key from DER: PKCS#8 (Ed25519 or EC P-256) or a SEC1
/// ECPrivateKey ("EC PRIVATE KEY") for P-256. RSA private keys and unknown
/// curves/algorithms are rejected with clear Errs.
fn parse_private_key_der(der: List<Int>) -> Result<PrivateKey, String> {
    if len(der) == 0 {
        return Result::Err("sig: private key DER is empty")
    }
    let outer = sig_der_tlv(der, 0)?
    if outer.end != len(der) {
        return Result::Err("sig: trailing bytes after private key")
    }
    let _ok = sig_der_expect(outer, 0, true, 16, "private key SEQUENCE")?
    let kids = sig_der_children(der, outer)?
    if len(kids) < 2 {
        return Result::Err("sig: private key is too short")
    }
    let version = sig_der_positive_int(der, kids[0], "private key version")?
    if kids[1].cls == 0 && !kids[1].constructed && kids[1].number == 4 {
        return sig_parse_sec1_p256(der, "SEC1")
    }
    if !(kids[1].cls == 0 && kids[1].constructed && kids[1].number == 16) {
        return Result::Err("sig: private key is neither PKCS#8 nor SEC1 ECPrivateKey")
    }
    if len(kids) < 3 {
        return Result::Err("sig: PKCS#8 private key is too short")
    }
    if version != 0 && version != 1 {
        return Result::Err("sig: PKCS#8 version must be 0 or 1")
    }
    let alg = kids[1]
    let alg_kids = sig_der_children(der, alg)?
    if len(alg_kids) < 1 {
        return Result::Err("sig: PKCS#8 algorithm identifier is empty")
    }
    let _ok2 = sig_der_expect(kids[2], 0, false, 4, "PKCS#8 privateKey OCTET STRING")?
    let inner = sig_der_content(der, kids[2])
    let is_ed = sig_der_oid_is(der, alg_kids[0], sig_oid_ed25519())?
    if is_ed {
        if len(alg_kids) != 1 {
            return Result::Err("sig: Ed25519 PKCS#8 algorithm must have no parameters")
        }
        let seed_tlv = sig_der_tlv(inner, 0)?
        if seed_tlv.end != len(inner) {
            return Result::Err("sig: Ed25519 PKCS#8 key has trailing bytes")
        }
        let _ok3 = sig_der_expect(seed_tlv, 0, false, 4, "Ed25519 seed OCTET STRING")?
        let seed = sig_der_content(inner, seed_tlv)
        if len(seed) != 32 {
            return Result::Err("sig: Ed25519 PKCS#8 seed must be 32 bytes")
        }
        return sig_make_ed25519_key(seed)
    }
    let is_rsa = sig_der_oid_is(der, alg_kids[0], sig_oid_rsa())?
    if is_rsa {
        return Result::Err(
            "sig: RSA private keys and signing are not supported in v0.42.0 (use Ed25519 or P-256)",
        )
    }
    let is_ec = sig_der_oid_is(der, alg_kids[0], sig_oid_ec_public())?
    if !is_ec {
        return Result::Err(
            "sig: unsupported PKCS#8 key algorithm (only Ed25519 and EC P-256 are supported)",
        )
    }
    if len(alg_kids) != 2 {
        return Result::Err("sig: EC PKCS#8 key needs the named curve OID")
    }
    let curve = sig_der_oid_is(der, alg_kids[1], sig_oid_prime256v1())?
    if !curve {
        return Result::Err("sig: unsupported EC curve (only prime256v1 / P-256 is supported)")
    }
    return sig_parse_sec1_p256(inner, "PKCS#8")
}

fn sig_pem_private_block(pem: String) -> Result<List<Int>, String> {
    let lines = split(replace(pem, "\\r\\n", "\\n"), "\\n")
    var label = ""
    var begin = -1
    var finish = -1
    var i = 0
    while i < len(lines) {
        let line = trim(lines[i])
        if starts_with(line, "-----BEGIN ") && ends_with(line, "-----") {
            if begin >= 0 {
                return Result::Err("sig: more than one PEM block in private key")
            }
            label = slice(line, 11, len(line) - 5)
            if label == "ENCRYPTED PRIVATE KEY" {
                return Result::Err(
                    "sig: encrypted private keys are not supported; provide an unencrypted PKCS#8 or EC key",
                )
            }
            if label == "RSA PRIVATE KEY" {
                return Result::Err(
                    "sig: RSA private keys and signing are not supported in v0.42.0 (use Ed25519 or P-256)",
                )
            }
            if label != "PRIVATE KEY" && label != "EC PRIVATE KEY" {
                return Result::Err("sig: unsupported PEM block \`" + label + "\` for a private key")
            }
            begin = i
        } else if starts_with(line, "-----END ") && ends_with(line, "-----") {
            if begin < 0 {
                return Result::Err("sig: unmatched PEM END line in private key")
            }
            finish = i
            break
        }
        i = i + 1
    }
    if begin < 0 {
        return Result::Err(
            "sig: no PEM private key block found (expected PRIVATE KEY or EC PRIVATE KEY)",
        )
    }
    if finish < 0 {
        return Result::Err("sig: unterminated PEM private key block")
    }
    var body = ""
    i = begin + 1
    while i < finish {
        body = body + trim(lines[i])
        i = i + 1
    }
    if len(body) == 0 {
        return Result::Err("sig: empty PEM private key block")
    }
    return c::base64_decode(body)
}

/// Parse a private key from PEM text (PKCS#8 or SEC1 "EC PRIVATE KEY").
/// Encrypted keys, RSA keys and unknown curves are rejected with clear Errs.
fn parse_private_key_pem(pem: String) -> Result<PrivateKey, String> {
    let der = sig_pem_private_block(pem)?
    return parse_private_key_der(der)
}

/// Convert a private key to PKCS#8 PEM (used by tests and tooling). Ed25519
/// and P-256 only.
fn private_key_to_pkcs8_pem(key: PrivateKey) -> Result<String, String> {
    var der: List<Int> = []
    if key.kind == "ed25519" {
        if len(key.bytes) != 32 {
            return Result::Err("sig: ed25519 private key must be 32 bytes")
        }
        var inner: List<Int> = [4, 32]
        sig_append_bytes(inner, key.bytes)
        var body: List<Int> = [2, 1, 0]
        sig_append_bytes(body, [48, 5, 6, 3, 43, 101, 112])
        push(body, 4)
        push(body, len(inner))
        sig_append_bytes(body, inner)
        der = [48, len(body)]
        sig_append_bytes(der, body)
    } else if key.kind == "p256" {
        if len(key.bytes) != 32 {
            return Result::Err("sig: p256 private key must be 32 bytes")
        }
        var sec1_body: List<Int> = [2, 1, 1, 4, 32]
        sig_append_bytes(sec1_body, key.bytes)
        var sec1: List<Int> = [48, len(sec1_body)]
        sig_append_bytes(sec1, sec1_body)
        let ec_oid = sig_oid_ec_public()
        let curve_oid = sig_oid_prime256v1()
        var alg_body: List<Int> = [6]
        push(alg_body, len(ec_oid))
        sig_append_bytes(alg_body, ec_oid)
        push(alg_body, 6)
        push(alg_body, len(curve_oid))
        sig_append_bytes(alg_body, curve_oid)
        var alg: List<Int> = [48, len(alg_body)]
        sig_append_bytes(alg, alg_body)
        var body: List<Int> = [2, 1, 0]
        sig_append_bytes(body, alg)
        push(body, 4)
        push(body, len(sec1))
        sig_append_bytes(body, sec1)
        der = [48, len(body)]
        sig_append_bytes(der, body)
    } else {
        return Result::Err("sig: only ed25519 and p256 private keys can be encoded as PKCS#8")
    }
    return Result::Ok(
        "-----BEGIN PRIVATE KEY-----\\n" + c::base64_encode(der) + "\\n-----END PRIVATE KEY-----\\n",
    )
}

/// Check that a private key matches a certificate public key by deriving the
/// public key from the private key and comparing the bytes.
fn private_key_matches_public(key: PrivateKey, expected_public: List<Int>) -> Result<Bool, String> {
    var derived: List<Int> = []
    if key.kind == "ed25519" {
        derived = ed25519_public_from_private(key.bytes)?
    } else if key.kind == "p256" {
        let pubkey = p256_public_key_from_private(key.bytes)
        derived = match pubkey {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("sig: " + message)?,
        }
    } else {
        return Result::Err("sig: unsupported private key kind \`" + key.kind + "\`")
    }
    return Result::Ok(c::constant_time_eq(derived, expected_public))
}
`,tensor:`// Velith standard library: tensor arithmetic, shape checks and reverse-mode
// automatic differentiation (v0.9). See docs/spec/11-tensors.md and D-0031.
//
// A Tensor is a struct with a contiguous List<Float> data buffer and a shape
// List<Int>. On Wasm List<Float> is a contiguous array of f64 slots in linear
// memory; on C it is the list's contiguous double array.
//
import std::text

// Graph op codes stored in Tensor.op:
//   0 leaf, 1 add, 2 sub, 3 mul, 4 div, 5 matmul, 6 relu, 7 sigmoid,
//   8 tanh, 9 scale, 10 sum, 11 mean, 12 reshape, 13 transpose,
//   14 augment (append a bias column of 1.0, used by nn::forward)
struct Tensor {
    data: List<Float>,
    shape: List<Int>,
    op: Int,
    parents: List<Tensor>,
    saved: Float,
    tag: Int,
}

struct GradResult {
    found: Bool,
    grad: Tensor,
}

// ---- shapes and small helpers ----
fn numel(shape: List<Int>) -> Int {
    var total = 1
    var i = 0
    while i < len(shape) {
        total = total * shape[i]
        i = i + 1
    }
    return total
}

fn shape_text(shape: List<Int>) -> String {
    let b = text::Builder { parts: [] }
    b.push("[")
    var i = 0
    while i < len(shape) {
        if i > 0 {
            b.push(", ")
        }
        b.push(str(shape[i]))
        i = i + 1
    }
    b.push("]")
    return b.to_string()
}

fn shape_equal(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) {
        return false
    }
    var i = 0
    while i < len(a) {
        if a[i] != b[i] {
            return false
        }
        i = i + 1
    }
    return true
}

fn validate_shape(shape: List<Int>, op: String) {
    var i = 0
    while i < len(shape) {
        if shape[i] <= 0 {
            assert(
                false,
                "tensor " + op + ": shape dimensions must be positive, got " + shape_text(shape),
            )
        }
        i = i + 1
    }
}

fn copy_data(data: List<Float>) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(data) {
        push(out, data[i])
        i = i + 1
    }
    return out
}

fn filled_data(shape: List<Int>, value: Float) -> List<Float> {
    let n = numel(shape)
    var out: List<Float> = []
    var i = 0
    while i < n {
        push(out, value)
        i = i + 1
    }
    return out
}

fn const_tensor(data: List<Float>, shape: List<Int>) -> Tensor {
    return Tensor { data: data, shape: shape, op: 0, parents: [], saved: 0.0, tag: 0 }
}

fn tracked2(op: Int, a: Tensor, b: Tensor, data: List<Float>, shape: List<Int>) -> Tensor {
    return Tensor { data: data, shape: shape, op: op, parents: [a, b], saved: 0.0, tag: 0 }
}

fn tracked1(op: Int, a: Tensor, data: List<Float>, shape: List<Int>, saved: Float) -> Tensor {
    return Tensor { data: data, shape: shape, op: op, parents: [a], saved: saved, tag: 0 }
}

fn require_same_shape(op: String, a: Tensor, b: Tensor) {
    if !shape_equal(a.shape, b.shape) {
        assert(
            false,
            "tensor " + op + ": shape mismatch " + shape_text(a.shape) + " and " +
                shape_text(b.shape),
        )
    }
}

fn require_buffer(t: Tensor, op: String) {
    let n = numel(t.shape)
    if len(t.data) != n {
        assert(
            false,
            "tensor " + op + ": buffer has " + str(len(t.data)) + " elements but shape " +
                shape_text(t.shape) +
                " needs " +
                str(n),
        )
    }
}

// ---- constructors ----
fn zeros(shape: List<Int>) -> Tensor {
    validate_shape(shape, "zeros")
    let data = filled_data(shape, 0.0)
    return const_tensor(data, shape)
}

fn ones(shape: List<Int>) -> Tensor {
    validate_shape(shape, "ones")
    let data = filled_data(shape, 1.0)
    return const_tensor(data, shape)
}

fn filled(shape: List<Int>, value: Float) -> Tensor {
    validate_shape(shape, "filled")
    let data = filled_data(shape, value)
    return const_tensor(data, shape)
}

fn from_list(data: List<Float>, shape: List<Int>) -> Tensor {
    validate_shape(shape, "from_list")
    let n = numel(shape)
    if len(data) != n {
        assert(
            false,
            "tensor from_list: shape " + shape_text(shape) + " needs " + str(n) + " elements, got " +
                str(len(data)),
        )
    }
    let owned = copy_data(data)
    return const_tensor(owned, shape)
}

fn variable(data: List<Float>, shape: List<Int>, id: Int) -> Tensor {
    validate_shape(shape, "variable")
    let n = numel(shape)
    if len(data) != n {
        assert(
            false,
            "tensor variable: shape " + shape_text(shape) + " needs " + str(n) + " elements, got " +
                str(len(data)),
        )
    }
    if id <= 0 {
        assert(false, "tensor variable: id must be positive, got " + str(id))
    }
    let owned = copy_data(data)
    return Tensor { data: owned, shape: shape, op: 0, parents: [], saved: 0.0, tag: id }
}

// ---- internal (untracked) operations used by forward and backward ----
fn raw_binary_data(a: Tensor, b: Tensor, op: Int) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    let n = len(a.data)
    while i < n {
        let x = a.data[i]
        let y = b.data[i]
        if op == 1 {
            push(out, x + y)
        } else if op == 2 {
            push(out, x - y)
        } else if op == 3 {
            push(out, x * y)
        } else {
            push(out, x / y)
        }
        i = i + 1
    }
    return out
}

fn raw_add(a: Tensor, b: Tensor) -> Tensor {
    return const_tensor(raw_binary_data(a, b, 1), a.shape)
}

fn raw_mul(a: Tensor, b: Tensor) -> Tensor {
    return const_tensor(raw_binary_data(a, b, 3), a.shape)
}

fn raw_div(a: Tensor, b: Tensor) -> Tensor {
    return const_tensor(raw_binary_data(a, b, 4), a.shape)
}

fn raw_neg(a: Tensor) -> Tensor {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        push(out, -a.data[i])
        i = i + 1
    }
    return const_tensor(out, a.shape)
}

fn raw_scale_data(a: Tensor, s: Float) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        push(out, a.data[i] * s)
        i = i + 1
    }
    return out
}

fn raw_scale(a: Tensor, s: Float) -> Tensor {
    return const_tensor(raw_scale_data(a, s), a.shape)
}

fn raw_filled(shape: List<Int>, value: Float) -> Tensor {
    return const_tensor(filled_data(shape, value), shape)
}

fn raw_matmul(a: Tensor, b: Tensor) -> Tensor {
    let rows = a.shape[0]
    let inner = a.shape[1]
    let cols = b.shape[1]
    var out: List<Float> = []
    var i = 0
    while i < rows {
        let aBase = i * inner
        var j = 0
        while j < cols {
            var acc = 0.0
            var k = 0
            while k < inner {
                acc = acc + a.data[aBase + k] * b.data[k * cols + j]
                k = k + 1
            }
            push(out, acc)
            j = j + 1
        }
        i = i + 1
    }
    return const_tensor(out, [rows, cols])
}

fn raw_transpose(a: Tensor) -> Tensor {
    let rows = a.shape[0]
    let cols = a.shape[1]
    var out: List<Float> = []
    var c = 0
    while c < cols {
        var r = 0
        while r < rows {
            push(out, a.data[r * cols + c])
            r = r + 1
        }
        c = c + 1
    }
    return const_tensor(out, [cols, rows])
}

fn raw_reshape(a: Tensor, shape: List<Int>) -> Tensor {
    return const_tensor(a.data, shape)
}

// Append a column of 1.0 to a rank 2 tensor: [rows, cols] -> [rows, cols + 1].
// nn::forward uses this to turn the bias row of Linear.weight into a bias
// term, and it is differentiable so hidden layers stay in the graph.
fn augment_values(a: Tensor) -> List<Float> {
    let rows = a.shape[0]
    let cols = a.shape[1]
    var out: List<Float> = []
    var i = 0
    while i < rows {
        let base = i * cols
        var j = 0
        while j < cols {
            push(out, a.data[base + j])
            j = j + 1
        }
        push(out, 1.0)
        i = i + 1
    }
    return out
}

fn raw_augment_back(adj: Tensor, a: Tensor) -> Tensor {
    let rows = a.shape[0]
    let cols = a.shape[1]
    let augCols = cols + 1
    var out: List<Float> = []
    var i = 0
    while i < rows {
        let base = i * augCols
        var j = 0
        while j < cols {
            push(out, adj.data[base + j])
            j = j + 1
        }
        i = i + 1
    }
    return const_tensor(out, [rows, cols])
}

fn augment(a: Tensor) -> Tensor {
    if len(a.shape) != 2 {
        assert(false, "tensor augment: needs a rank 2 matrix, got shape " + shape_text(a.shape))
    }
    require_buffer(a, "augment")
    return tracked1(14, a, augment_values(a), [a.shape[0], a.shape[1] + 1], 0.0)
}

fn relu_values(a: Tensor) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        let x = a.data[i]
        if x > 0.0 {
            push(out, x)
        } else {
            push(out, 0.0)
        }
        i = i + 1
    }
    return out
}

// exp(x) with range reduction: x = k * ln2 + r, r in [0, ln2), 16 Taylor terms.
fn exp_approx(x: Float) -> Float {
    var y = x
    if y > 60.0 {
        y = 60.0
    }
    if y < -60.0 {
        y = -60.0
    }
    let ln2 = 0.6931471805599453
    var k = int(y / ln2)
    if float(k) * ln2 > y {
        k = k - 1
    }
    let r = y - float(k) * ln2
    var term = 1.0
    var total = 1.0
    var n = 1
    while n <= 16 {
        term = term * r / float(n)
        total = total + term
        n = n + 1
    }
    var result = total
    if k >= 0 {
        var m = 0
        while m < k {
            result = result * 2.0
            m = m + 1
        }
    } else {
        var m = 0
        while m > k {
            result = result * 0.5
            m = m - 1
        }
    }
    return result
}

fn sigmoid_value(x: Float) -> Float {
    return 1.0 / (1.0 + exp_approx(-x))
}

fn tanh_value(x: Float) -> Float {
    let e = exp_approx(2.0 * x)
    return (e - 1.0) / (e + 1.0)
}

fn sigmoid_values(a: Tensor) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        push(out, sigmoid_value(a.data[i]))
        i = i + 1
    }
    return out
}

fn tanh_values(a: Tensor) -> List<Float> {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        push(out, tanh_value(a.data[i]))
        i = i + 1
    }
    return out
}

fn raw_relu_back(adj: Tensor, a: Tensor) -> Tensor {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        if a.data[i] > 0.0 {
            push(out, adj.data[i])
        } else {
            push(out, 0.0)
        }
        i = i + 1
    }
    return const_tensor(out, a.shape)
}

fn raw_sigmoid_back(adj: Tensor, a: Tensor) -> Tensor {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        let s = sigmoid_value(a.data[i])
        push(out, adj.data[i] * s * (1.0 - s))
        i = i + 1
    }
    return const_tensor(out, a.shape)
}

fn raw_tanh_back(adj: Tensor, a: Tensor) -> Tensor {
    var out: List<Float> = []
    var i = 0
    while i < len(a.data) {
        let t = tanh_value(a.data[i])
        push(out, adj.data[i] * (1.0 - t * t))
        i = i + 1
    }
    return const_tensor(out, a.shape)
}

// ---- public element-wise operations ----
fn add(a: Tensor, b: Tensor) -> Tensor {
    require_same_shape("add", a, b)
    require_buffer(a, "add")
    require_buffer(b, "add")
    return tracked2(1, a, b, raw_binary_data(a, b, 1), a.shape)
}

fn sub(a: Tensor, b: Tensor) -> Tensor {
    require_same_shape("sub", a, b)
    require_buffer(a, "sub")
    require_buffer(b, "sub")
    return tracked2(2, a, b, raw_binary_data(a, b, 2), a.shape)
}

fn mul(a: Tensor, b: Tensor) -> Tensor {
    require_same_shape("mul", a, b)
    require_buffer(a, "mul")
    require_buffer(b, "mul")
    return tracked2(3, a, b, raw_binary_data(a, b, 3), a.shape)
}

fn div(a: Tensor, b: Tensor) -> Tensor {
    require_same_shape("div", a, b)
    require_buffer(a, "div")
    require_buffer(b, "div")
    return tracked2(4, a, b, raw_binary_data(a, b, 4), a.shape)
}

fn scale(a: Tensor, s: Float) -> Tensor {
    require_buffer(a, "scale")
    return tracked1(9, a, raw_scale_data(a, s), a.shape, s)
}

// ---- matmul, transpose, reshape ----
fn matmul(a: Tensor, b: Tensor) -> Tensor {
    if len(a.shape) != 2 || len(b.shape) != 2 {
        assert(
            false,
            "tensor matmul: needs rank 2 matrices, got shapes " + shape_text(a.shape) + " and " +
                shape_text(b.shape),
        )
    }
    if a.shape[1] != b.shape[0] {
        assert(
            false,
            "tensor matmul: shape mismatch " + shape_text(a.shape) + " and " + shape_text(b.shape) +
                " (inner dimensions " +
                str(a.shape[1]) +
                " and " +
                str(b.shape[0]) +
                " differ)",
        )
    }
    require_buffer(a, "matmul")
    require_buffer(b, "matmul")
    let out = raw_matmul(a, b)
    return tracked2(5, a, b, out.data, out.shape)
}

fn transpose(a: Tensor) -> Tensor {
    if len(a.shape) != 2 {
        assert(false, "tensor transpose: needs a rank 2 matrix, got shape " + shape_text(a.shape))
    }
    require_buffer(a, "transpose")
    let out = raw_transpose(a)
    return tracked1(13, a, out.data, out.shape, 0.0)
}

fn reshape(a: Tensor, shape: List<Int>) -> Tensor {
    validate_shape(shape, "reshape")
    let from_n = numel(a.shape)
    let to_n = numel(shape)
    if from_n != to_n {
        assert(
            false,
            "tensor reshape: cannot reshape " + shape_text(a.shape) + " (" + str(from_n) +
                " elements) to " +
                shape_text(shape) +
                " (" +
                str(to_n) +
                " elements)",
        )
    }
    require_buffer(a, "reshape")
    return tracked1(12, a, a.data, shape, 0.0)
}

// ---- activations, reductions and accessors ----
fn relu(a: Tensor) -> Tensor {
    require_buffer(a, "relu")
    return tracked1(6, a, relu_values(a), a.shape, 0.0)
}

fn sigmoid(a: Tensor) -> Tensor {
    require_buffer(a, "sigmoid")
    return tracked1(7, a, sigmoid_values(a), a.shape, 0.0)
}

fn tanh(a: Tensor) -> Tensor {
    require_buffer(a, "tanh")
    return tracked1(8, a, tanh_values(a), a.shape, 0.0)
}

fn sum(a: Tensor) -> Tensor {
    require_buffer(a, "sum")
    var total = 0.0
    var i = 0
    while i < len(a.data) {
        total = total + a.data[i]
        i = i + 1
    }
    let scalar_shape: List<Int> = []
    return tracked1(10, a, [total], scalar_shape, 0.0)
}

fn mean(a: Tensor) -> Tensor {
    require_buffer(a, "mean")
    let n = len(a.data)
    if n == 0 {
        assert(false, "tensor mean: needs at least one element, got shape " + shape_text(a.shape))
    }
    var total = 0.0
    var i = 0
    while i < n {
        total = total + a.data[i]
        i = i + 1
    }
    let scalar_shape: List<Int> = []
    return tracked1(11, a, [total / float(n)], scalar_shape, 0.0)
}

fn shape(a: Tensor) -> List<Int> {
    return a.shape
}

fn item(a: Tensor, index: Int) -> Float {
    if index < 0 || index >= len(a.data) {
        assert(
            false,
            "tensor item: index " + str(index) + " is out of range (length " + str(len(a.data)) +
                ")",
        )
    }
    return a.data[index]
}

fn to_float(a: Tensor) -> Float {
    if numel(a.shape) != 1 || len(a.data) != 1 {
        assert(false, "tensor to_float: needs a scalar, got shape " + shape_text(a.shape))
    }
    return a.data[0]
}

// ---- reverse-mode automatic differentiation ----
fn merge_grads(a: GradResult, b: GradResult) -> GradResult {
    if a.found && b.found {
        return GradResult { found: true, grad: raw_add(a.grad, b.grad) }
    }
    if a.found {
        return a
    }
    return b
}

fn pullback(t: Tensor, adj: Tensor, target: Int) -> GradResult {
    if t.op == 0 {
        if t.tag == target {
            return GradResult { found: true, grad: adj }
        }
        return GradResult { found: false, grad: t }
    }
    if t.op == 1 {
        let a = t.parents[0]
        let b = t.parents[1]
        return merge_grads(pullback(a, adj, target), pullback(b, adj, target))
    }
    if t.op == 2 {
        let a = t.parents[0]
        let b = t.parents[1]
        return merge_grads(pullback(a, adj, target), pullback(b, raw_neg(adj), target))
    }
    if t.op == 3 {
        let a = t.parents[0]
        let b = t.parents[1]
        let da = raw_mul(adj, b)
        let db = raw_mul(adj, a)
        return merge_grads(pullback(a, da, target), pullback(b, db, target))
    }
    if t.op == 4 {
        let a = t.parents[0]
        let b = t.parents[1]
        let da = raw_div(adj, b)
        let db = raw_div(raw_neg(raw_mul(adj, a)), raw_mul(b, b))
        return merge_grads(pullback(a, da, target), pullback(b, db, target))
    }
    if t.op == 5 {
        let a = t.parents[0]
        let b = t.parents[1]
        let da = raw_matmul(adj, raw_transpose(b))
        let db = raw_matmul(raw_transpose(a), adj)
        return merge_grads(pullback(a, da, target), pullback(b, db, target))
    }
    if t.op == 6 {
        let a = t.parents[0]
        return pullback(a, raw_relu_back(adj, a), target)
    }
    if t.op == 7 {
        let a = t.parents[0]
        return pullback(a, raw_sigmoid_back(adj, a), target)
    }
    if t.op == 8 {
        let a = t.parents[0]
        return pullback(a, raw_tanh_back(adj, a), target)
    }
    if t.op == 9 {
        let a = t.parents[0]
        return pullback(a, raw_scale(adj, t.saved), target)
    }
    if t.op == 10 {
        let a = t.parents[0]
        return pullback(a, raw_filled(a.shape, adj.data[0]), target)
    }
    if t.op == 11 {
        let a = t.parents[0]
        let n = float(numel(a.shape))
        return pullback(a, raw_filled(a.shape, adj.data[0] / n), target)
    }
    if t.op == 12 {
        let a = t.parents[0]
        return pullback(a, raw_reshape(adj, a.shape), target)
    }
    if t.op == 13 {
        let a = t.parents[0]
        return pullback(a, raw_transpose(adj), target)
    }
    if t.op == 14 {
        let a = t.parents[0]
        return pullback(a, raw_augment_back(adj, a), target)
    }
    assert(false, "tensor grad: operation " + str(t.op) + " is not differentiable")
    return GradResult { found: false, grad: t }
}

fn grad(loss: Tensor, params: List<Tensor>) -> List<Tensor> {
    if numel(loss.shape) != 1 {
        assert(false, "tensor grad: loss must be a scalar, got shape " + shape_text(loss.shape))
    }
    if len(loss.data) != 1 {
        assert(
            false,
            "tensor grad: loss buffer has " + str(len(loss.data)) + " elements but shape " +
                shape_text(loss.shape) +
                " needs 1",
        )
    }
    let seed = const_tensor([1.0], loss.shape)
    var out: List<Tensor> = []
    var k = 0
    while k < len(params) {
        let p = params[k]
        if p.op != 0 || p.tag <= 0 {
            assert(
                false,
                "tensor grad: parameter " + str(k) +
                    " is not a variable; create it with tensor::variable",
            )
        }
        let r = pullback(loss, seed, p.tag)
        if !r.found {
            assert(
                false,
                "tensor grad: parameter " + str(k) + " (id " + str(p.tag) +
                    ") is not in the loss graph",
            )
        }
        if !shape_equal(r.grad.shape, p.shape) {
            assert(
                false,
                "tensor grad: parameter " + str(k) + " gradient shape " + shape_text(r.grad.shape) +
                    " does not match parameter shape " +
                    shape_text(p.shape),
            )
        }
        push(out, r.grad)
        k = k + 1
    }
    return out
}
`,text:`struct Builder {
    parts: List<String>,
}

fn (b: Builder) push(text: String) {
    if len(text) > 0 {
        push(b.parts, text)
    }
}

fn (b: Builder) push_char(ch: String) {
    if len(ch) > 0 {
        push(b.parts, ch)
    }
}

fn (b: Builder) push_int(n: Int) {
    push(b.parts, from_int(n))
}

fn (b: Builder) push_float(n: Float) {
    push(b.parts, from_float(n))
}

fn (b: Builder) to_string() -> String {
    return join(b.parts, "")
}

fn (b: Builder) length() -> Int {
    var total = 0
    var i = 0
    while i < len(b.parts) {
        total = total + len(b.parts[i])
        i = i + 1
    }
    return total
}
`,time:`// Velith standard library: time (v0.32).
// now_ms, now_secs and the pure date helpers work on C and Wasm.
// sleep_ms is a built-in module member for native builds only; the Wasm
// back end rejects a call to time::sleep_ms with E0401.
/// Milliseconds since the Unix epoch (wall clock).
fn now_ms() -> Int {
    return __time__now_ms()
}

/// Whole seconds since the Unix epoch (wall clock).
fn now_secs() -> Int {
    return __time__now_secs()
}

/// Whole milliseconds since a start value from now_ms, never below zero.
fn elapsed_ms(start_ms: Int) -> Int {
    let d = now_ms() - start_ms
    if d < 0 {
        return 0
    }
    return d
}

/// Whole seconds since a start value from now_secs, never below zero.
fn elapsed_secs(start_secs: Int) -> Int {
    let d = now_secs() - start_secs
    if d < 0 {
        return 0
    }
    return d
}

/// Left pad a non-negative integer with zeros to at least width characters.
fn pad_left(value: Int, width: Int) -> String {
    var text = from_int(value)
    var neg = false
    if value < 0 {
        neg = true
        text = slice(text, 1, len(text))
    }
    while len(text) < width {
        text = "0" + text
    }
    if neg {
        return "-" + text
    }
    return text
}

/// Pad to two digits: pad2(7) -> "07".
fn pad2(value: Int) -> String {
    return pad_left(value, 2)
}

fn floor_div(a: Int, b: Int) -> Int {
    if a >= 0 {
        return a / b
    }
    return -((-a + b - 1) / b)
}

/// Days since 1970-01-01 for a Gregorian date (month 1..12, day 1..31).
fn days_from_date(year: Int, month: Int, day: Int) -> Int {
    var y = year
    if month <= 2 {
        y = y - 1
    }
    let era = floor_div(y, 400)
    let yoe = y - era * 400
    var mp = month - 3
    if month <= 2 {
        mp = month + 9
    }
    let doy = (153 * mp + 2) / 5 + day - 1
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
    return era * 146097 + doe - 719468
}

/// Gregorian (year, month, day) for days since 1970-01-01.
fn date_from_days(days: Int) -> tuple<Int, Int, Int> {
    let z = days + 719468
    let era = floor_div(z, 146097)
    let doe = z - era * 146097
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365
    var y = yoe + era * 400
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
    let mp = (5 * doy + 2) / 153
    let d = doy - (153 * mp + 2) / 5 + 1
    var m = mp - 9
    if mp < 10 {
        m = mp + 3
    }
    if m <= 2 {
        y = y + 1
    }
    return (y, m, d)
}

/// Weekday for days since 1970-01-01: 0 = Sunday, 1 = Monday, ..., 6 = Saturday.
fn weekday(days: Int) -> Int {
    var w = (days + 4) % 7
    if w < 0 {
        w = w + 7
    }
    return w
}

/// ISO date text for days since 1970-01-01: iso_date(0) -> "1970-01-01".
fn iso_date(days: Int) -> String {
    let (y, m, d) = date_from_days(days)
    var yearText = ""
    if y < 0 {
        yearText = "-" + pad_left(-y, 4)
    } else {
        yearText = pad_left(y, 4)
    }
    return yearText + "-" + pad2(m) + "-" + pad2(d)
}

/// Split non-negative seconds into (hours, minutes, seconds).
fn split_duration(total_secs: Int) -> tuple<Int, Int, Int> {
    var s = total_secs
    if s < 0 {
        s = 0
    }
    let hours = s / 3600
    let minutes = s % 3600 / 60
    let secs = s % 60
    return (hours, minutes, secs)
}
`,tls:`// Velith standard library: TLS 1.3 handshake layer (v0.37).
//
// Pure Velith on top of std::crypto, no network and no platform calls. This is
// the record layer, key schedule, handshake message codec, extensions and
// transcript hash for TLS 1.3 with TLS_AES_128_GCM_SHA256 and SHA-256.
//
// What this is NOT (yet): no certificate parsing, no public-key signature
// verification, no trust store, no X.509 validation, no PSK resumption
// handshake and no https:// in std/http. HelloRetryRequest is supported as a
// transcript and message special case; P-256 key exchange computation is not
// implemented (the secp256r1 key_share is only encoded/decoded), so a real
// client that needs a HelloRetryRequest to P-256 must supply the shared secret.
// Do not connect to anything with this layer yet.
import std::crypto as c

// ---- byte helpers ----
fn set_at(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn zeros(n: Int) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < n {
        push(out, 0)
        i = i + 1
    }
    return out
}

fn push_u8(out: List<Int>, v: Int) {
    push(out, v % 256)
}

fn push_u16(out: List<Int>, v: Int) {
    push(out, v / 256 % 256)
    push(out, v % 256)
}

fn push_u24(out: List<Int>, v: Int) {
    push(out, v / 65536 % 256)
    push(out, v / 256 % 256)
    push(out, v % 256)
}

fn push_u32(out: List<Int>, v: Int) {
    push(out, v / 16777216 % 256)
    push(out, v / 65536 % 256)
    push(out, v / 256 % 256)
    push(out, v % 256)
}

fn push_bytes(out: List<Int>, xs: List<Int>) {
    var i = 0
    while i < len(xs) {
        push(out, xs[i] % 256)
        i = i + 1
    }
}

fn push_ascii(out: List<Int>, text: String) {
    var i = 0
    while i < len(text) {
        push(out, byte_at(text, i) % 256)
        i = i + 1
    }
}

fn ascii_to_string(xs: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(xs) {
        out = out + from_codepoint(xs[i] % 256)
        i = i + 1
    }
    return out
}

struct Reader {
    data: List<Int>,
    pos: List<Int>,
}

fn reader_new(data: List<Int>) -> Reader {
    return Reader { data: data, pos: [0] }
}

fn reader_remaining(r: Reader) -> Int {
    return len(r.data) - r.pos[0]
}

fn read_u8(r: Reader) -> Result<Int, String> {
    let p = r.pos[0]
    if p + 1 > len(r.data) {
        return Result::Err("tls: truncated input")
    }
    set_at(r.pos, 0, p + 1)
    return Result::Ok(r.data[p] % 256)
}

fn read_u16(r: Reader) -> Result<Int, String> {
    let hi = read_u8(r)?
    let lo = read_u8(r)?
    return Result::Ok(hi * 256 + lo)
}

fn read_u24(r: Reader) -> Result<Int, String> {
    let a = read_u8(r)?
    let b = read_u8(r)?
    let d = read_u8(r)?
    return Result::Ok(a * 65536 + b * 256 + d)
}

fn read_u32(r: Reader) -> Result<Int, String> {
    let a = read_u16(r)?
    let b = read_u16(r)?
    return Result::Ok(a * 65536 + b)
}

fn read_bytes(r: Reader, n: Int) -> Result<List<Int>, String> {
    if n < 0 || reader_remaining(r) < n {
        return Result::Err("tls: truncated input")
    }
    let p = r.pos[0]
    let out = slice(r.data, p, p + n)
    set_at(r.pos, 0, p + n)
    return Result::Ok(out)
}

fn read_vec_u8(r: Reader) -> Result<List<Int>, String> {
    let n = read_u8(r)?
    return read_bytes(r, n)
}

fn read_vec_u16(r: Reader) -> Result<List<Int>, String> {
    let n = read_u16(r)?
    return read_bytes(r, n)
}

fn read_vec_u24(r: Reader) -> Result<List<Int>, String> {
    let n = read_u24(r)?
    return read_bytes(r, n)
}

fn expect_end(r: Reader) -> Result<Bool, String> {
    if reader_remaining(r) != 0 {
        return Result::Err("tls: trailing bytes in message")
    }
    return Result::Ok(true)
}

// ---- record layer ----
fn content_type_change_cipher_spec() -> Int {
    return 20
}

fn content_type_alert() -> Int {
    return 21
}

fn content_type_handshake() -> Int {
    return 22
}

fn content_type_application_data() -> Int {
    return 23
}

fn legacy_record_version() -> Int {
    return 771
}

struct TrafficKeys {
    secret: List<Int>,
    key: List<Int>,
    iv: List<Int>,
}

struct RecordState {
    keys: TrafficKeys,
    seq: List<Int>,
}

struct Plaintext {
    content: List<Int>,
    inner_type: Int,
    padding: Int,
}

struct Alert {
    level: Int,
    description: Int,
}

fn record_max_seq() -> Int {
    return 9223372036854775807
}

fn valid_inner_type(t: Int) -> Bool {
    return t == 21 || t == 22 || t == 23
}

fn record_nonce(iv: List<Int>, seq: Int) -> Result<List<Int>, String> {
    if len(iv) != 12 {
        return Result::Err("tls: record iv must be 12 bytes")
    }
    if seq < 0 || seq >= record_max_seq() {
        return Result::Err("tls: record sequence number exhausted")
    }
    var out = c::list_copy(iv)
    var x = seq
    var i = 11
    while i >= 4 {
        let b = x % 256
        set_at(out, i, c::byte_xor(out[i], b))
        x = x / 256
        i = i - 1
    }
    return Result::Ok(out)
}

fn record_encrypt_at(
    keys: TrafficKeys,
    seq: Int,
    inner_type: Int,
    content: List<Int>,
    padding: Int,
) -> Result<List<Int>, String> {
    if seq < 0 || seq >= record_max_seq() {
        return Result::Err("tls: record sequence number exhausted")
    }
    if len(keys.key) != 16 {
        return Result::Err("tls: record key must be 16 bytes (AES-128-GCM)")
    }
    if !valid_inner_type(inner_type) {
        return Result::Err("tls: invalid inner content type")
    }
    if padding < 0 {
        return Result::Err("tls: padding must be non-negative")
    }
    if len(content) + 1 + padding > 16384 {
        return Result::Err("tls: record plaintext too large")
    }
    let nonce = record_nonce(keys.iv, seq)?
    var plain: List<Int> = []
    push_bytes(plain, content)
    push(plain, inner_type)
    var p = 0
    while p < padding {
        push(plain, 0)
        p = p + 1
    }
    let cipher_len = len(plain) + 16
    if cipher_len > 16640 {
        return Result::Err("tls: record plaintext too large")
    }
    var aad: List<Int> = []
    push(aad, content_type_application_data())
    push_u16(aad, legacy_record_version())
    push_u16(aad, cipher_len)
    let ct = c::aes128_gcm_encrypt(keys.key, nonce, plain, aad)?
    if len(ct) != cipher_len {
        return Result::Err("tls: record encryption failed")
    }
    var record = c::list_copy(aad)
    push_bytes(record, ct)
    return Result::Ok(record)
}

fn record_decrypt_at(keys: TrafficKeys, seq: Int, record: List<Int>) -> Result<Plaintext, String> {
    if seq < 0 || seq >= record_max_seq() {
        return Result::Err("tls: record sequence number exhausted")
    }
    if len(keys.key) != 16 {
        return Result::Err("tls: record key must be 16 bytes (AES-128-GCM)")
    }
    if len(keys.iv) != 12 {
        return Result::Err("tls: record iv must be 12 bytes")
    }
    if len(record) < 5 {
        return Result::Err("tls: truncated record")
    }
    if record[0] != 23 {
        return Result::Err("tls: unexpected record type")
    }
    if record[1] != 3 || record[2] != 3 {
        return Result::Err("tls: unexpected legacy record version")
    }
    let body_len = record[3] * 256 + record[4]
    if body_len > len(record) - 5 {
        return Result::Err("tls: truncated record")
    }
    if body_len < len(record) - 5 {
        return Result::Err("tls: trailing bytes after record")
    }
    if body_len < 17 {
        return Result::Err("tls: truncated record")
    }
    if body_len > 16640 {
        return Result::Err("tls: record too large")
    }
    let aad = slice(record, 0, 5)
    let ct = slice(record, 5, len(record))
    let nonce = record_nonce(keys.iv, seq)?
    let dec = c::aes128_gcm_decrypt(keys.key, nonce, ct, aad)
    if dec.is_err() {
        // A failed tag reveals nothing: no plaintext, no padding parse, no
        // sequence-number advance. The caller must terminate the connection.
        return Result::Err("tls: record authentication failed")
    }
    let plain = dec.unwrap()
    var end = len(plain) - 1
    while end >= 0 && plain[end] % 256 == 0 {
        end = end - 1
    }
    if end < 0 {
        return Result::Err("tls: missing inner content type")
    }
    let inner = plain[end] % 256
    if !valid_inner_type(inner) {
        return Result::Err("tls: unknown inner content type")
    }
    let content = slice(plain, 0, end)
    let pad = len(plain) - 1 - end
    return Result::Ok(Plaintext { content: content, inner_type: inner, padding: pad })
}

fn record_state(keys: TrafficKeys) -> RecordState {
    return RecordState { keys: keys, seq: [0] }
}

fn record_state_seq(state: RecordState) -> Int {
    return state.seq[0]
}

/// RFC 8446 section 7.2: next traffic secret after a KeyUpdate.
fn update_traffic_secret(secret: List<Int>) -> Result<List<Int>, String> {
    if len(secret) != 32 {
        return Result::Err("tls: traffic secret must be 32 bytes")
    }
    return hkdf_expand_label(secret, "traffic upd", [], 32)
}

fn replace_list_in_place(target: List<Int>, source: List<Int>) {
    while len(target) > 0 {
        remove_at(target, len(target) - 1)
    }
    var i = 0
    while i < len(source) {
        push(target, source[i])
        i = i + 1
    }
}

/// Rotate the traffic keys for a direction after a KeyUpdate and reset seq to 0.
fn record_state_rotate(state: RecordState) -> Result<Bool, String> {
    let next = update_traffic_secret(state.keys.secret)?
    let keys = traffic_keys(next)?
    replace_list_in_place(state.keys.secret, keys.secret)
    replace_list_in_place(state.keys.key, keys.key)
    replace_list_in_place(state.keys.iv, keys.iv)
    set_at(state.seq, 0, 0)
    return Result::Ok(true)
}

fn record_encrypt(
    state: RecordState,
    inner_type: Int,
    content: List<Int>,
    padding: Int,
) -> Result<List<Int>, String> {
    let seq = state.seq[0]
    let record = record_encrypt_at(state.keys, seq, inner_type, content, padding)?
    set_at(state.seq, 0, seq + 1)
    return Result::Ok(record)
}

fn record_decrypt(state: RecordState, record: List<Int>) -> Result<Plaintext, String> {
    let seq = state.seq[0]
    let plain = record_decrypt_at(state.keys, seq, record)?
    set_at(state.seq, 0, seq + 1)
    return Result::Ok(plain)
}

fn alert_payload(level: Int, description: Int) -> Result<List<Int>, String> {
    if level != 1 && level != 2 {
        return Result::Err("tls: alert level must be warning (1) or fatal (2)")
    }
    if description < 0 || description > 255 {
        return Result::Err("tls: alert description out of range")
    }
    return Result::Ok([level, description])
}

fn decode_alert(plain: Plaintext) -> Result<Alert, String> {
    if plain.inner_type != 21 {
        return Result::Err("tls: record is not an alert")
    }
    if len(plain.content) != 2 {
        return Result::Err("tls: alert payload must be 2 bytes")
    }
    let level = plain.content[0]
    if level != 1 && level != 2 {
        return Result::Err("tls: invalid alert level")
    }
    return Result::Ok(Alert { level: level, description: plain.content[1] })
}

fn record_send_alert(
    state: RecordState,
    level: Int,
    description: Int,
) -> Result<List<Int>, String> {
    let payload = alert_payload(level, description)?
    return record_encrypt(state, content_type_alert(), payload, 0)
}

fn record_close_notify(state: RecordState) -> Result<List<Int>, String> {
    return record_send_alert(state, 1, 0)
}

fn record_fatal_alert(state: RecordState, description: Int) -> Result<List<Int>, String> {
    return record_send_alert(state, 2, description)
}

// ---- key schedule (RFC 8446 section 7.1, SHA-256) ----
fn empty_hash() -> List<Int> {
    return c::sha256([])
}

fn hkdf_expand_label(
    secret: List<Int>,
    label: String,
    context: List<Int>,
    length: Int,
) -> Result<List<Int>, String> {
    let full = "tls13 " + label
    if len(full) > 255 {
        return Result::Err("tls: hkdf label too long")
    }
    if len(context) > 255 {
        return Result::Err("tls: hkdf context too long")
    }
    if length < 0 || length > 65535 {
        return Result::Err("tls: hkdf length out of range")
    }
    var info: List<Int> = []
    push_u16(info, length)
    push_u8(info, len(full))
    push_ascii(info, full)
    push_u8(info, len(context))
    push_bytes(info, context)
    return c::hkdf_expand(secret, info, length)
}

fn derive_secret(
    secret: List<Int>,
    label: String,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return hkdf_expand_label(secret, label, transcript_hash, 32)
}

/// Early Secret = HKDF-Extract(0, PSK). An empty PSK means 32 zero bytes.
fn early_secret(psk: List<Int>) -> List<Int> {
    var material = psk
    if len(material) == 0 {
        material = zeros(32)
    }
    return c::hkdf_extract(zeros(32), material)
}

fn derived_secret(secret: List<Int>) -> Result<List<Int>, String> {
    return derive_secret(secret, "derived", empty_hash())
}

fn handshake_secret(early: List<Int>, ecdhe_shared: List<Int>) -> Result<List<Int>, String> {
    if len(ecdhe_shared) == 0 {
        return Result::Err("tls: empty ECDHE shared secret")
    }
    let salt = derived_secret(early)?
    return Result::Ok(c::hkdf_extract(salt, ecdhe_shared))
}

fn master_secret(handshake: List<Int>) -> Result<List<Int>, String> {
    let salt = derived_secret(handshake)?
    return Result::Ok(c::hkdf_extract(salt, zeros(32)))
}

fn client_handshake_traffic_secret(
    handshake: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(handshake, "c hs traffic", transcript_hash)
}

fn server_handshake_traffic_secret(
    handshake: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(handshake, "s hs traffic", transcript_hash)
}

fn client_application_traffic_secret(
    master: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(master, "c ap traffic", transcript_hash)
}

fn server_application_traffic_secret(
    master: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(master, "s ap traffic", transcript_hash)
}

fn exporter_master_secret(
    master: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(master, "exp master", transcript_hash)
}

fn resumption_master_secret(
    master: List<Int>,
    transcript_hash: List<Int>,
) -> Result<List<Int>, String> {
    return derive_secret(master, "res master", transcript_hash)
}

/// Resumption PSK from the resumption master secret and a ticket nonce.
fn resumption_psk(res_master: List<Int>, ticket_nonce: List<Int>) -> Result<List<Int>, String> {
    return hkdf_expand_label(res_master, "resumption", ticket_nonce, 32)
}

fn finished_key(base_key: List<Int>) -> Result<List<Int>, String> {
    return hkdf_expand_label(base_key, "finished", [], 32)
}

fn verify_data(base_key: List<Int>, transcript_hash: List<Int>) -> Result<List<Int>, String> {
    let key = finished_key(base_key)?
    return Result::Ok(c::hmac_sha256(key, transcript_hash))
}

/// Traffic key and IV for AEAD_AES_128_GCM (16-byte key, 12-byte IV).
fn traffic_keys(secret: List<Int>) -> Result<TrafficKeys, String> {
    if len(secret) != 32 {
        return Result::Err("tls: traffic secret must be 32 bytes")
    }
    let key = hkdf_expand_label(secret, "key", [], 16)?
    let iv = hkdf_expand_label(secret, "iv", [], 12)?
    return Result::Ok(TrafficKeys { secret: secret, key: key, iv: iv })
}

// ---- extensions ----
fn extension_type_server_name() -> Int {
    return 0
}

fn extension_type_supported_groups() -> Int {
    return 10
}

fn extension_type_signature_algorithms() -> Int {
    return 13
}

fn extension_type_alpn() -> Int {
    return 16
}

fn extension_type_pre_shared_key() -> Int {
    return 41
}

fn extension_type_supported_versions() -> Int {
    return 43
}

fn extension_type_key_share() -> Int {
    return 51
}

struct Extension {
    kind: Int,
    data: List<Int>,
}

struct KeyShareEntry {
    group: Int,
    key_exchange: List<Int>,
}

struct PreSharedKeyStub {
    identity_count: Int,
    binder_count: Int,
}

fn encode_extension(ext: Extension) -> Result<List<Int>, String> {
    if len(ext.data) > 65535 {
        return Result::Err("tls: extension data too long")
    }
    var out: List<Int> = []
    push_u16(out, ext.kind)
    push_u16(out, len(ext.data))
    push_bytes(out, ext.data)
    return Result::Ok(out)
}

fn encode_extensions(exts: List<Extension>) -> Result<List<Int>, String> {
    var body: List<Int> = []
    var i = 0
    while i < len(exts) {
        let one = encode_extension(exts[i])?
        push_bytes(body, one)
        i = i + 1
    }
    if len(body) > 65535 {
        return Result::Err("tls: extensions block too long")
    }
    var out: List<Int> = []
    push_u16(out, len(body))
    push_bytes(out, body)
    return Result::Ok(out)
}

fn read_extensions(r: Reader) -> Result<List<Extension>, String> {
    let raw = read_vec_u16(r)?
    let er = reader_new(raw)
    var out: List<Extension> = []
    while reader_remaining(er) > 0 {
        let kind = read_u16(er)?
        let data = read_vec_u16(er)?
        push(out, Extension { kind: kind, data: data })
    }
    return Result::Ok(out)
}

fn find_extension(exts: List<Extension>, kind: Int) -> Option<Extension> {
    var i = 0
    while i < len(exts) {
        if exts[i].kind == kind {
            return Option::Some(exts[i])
        }
        i = i + 1
    }
    return Option::None
}

fn extension_server_name_host(host: String) -> Extension {
    var entry: List<Int> = []
    push_u8(entry, 0)
    let bytes = c::bytes_from_string(host)
    push_u16(entry, len(bytes))
    push_bytes(entry, bytes)
    var data: List<Int> = []
    push_u16(data, len(entry))
    push_bytes(data, entry)
    return Extension { kind: extension_type_server_name(), data: data }
}

fn parse_server_name(data: List<Int>) -> Result<String, String> {
    let r = reader_new(data)
    let list = read_vec_u16(r)?
    expect_end(r)?
    let lr = reader_new(list)
    var host = ""
    var first = true
    while reader_remaining(lr) > 0 {
        let kind = read_u8(lr)?
        let name = read_vec_u16(lr)?
        if kind == 0 && first {
            host = ascii_to_string(name)
            first = false
        }
    }
    if first {
        return Result::Err("tls: server_name extension has no host_name")
    }
    return Result::Ok(host)
}

fn extension_alpn_protocols(protocols: List<String>) -> Result<Extension, String> {
    if len(protocols) == 0 {
        return Result::Err("tls: ALPN protocol list is empty")
    }
    var body: List<Int> = []
    var i = 0
    while i < len(protocols) {
        let bytes = c::bytes_from_string(protocols[i])
        if len(bytes) == 0 || len(bytes) > 255 {
            return Result::Err("tls: ALPN protocol name length out of range")
        }
        push_u8(body, len(bytes))
        push_bytes(body, bytes)
        i = i + 1
    }
    var data: List<Int> = []
    push_u16(data, len(body))
    push_bytes(data, body)
    return Result::Ok(Extension { kind: extension_type_alpn(), data: data })
}

fn parse_alpn(data: List<Int>) -> Result<List<String>, String> {
    let r = reader_new(data)
    let body = read_vec_u16(r)?
    expect_end(r)?
    let pr = reader_new(body)
    var out: List<String> = []
    while reader_remaining(pr) > 0 {
        let name = read_vec_u8(pr)?
        if len(name) == 0 {
            return Result::Err("tls: empty ALPN protocol name")
        }
        push(out, ascii_to_string(name))
    }
    if len(out) == 0 {
        return Result::Err("tls: ALPN list is empty")
    }
    return Result::Ok(out)
}

fn extension_supported_versions_client(versions: List<Int>) -> Result<Extension, String> {
    if len(versions) == 0 || len(versions) > 127 {
        return Result::Err("tls: supported_versions list length out of range")
    }
    var data: List<Int> = []
    push_u8(data, len(versions) * 2)
    var i = 0
    while i < len(versions) {
        push_u16(data, versions[i])
        i = i + 1
    }
    return Result::Ok(Extension { kind: extension_type_supported_versions(), data: data })
}

fn extension_supported_versions_server(version: Int) -> Extension {
    return Extension {
        kind: extension_type_supported_versions(),
        data: [version / 256 % 256, version % 256],
    }
}

fn parse_supported_versions_client(data: List<Int>) -> Result<List<Int>, String> {
    let r = reader_new(data)
    let n = read_u8(r)?
    if n % 2 != 0 {
        return Result::Err("tls: supported_versions length is odd")
    }
    let body = read_bytes(r, n)?
    expect_end(r)?
    if len(body) == 0 {
        return Result::Err("tls: supported_versions list is empty")
    }
    var out: List<Int> = []
    var i = 0
    while i < len(body) {
        push(out, body[i] * 256 + body[i + 1])
        i = i + 2
    }
    return Result::Ok(out)
}

fn parse_supported_versions_server(data: List<Int>) -> Result<Int, String> {
    if len(data) != 2 {
        return Result::Err("tls: server supported_versions must be 2 bytes")
    }
    return Result::Ok(data[0] * 256 + data[1])
}

fn extension_u16_list(kind: Int, values: List<Int>) -> Result<Extension, String> {
    var body: List<Int> = []
    var i = 0
    while i < len(values) {
        push_u16(body, values[i])
        i = i + 1
    }
    if len(body) > 65535 {
        return Result::Err("tls: extension list too long")
    }
    var data: List<Int> = []
    push_u16(data, len(body))
    push_bytes(data, body)
    return Result::Ok(Extension { kind: kind, data: data })
}

fn extension_supported_groups(groups: List<Int>) -> Result<Extension, String> {
    return extension_u16_list(extension_type_supported_groups(), groups)
}

fn extension_signature_algorithms_list(algs: List<Int>) -> Result<Extension, String> {
    return extension_u16_list(extension_type_signature_algorithms(), algs)
}

fn parse_u16_list(data: List<Int>) -> Result<List<Int>, String> {
    let r = reader_new(data)
    let body = read_vec_u16(r)?
    expect_end(r)?
    if len(body) % 2 != 0 {
        return Result::Err("tls: u16 list length is odd")
    }
    var out: List<Int> = []
    var i = 0
    while i < len(body) {
        push(out, body[i] * 256 + body[i + 1])
        i = i + 2
    }
    return Result::Ok(out)
}

fn extension_key_share_client(group: Int, key: List<Int>) -> Result<Extension, String> {
    if len(key) > 65535 {
        return Result::Err("tls: key share too long")
    }
    var entry: List<Int> = []
    push_u16(entry, group)
    push_u16(entry, len(key))
    push_bytes(entry, key)
    var data: List<Int> = []
    push_u16(data, len(entry))
    push_bytes(data, entry)
    return Result::Ok(Extension { kind: extension_type_key_share(), data: data })
}

fn extension_key_share_server(group: Int, key: List<Int>) -> Result<Extension, String> {
    if len(key) > 65535 {
        return Result::Err("tls: key share too long")
    }
    var data: List<Int> = []
    push_u16(data, group)
    push_u16(data, len(key))
    push_bytes(data, key)
    return Result::Ok(Extension { kind: extension_type_key_share(), data: data })
}

fn parse_client_key_share(data: List<Int>) -> Result<List<KeyShareEntry>, String> {
    let r = reader_new(data)
    let body = read_vec_u16(r)?
    expect_end(r)?
    let kr = reader_new(body)
    var out: List<KeyShareEntry> = []
    while reader_remaining(kr) > 0 {
        let group = read_u16(kr)?
        let key = read_vec_u16(kr)?
        push(out, KeyShareEntry { group: group, key_exchange: key })
    }
    if len(out) == 0 {
        return Result::Err("tls: key_share list is empty")
    }
    return Result::Ok(out)
}

fn parse_server_key_share(data: List<Int>) -> Result<KeyShareEntry, String> {
    let r = reader_new(data)
    let group = read_u16(r)?
    let key = read_vec_u16(r)?
    expect_end(r)?
    return Result::Ok(KeyShareEntry { group: group, key_exchange: key })
}

/// key_share in HelloRetryRequest carries one selected_group uint16.
fn extension_hello_retry_key_share(selected_group: Int) -> Extension {
    return Extension {
        kind: extension_type_key_share(),
        data: [selected_group / 256 % 256, selected_group % 256],
    }
}

fn parse_hello_retry_key_share(data: List<Int>) -> Result<Int, String> {
    if len(data) != 2 {
        return Result::Err("tls: HelloRetryRequest key_share must be 2 bytes")
    }
    return Result::Ok(data[0] * 256 + data[1])
}

/// Decode stub for the pre_shared_key extension: it can parse the outer
/// identity and binder vectors, but the handshake does not use PSK.
fn parse_pre_shared_key_stub(data: List<Int>) -> Result<PreSharedKeyStub, String> {
    let r = reader_new(data)
    let ids = read_vec_u16(r)?
    let ir = reader_new(ids)
    var id_count = 0
    while reader_remaining(ir) > 0 {
        let identity = read_vec_u16(ir)?
        if len(identity) == 0 {
            return Result::Err("tls: empty PSK identity")
        }
        let age = read_u32(ir)?
        if age < 0 {
            return Result::Err("tls: bad PSK obfuscated_ticket_age")
        }
        id_count = id_count + 1
    }
    let binders = read_vec_u16(r)?
    expect_end(r)?
    let br = reader_new(binders)
    var binder_count = 0
    while reader_remaining(br) > 0 {
        let binder = read_vec_u8(br)?
        if len(binder) < 32 {
            return Result::Err("tls: PSK binder shorter than 32 bytes")
        }
        binder_count = binder_count + 1
    }
    if id_count == 0 || binder_count == 0 {
        return Result::Err("tls: pre_shared_key has no identities or binders")
    }
    return Result::Ok(PreSharedKeyStub { identity_count: id_count, binder_count: binder_count })
}

// ---- handshake messages ----
fn handshake_client_hello() -> Int {
    return 1
}

fn handshake_server_hello() -> Int {
    return 2
}

fn handshake_new_session_ticket() -> Int {
    return 4
}

fn handshake_encrypted_extensions() -> Int {
    return 8
}

fn handshake_certificate() -> Int {
    return 11
}

fn handshake_certificate_verify() -> Int {
    return 15
}

fn handshake_finished() -> Int {
    return 20
}

fn handshake_key_update() -> Int {
    return 24
}

fn handshake_message_hash() -> Int {
    return 254
}

struct HandshakeMessage {
    kind: Int,
    body: List<Int>,
}

struct ClientHello {
    hello_random: List<Int>,
    session_id: List<Int>,
    cipher_suites: List<Int>,
    compression_methods: List<Int>,
    extensions: List<Extension>,
}

struct ServerHello {
    hello_random: List<Int>,
    session_id_echo: List<Int>,
    cipher_suite: Int,
    compression_method: Int,
    extensions: List<Extension>,
}

struct EncryptedExtensions {
    extensions: List<Extension>,
}

struct CertificateEntry {
    cert_data: List<Int>,
    extensions: List<Extension>,
}

struct CertificateMessage {
    request_context: List<Int>,
    entries: List<CertificateEntry>,
}

struct CertificateVerify {
    algorithm: Int,
    signature: List<Int>,
}

struct Finished {
    verify_data: List<Int>,
}

struct NewSessionTicket {
    ticket_lifetime: Int,
    ticket_age_add: Int,
    ticket_nonce: List<Int>,
    ticket: List<Int>,
    extensions: List<Extension>,
}

struct KeyUpdate {
    request_update: Int,
}

fn encode_handshake(kind: Int, body: List<Int>) -> List<Int> {
    var out: List<Int> = []
    push_u8(out, kind)
    push_u24(out, len(body))
    push_bytes(out, body)
    return out
}

fn decode_handshake(bytes: List<Int>) -> Result<HandshakeMessage, String> {
    if len(bytes) < 4 {
        return Result::Err("tls: truncated handshake message")
    }
    let kind = bytes[0]
    let body_len = bytes[1] * 65536 + bytes[2] * 256 + bytes[3]
    if body_len > len(bytes) - 4 {
        return Result::Err("tls: truncated handshake message")
    }
    if body_len < len(bytes) - 4 {
        return Result::Err("tls: trailing bytes after handshake message")
    }
    return Result::Ok(HandshakeMessage { kind: kind, body: slice(bytes, 4, len(bytes)) })
}

fn hello_retry_request_random() -> List<Int> {
    return c::hex_decode("cf21ad74e59a6111be1d8c021e65b891c2a211167abb8c5e079e09e2c8a8339c").unwrap()
}

fn is_hello_retry_request(sh: ServerHello) -> Bool {
    return c::constant_time_eq(sh.hello_random, hello_retry_request_random())
}

fn encode_client_hello(ch: ClientHello) -> Result<List<Int>, String> {
    if len(ch.hello_random) != 32 {
        return Result::Err("tls: ClientHello hello_random must be 32 bytes")
    }
    if len(ch.session_id) > 32 {
        return Result::Err("tls: session id too long")
    }
    if len(ch.cipher_suites) == 0 || len(ch.cipher_suites) % 2 != 0 || len(ch.cipher_suites) > 65534 {
        return Result::Err("tls: cipher suites length out of range")
    }
    if len(ch.compression_methods) == 0 || len(ch.compression_methods) > 255 {
        return Result::Err("tls: compression methods length out of range")
    }
    var body: List<Int> = []
    push_u16(body, 771)
    push_bytes(body, ch.hello_random)
    push_u8(body, len(ch.session_id))
    push_bytes(body, ch.session_id)
    push_u16(body, len(ch.cipher_suites))
    push_bytes(body, ch.cipher_suites)
    push_u8(body, len(ch.compression_methods))
    push_bytes(body, ch.compression_methods)
    let exts = encode_extensions(ch.extensions)?
    push_bytes(body, exts)
    return Result::Ok(encode_handshake(handshake_client_hello(), body))
}

fn decode_client_hello(bytes: List<Int>) -> Result<ClientHello, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_client_hello() {
        return Result::Err("tls: message is not a ClientHello")
    }
    let r = reader_new(msg.body)
    let version = read_u16(r)?
    if version != 771 {
        return Result::Err("tls: ClientHello legacy_version must be 0x0303")
    }
    let hello_random = read_bytes(r, 32)?
    let session_id = read_vec_u8(r)?
    if len(session_id) > 32 {
        return Result::Err("tls: session id too long")
    }
    let cipher_suites = read_vec_u16(r)?
    if len(cipher_suites) == 0 || len(cipher_suites) % 2 != 0 {
        return Result::Err("tls: cipher suites length out of range")
    }
    let compression = read_vec_u8(r)?
    if len(compression) == 0 {
        return Result::Err("tls: compression methods list is empty")
    }
    let exts = read_extensions(r)?
    expect_end(r)?
    return Result::Ok(
        ClientHello {
            hello_random: hello_random,
            session_id: session_id,
            cipher_suites: cipher_suites,
            compression_methods: compression,
            extensions: exts,
        },
    )
}

fn encode_server_hello(sh: ServerHello) -> Result<List<Int>, String> {
    if len(sh.hello_random) != 32 {
        return Result::Err("tls: ServerHello hello_random must be 32 bytes")
    }
    if len(sh.session_id_echo) > 32 {
        return Result::Err("tls: session id too long")
    }
    if sh.cipher_suite < 0 || sh.cipher_suite > 65535 {
        return Result::Err("tls: cipher suite out of range")
    }
    if sh.compression_method < 0 || sh.compression_method > 255 {
        return Result::Err("tls: compression method out of range")
    }
    var body: List<Int> = []
    push_u16(body, 771)
    push_bytes(body, sh.hello_random)
    push_u8(body, len(sh.session_id_echo))
    push_bytes(body, sh.session_id_echo)
    push_u16(body, sh.cipher_suite)
    push_u8(body, sh.compression_method)
    let exts = encode_extensions(sh.extensions)?
    push_bytes(body, exts)
    return Result::Ok(encode_handshake(handshake_server_hello(), body))
}

fn decode_server_hello(bytes: List<Int>) -> Result<ServerHello, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_server_hello() {
        return Result::Err("tls: message is not a ServerHello")
    }
    let r = reader_new(msg.body)
    let version = read_u16(r)?
    if version != 771 {
        return Result::Err("tls: ServerHello legacy_version must be 0x0303")
    }
    let hello_random = read_bytes(r, 32)?
    let session_id = read_vec_u8(r)?
    if len(session_id) > 32 {
        return Result::Err("tls: session id too long")
    }
    let suite = read_u16(r)?
    let compression = read_u8(r)?
    let exts = read_extensions(r)?
    expect_end(r)?
    return Result::Ok(
        ServerHello {
            hello_random: hello_random,
            session_id_echo: session_id,
            cipher_suite: suite,
            compression_method: compression,
            extensions: exts,
        },
    )
}

fn encode_encrypted_extensions(ee: EncryptedExtensions) -> Result<List<Int>, String> {
    let body = encode_extensions(ee.extensions)?
    return Result::Ok(encode_handshake(handshake_encrypted_extensions(), body))
}

fn decode_encrypted_extensions(bytes: List<Int>) -> Result<EncryptedExtensions, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_encrypted_extensions() {
        return Result::Err("tls: message is not EncryptedExtensions")
    }
    let r = reader_new(msg.body)
    let exts = read_extensions(r)?
    expect_end(r)?
    return Result::Ok(EncryptedExtensions { extensions: exts })
}

fn encode_certificate(cert: CertificateMessage) -> Result<List<Int>, String> {
    if len(cert.request_context) > 255 {
        return Result::Err("tls: certificate request_context too long")
    }
    var list: List<Int> = []
    var i = 0
    while i < len(cert.entries) {
        let entry = cert.entries[i]
        if len(entry.cert_data) > 16777215 {
            return Result::Err("tls: certificate entry too long")
        }
        push_u24(list, len(entry.cert_data))
        push_bytes(list, entry.cert_data)
        let exts = encode_extensions(entry.extensions)?
        push_bytes(list, exts)
        i = i + 1
    }
    if len(list) > 16777215 {
        return Result::Err("tls: certificate list too long")
    }
    var body: List<Int> = []
    push_u8(body, len(cert.request_context))
    push_bytes(body, cert.request_context)
    push_u24(body, len(list))
    push_bytes(body, list)
    return Result::Ok(encode_handshake(handshake_certificate(), body))
}

fn decode_certificate(bytes: List<Int>) -> Result<CertificateMessage, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_certificate() {
        return Result::Err("tls: message is not a Certificate")
    }
    let r = reader_new(msg.body)
    let context = read_vec_u8(r)?
    let list = read_vec_u24(r)?
    expect_end(r)?
    let lr = reader_new(list)
    var entries: List<CertificateEntry> = []
    while reader_remaining(lr) > 0 {
        let cert_data = read_vec_u24(lr)?
        let exts = read_extensions(lr)?
        push(entries, CertificateEntry { cert_data: cert_data, extensions: exts })
    }
    return Result::Ok(CertificateMessage { request_context: context, entries: entries })
}

fn encode_certificate_verify(cv: CertificateVerify) -> Result<List<Int>, String> {
    if cv.algorithm < 0 || cv.algorithm > 65535 {
        return Result::Err("tls: signature algorithm out of range")
    }
    if len(cv.signature) > 65535 {
        return Result::Err("tls: signature too long")
    }
    var body: List<Int> = []
    push_u16(body, cv.algorithm)
    push_u16(body, len(cv.signature))
    push_bytes(body, cv.signature)
    return Result::Ok(encode_handshake(handshake_certificate_verify(), body))
}

fn decode_certificate_verify(bytes: List<Int>) -> Result<CertificateVerify, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_certificate_verify() {
        return Result::Err("tls: message is not a CertificateVerify")
    }
    let r = reader_new(msg.body)
    let algorithm = read_u16(r)?
    let signature = read_vec_u16(r)?
    expect_end(r)?
    return Result::Ok(CertificateVerify { algorithm: algorithm, signature: signature })
}

/// RFC 8446 section 4.4.3 CertificateVerify signed input for a 32-byte SHA-256
/// transcript hash: 64 spaces (0x20), the context string, one 0x00 byte, then
/// the transcript hash. The server and client helpers use the exact TLS 1.3
/// context strings.
fn certificate_verify_input(
    transcript_hash: List<Int>,
    context: String,
) -> Result<List<Int>, String> {
    if len(transcript_hash) != 32 {
        return Result::Err("tls: CertificateVerify transcript hash must be 32 bytes (SHA-256)")
    }
    var out: List<Int> = []
    var i = 0
    while i < 64 {
        push(out, 32)
        i = i + 1
    }
    push_ascii(out, context)
    push_u8(out, 0)
    push_bytes(out, transcript_hash)
    return Result::Ok(out)
}

fn server_certificate_verify_input(transcript_hash: List<Int>) -> Result<List<Int>, String> {
    return certificate_verify_input(transcript_hash, "TLS 1.3, server CertificateVerify")
}

fn client_certificate_verify_input(transcript_hash: List<Int>) -> Result<List<Int>, String> {
    return certificate_verify_input(transcript_hash, "TLS 1.3, client CertificateVerify")
}

fn encode_finished(fin: Finished) -> Result<List<Int>, String> {
    if len(fin.verify_data) != 32 {
        return Result::Err("tls: Finished verify_data must be 32 bytes (SHA-256)")
    }
    return Result::Ok(encode_handshake(handshake_finished(), fin.verify_data))
}

fn decode_finished(bytes: List<Int>) -> Result<Finished, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_finished() {
        return Result::Err("tls: message is not Finished")
    }
    if len(msg.body) != 32 {
        return Result::Err("tls: Finished verify_data must be 32 bytes (SHA-256)")
    }
    return Result::Ok(Finished { verify_data: msg.body })
}

fn encode_new_session_ticket(nst: NewSessionTicket) -> Result<List<Int>, String> {
    if nst.ticket_lifetime < 0 || nst.ticket_age_add < 0 {
        return Result::Err("tls: NewSessionTicket field out of range")
    }
    if len(nst.ticket_nonce) > 255 {
        return Result::Err("tls: ticket_nonce too long")
    }
    if len(nst.ticket) == 0 || len(nst.ticket) > 65535 {
        return Result::Err("tls: ticket length out of range")
    }
    var body: List<Int> = []
    push_u32(body, nst.ticket_lifetime)
    push_u32(body, nst.ticket_age_add)
    push_u8(body, len(nst.ticket_nonce))
    push_bytes(body, nst.ticket_nonce)
    push_u16(body, len(nst.ticket))
    push_bytes(body, nst.ticket)
    let exts = encode_extensions(nst.extensions)?
    push_bytes(body, exts)
    return Result::Ok(encode_handshake(handshake_new_session_ticket(), body))
}

fn decode_new_session_ticket(bytes: List<Int>) -> Result<NewSessionTicket, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_new_session_ticket() {
        return Result::Err("tls: message is not NewSessionTicket")
    }
    let r = reader_new(msg.body)
    let lifetime = read_u32(r)?
    let age_add = read_u32(r)?
    let nonce = read_vec_u8(r)?
    let ticket = read_vec_u16(r)?
    let exts = read_extensions(r)?
    expect_end(r)?
    return Result::Ok(
        NewSessionTicket {
            ticket_lifetime: lifetime,
            ticket_age_add: age_add,
            ticket_nonce: nonce,
            ticket: ticket,
            extensions: exts,
        },
    )
}

fn encode_key_update(ku: KeyUpdate) -> Result<List<Int>, String> {
    if ku.request_update != 0 && ku.request_update != 1 {
        return Result::Err("tls: invalid key update request")
    }
    return Result::Ok(encode_handshake(handshake_key_update(), [ku.request_update]))
}

fn decode_key_update(bytes: List<Int>) -> Result<KeyUpdate, String> {
    let msg = decode_handshake(bytes)?
    if msg.kind != handshake_key_update() {
        return Result::Err("tls: message is not KeyUpdate")
    }
    if len(msg.body) != 1 {
        return Result::Err("tls: bad KeyUpdate length")
    }
    let req = msg.body[0]
    if req != 0 && req != 1 {
        return Result::Err("tls: invalid key update request")
    }
    return Result::Ok(KeyUpdate { request_update: req })
}

// ---- transcript hash ----
struct Transcript {
    bytes: List<Int>,
}

fn transcript_new() -> Transcript {
    return Transcript { bytes: [] }
}

fn transcript_update(t: Transcript, message: List<Int>) {
    var i = 0
    while i < len(message) {
        push(t.bytes, message[i] % 256)
        i = i + 1
    }
}

fn transcript_hash(t: Transcript) -> List<Int> {
    return c::sha256(t.bytes)
}

/// Synthetic message_hash = HandshakeType(254) || uint24(32) || Hash(ClientHello1).
fn transcript_message_hash(client_hello: List<Int>) -> List<Int> {
    var out: List<Int> = []
    push_u8(out, handshake_message_hash())
    push_u24(out, 32)
    let h = c::sha256(client_hello)
    push_bytes(out, h)
    return out
}

/// Replace the current transcript (ClientHello1) with message_hash and then
/// append the HelloRetryRequest message. RFC 8446 section 4.4.1.
fn transcript_add_hello_retry_request(
    t: Transcript,
    hrr_message: List<Int>,
) -> Result<Bool, String> {
    if len(t.bytes) == 0 {
        return Result::Err("tls: empty transcript for HelloRetryRequest")
    }
    let mh = transcript_message_hash(t.bytes)
    while len(t.bytes) > 0 {
        remove_at(t.bytes, len(t.bytes) - 1)
    }
    var i = 0
    while i < len(mh) {
        push(t.bytes, mh[i] % 256)
        i = i + 1
    }
    transcript_update(t, hrr_message)
    return Result::Ok(true)
}
`,tls_client:`// std/tls_client (v0.40, P-256/KeyUpdate/limits v0.41): a real TLS 1.3 client
// state machine over std/net. Native only: the socket calls come from
// std/net (POSIX sockets). It uses TLS_AES_128_GCM_SHA256, offers X25519 and
// P-256 (secp256r1) key shares (HelloRetryRequest for P-256 is supported),
// verifies the server chain with std/x509 against a caller-supplied trust
// store, verifies the CertificateVerify signature with
// std/sig::verify_dispatched, verifies the server Finished MAC, handles
// KeyUpdate and rekeys before the AES-GCM per-key record limit. No PSK
// resumption and no client certificates.
import std::net
import std::crypto as c
import std::tls
import std::sig
import std::x509 as x

fn tls_client_cipher_aes_128_gcm_sha256() -> Int {
    return 4865
}

fn tls_client_group_x25519() -> Int {
    return 29
}

fn tls_client_group_secp256r1() -> Int {
    return 23
}

fn tls_client_rekey_default_limit() -> Int {
    return 1048576
}

/// Conservative hard cap below the RFC 8446 section 5.5 AES-GCM limit of
/// 2^24.5 full-size records per key. 2^24 records is already below it.
fn tls_client_aes_gcm_hard_limit() -> Int {
    return 16777216
}

fn tls_client_version_tls13() -> Int {
    return 772
}

fn tls_client_offered_signature_schemes() -> List<Int> {
    return [1027, 2055, 2052, 1025]
}

fn tls_client_scheme_offered(scheme: Int) -> Bool {
    let schemes = tls_client_offered_signature_schemes()
    var i = 0
    while i < len(schemes) {
        if schemes[i] == scheme {
            return true
        }
        i = i + 1
    }
    return false
}

fn tls_client_scheme_name(scheme: Int) -> String {
    return sig::tls_sig_scheme_name(scheme)
}

struct TlsClientOptions {
    connect_host: String,
    connect_port: Int,
    server_name: String,
    trust_pem: String,
    trust_der: List<Int>,
    unix_time: Int,
    skew_seconds: Int,
    timeout_ms: Int,
}

/// Build client options. Pass PEM text in trust_pem, or non-empty DER bytes in
/// trust_der (trust_der wins when both are supplied). server_name is both the
/// SNI name (for DNS names; omitted for IPv4 literals) and the name checked
/// against subjectAltName. unix_time and skew_seconds are caller-supplied.
fn tls_client_options(
    connect_host: String,
    connect_port: Int,
    server_name: String,
    trust_pem: String,
    trust_der: List<Int>,
    unix_time: Int,
    skew_seconds: Int,
    timeout_ms: Int,
) -> TlsClientOptions {
    return TlsClientOptions {
        connect_host: connect_host,
        connect_port: connect_port,
        server_name: server_name,
        trust_pem: trust_pem,
        trust_der: trust_der,
        unix_time: unix_time,
        skew_seconds: skew_seconds,
        timeout_ms: timeout_ms,
    }
}

struct TlsClientIo {
    fd: Int,
    records_sent: List<Int>,
    records_received: List<Int>,
}

struct TlsClientPending {
    data: List<Int>,
    pos: List<Int>,
}

struct TlsClientRaw {
    kind: Int,
    raw: List<Int>,
}

struct TlsClientServerHello {
    hello_random: List<Int>,
    is_hrr: Bool,
    cipher_suite: Int,
    selected_group: Int,
    key_exchange: List<Int>,
}

struct TlsClientConnection {
    fd: Int,
    server_name: String,
    cipher_suite: Int,
    group: Int,
    sig_scheme: Int,
    alpn: String,
    cert_subject: String,
    cert_issuer: String,
    cert_dns_names: List<String>,
    cert_not_before: Int,
    cert_not_after: Int,
    chain_length: Int,
    cert_sha256: String,
    spki_sha256: String,
    records_sent: List<Int>,
    records_received: List<Int>,
    client_app: tls::RecordState,
    server_app: tls::RecordState,
    post_hs_pending: TlsClientPending,
    peer_closed: List<Int>,
    local_closed: List<Int>,
    socket_open: List<Int>,
    handshake_complete: Bool,
    rekey_limit: List<Int>,
    key_updates_sent: List<Int>,
    key_updates_received: List<Int>,
}

fn tls_client_pending_new() -> TlsClientPending {
    return TlsClientPending { data: [], pos: [0] }
}

fn tls_client_pending_available(p: TlsClientPending) -> Int {
    return len(p.data) - p.pos[0]
}

fn tls_client_pending_append(p: TlsClientPending, bytes: List<Int>) {
    var i = 0
    while i < len(bytes) {
        push(p.data, bytes[i] % 256)
        i = i + 1
    }
}

fn tls_client_alert_name(desc: Int) -> String {
    if desc == 0 {
        return "close_notify"
    }
    if desc == 10 {
        return "unexpected_message"
    }
    if desc == 20 {
        return "bad_record_mac"
    }
    if desc == 40 {
        return "handshake_failure"
    }
    if desc == 47 {
        return "illegal_parameter"
    }
    if desc == 50 {
        return "decode_error"
    }
    if desc == 51 {
        return "decrypt_error"
    }
    if desc == 70 {
        return "protocol_version"
    }
    if desc == 71 {
        return "insufficient_security"
    }
    if desc == 80 {
        return "internal_error"
    }
    if desc == 86 {
        return "inappropriate_fallback"
    }
    if desc == 109 {
        return "missing_extension"
    }
    if desc == 112 {
        return "unrecognized_name"
    }
    if desc == 116 {
        return "certificate_required"
    }
    if desc == 120 {
        return "no_application_protocol"
    }
    return "unknown"
}

fn tls_client_alert_from_bytes(bytes: List<Int>) -> Result<String, String> {
    if len(bytes) != 2 {
        return Result::Err("tls_client: malformed alert record")
    }
    let level = bytes[0]
    let desc = bytes[1]
    if level != 1 && level != 2 {
        return Result::Err("tls_client: malformed alert level")
    }
    return Result::Ok(
        "level " + from_int(level) + " description " + from_int(desc) + " (" +
            tls_client_alert_name(desc) +
            ")",
    )
}

fn tls_client_read_exact(io: TlsClientIo, n: Int) -> Result<List<Int>, String> {
    if n < 0 || n > 1048576 {
        return Result::Err("tls_client: invalid read size")
    }
    var out: List<Int> = []
    while len(out) < n {
        let want = n - len(out)
        let chunk = match net::read_bytes(io.fd, want) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_client: socket read failed: " + message)?,
        }
        if len(chunk) == 0 {
            return Result::Err("tls_client: connection closed before end of TLS record")
        }
        var i = 0
        while i < len(chunk) {
            push(out, chunk[i] % 256)
            i = i + 1
        }
    }
    return Result::Ok(out)
}

/// Read one complete TLS record (5-byte header plus body). Records over the
/// RFC 8446 limit (2^14 + 256 ciphertext bytes) or with a bad type/version are
/// refused before reading the body.
fn tls_client_read_record(io: TlsClientIo) -> Result<List<Int>, String> {
    let head = tls_client_read_exact(io, 5)?
    let typ = head[0]
    if typ != 20 && typ != 21 && typ != 22 && typ != 23 {
        return Result::Err("tls_client: unexpected TLS record type " + from_int(typ))
    }
    if head[1] != 3 || head[2] != 3 {
        return Result::Err("tls_client: unexpected TLS record version")
    }
    let body_len = head[3] * 256 + head[4]
    if body_len == 0 {
        return Result::Err("tls_client: empty TLS record")
    }
    if body_len > 16640 {
        return Result::Err("tls_client: TLS record exceeds the 16640-byte limit")
    }
    let body = tls_client_read_exact(io, body_len)?
    tls::set_at(io.records_received, 0, io.records_received[0] + 1)
    var out: List<Int> = []
    var i = 0
    while i < 5 {
        push(out, head[i])
        i = i + 1
    }
    i = 0
    while i < len(body) {
        push(out, body[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn tls_client_write_record(io: TlsClientIo, record: List<Int>) -> Result<Bool, String> {
    if len(record) < 5 || len(record) > 16645 {
        return Result::Err("tls_client: invalid outgoing TLS record size")
    }
    let written = net::write_all_bytes(io.fd, record)
    if written.is_ok() {
        tls::set_at(io.records_sent, 0, io.records_sent[0] + 1)
        return Result::Ok(true)
    }
    let write_message = match written {
        Result::Ok(_) => "",
        Result::Err(message) => message,
    }
    return Result::Err("tls_client: socket write failed: " + write_message)
}

fn tls_client_write_plain(io: TlsClientIo, handshake: List<Int>) -> Result<Bool, String> {
    if len(handshake) == 0 || len(handshake) > 16384 {
        return Result::Err("tls_client: plaintext handshake record too large")
    }
    var rec: List<Int> = [
        tls::content_type_handshake,
        3,
        3,
        len(handshake) / 256,
        len(handshake) % 256,
    ]
    var i = 0
    while i < len(handshake) {
        push(rec, handshake[i] % 256)
        i = i + 1
    }
    return tls_client_write_record(io, rec)
}

/// Read the next plaintext handshake message before ServerHello. A plaintext
/// alert is reported as an error; any other plaintext record type is refused.
fn tls_client_next_plain_message(
    io: TlsClientIo,
    pending: TlsClientPending,
) -> Result<TlsClientRaw, String> {
    while true {
        let avail = tls_client_pending_available(pending)
        if avail >= 4 {
            let p = pending.pos[0]
            let body_len = pending.data[p + 1] * 65536 + pending.data[p + 2] * 256 +
                pending.data[p + 3]
            if body_len > 1048576 {
                return Result::Err("tls_client: handshake message exceeds the 1 MiB limit")
            }
            if avail >= 4 + body_len {
                let raw = slice(pending.data, p, p + 4 + body_len)
                tls::set_at(pending.pos, 0, p + 4 + body_len)
                return Result::Ok(TlsClientRaw { kind: raw[0], raw: raw })
            }
        }
        let rec = tls_client_read_record(io)?
        let typ = rec[0]
        let body = slice(rec, 5, len(rec))
        if typ == 20 {
            if len(rec) != 6 || rec[5] != 1 {
                return Result::Err(
                    "tls_client: unexpected plaintext ChangeCipherSpec before ServerHello",
                )
            }
            // Compatibility-mode dummy CCS (OpenSSL sends one with HRR too); ignored.
        } else if typ == 21 {
            let text = tls_client_alert_from_bytes(body)?
            return Result::Err("tls_client: server sent alert before ServerHello: " + text)
        } else if typ != 22 {
            return Result::Err(
                "tls_client: unexpected plaintext record type " + from_int(typ) +
                    " before ServerHello",
            )
        } else {
            tls_client_pending_append(pending, body)
        }
    }
    return Result::Err("tls_client: unreachable plaintext read state")
}

/// Read the next handshake message protected by \`state\`. ChangeCipherSpec is
/// accepted only when allow_ccs[0] is 1 and only in its exact compatibility
/// form (type 20, version 0x0303, one byte 0x01). Plaintext handshake or
/// alert records after ServerHello are refused.
fn tls_client_next_encrypted_handshake(
    io: TlsClientIo,
    state: tls::RecordState,
    pending: TlsClientPending,
    allow_ccs: List<Int>,
) -> Result<TlsClientRaw, String> {
    while true {
        let avail = tls_client_pending_available(pending)
        if avail >= 4 {
            let p = pending.pos[0]
            let body_len = pending.data[p + 1] * 65536 + pending.data[p + 2] * 256 +
                pending.data[p + 3]
            if body_len > 1048576 {
                return Result::Err("tls_client: handshake message exceeds the 1 MiB limit")
            }
            if avail >= 4 + body_len {
                let raw = slice(pending.data, p, p + 4 + body_len)
                tls::set_at(pending.pos, 0, p + 4 + body_len)
                return Result::Ok(TlsClientRaw { kind: raw[0], raw: raw })
            }
        }
        let rec = tls_client_read_record(io)?
        let typ = rec[0]
        if typ == 20 {
            if allow_ccs[0] == 1 && len(rec) == 6 && rec[5] == 1 {
                tls::set_at(allow_ccs, 0, 0)
            } else {
                return Result::Err(
                    "tls_client: unexpected plaintext ChangeCipherSpec after ServerHello",
                )
            }
        } else if typ == 21 {
            let text = tls_client_alert_from_bytes(slice(rec, 5, len(rec)))?
            return Result::Err("tls_client: unexpected plaintext alert after ServerHello: " + text)
        } else if typ != 23 {
            return Result::Err(
                "tls_client: unexpected plaintext record type " + from_int(typ) +
                    " after ServerHello",
            )
        } else {
            let plain = match tls::record_decrypt(state, rec) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_client: " + message)?,
            }
            if plain.inner_type == 21 {
                let text = tls_client_alert_from_bytes(plain.content)?
                return Result::Err("tls_client: server sent alert: " + text)
            }
            if plain.inner_type == 22 {
                tls_client_pending_append(pending, plain.content)
            } else if plain.inner_type == 23 {
                return Result::Err("tls_client: unexpected application data during handshake")
            } else {
                return Result::Err("tls_client: unknown encrypted inner content type")
            }
        }
    }
    return Result::Err("tls_client: unreachable encrypted handshake read state")
}

fn tls_client_is_ipv4_literal(text: String) -> Bool {
    let parsed = x::parse_ipv4(text)
    if parsed.is_ok() {
        return true
    }
    return false
}

fn tls_client_generate_p256_private() -> Result<List<Int>, String> {
    var attempt = 0
    while attempt < 32 {
        let raw = match c::random_bytes(32) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_client: " + message)?,
        }
        let public = sig::p256_public_key_from_private(raw)
        if public.is_ok() {
            return Result::Ok(raw)
        }
        attempt = attempt + 1
    }
    return Result::Err("tls_client: could not generate a valid P-256 private key")
}

fn tls_client_public_for_group(group: Int, private: List<Int>) -> Result<List<Int>, String> {
    if group == tls_client_group_x25519() {
        let public = match c::x25519_public(private) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_client: " + message)?,
        }
        return Result::Ok(public)
    }
    if group == tls_client_group_secp256r1() {
        let public = match sig::p256_public_key_from_private(private) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_client: " + message)?,
        }
        return Result::Ok(public)
    }
    return Result::Err(
        "tls_client: unsupported key share group 0x" + c::hex_encode([group / 256, group % 256]),
    )
}

fn tls_client_build_client_hello(
    opts: TlsClientOptions,
    hello_random: List<Int>,
    session_id: List<Int>,
    group: Int,
    private_key: List<Int>,
) -> Result<List<Int>, String> {
    let public_key = tls_client_public_for_group(group, private_key)?
    var exts: List<tls::Extension> = []
    if !tls_client_is_ipv4_literal(opts.server_name) {
        push(exts, tls::extension_server_name_host(opts.server_name))
    }
    push(
        exts,
        tls::extension_supported_groups([tls_client_group_x25519(), tls_client_group_secp256r1()])?,
    )
    push(exts, tls::extension_signature_algorithms_list(tls_client_offered_signature_schemes())?)
    push(exts, tls::extension_alpn_protocols(["http/1.1"])?)
    push(exts, tls::extension_supported_versions_client([tls_client_version_tls13()])?)
    push(exts, tls::extension_key_share_client(group, public_key)?)
    let hello = tls::ClientHello {
        hello_random: hello_random,
        session_id: session_id,
        cipher_suites: [
            tls_client_cipher_aes_128_gcm_sha256() / 256,
            tls_client_cipher_aes_128_gcm_sha256() % 256,
        ],
        compression_methods: [0],
        extensions: exts,
    }
    return tls::encode_client_hello(hello)
}

fn tls_client_parse_server_hello(
    raw: List<Int>,
    session_id: List<Int>,
    offered_key_share_group: Int,
) -> Result<TlsClientServerHello, String> {
    let sh = match tls::decode_server_hello(raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    if !c::constant_time_eq(sh.session_id_echo, session_id) {
        return Result::Err("tls_client: ServerHello session id did not echo the ClientHello")
    }
    if sh.cipher_suite != tls_client_cipher_aes_128_gcm_sha256() {
        return Result::Err(
            "tls_client: server chose unoffered cipher suite 0x" +
                c::hex_encode([sh.cipher_suite / 256, sh.cipher_suite % 256]) +
                " (only TLS_AES_128_GCM_SHA256 is supported)",
        )
    }
    if sh.compression_method != 0 {
        return Result::Err("tls_client: server chose non-zero compression method")
    }
    let hrr = tls::is_hello_retry_request(sh)
    var seen_versions = false
    var seen_key_share = false
    var version = 0
    var group = 0
    var key_exchange: List<Int> = []
    var i = 0
    while i < len(sh.extensions) {
        let ext = sh.extensions[i]
        if ext.kind == tls::extension_type_supported_versions {
            if seen_versions {
                return Result::Err("tls_client: duplicate supported_versions in ServerHello")
            }
            seen_versions = true
            version = match tls::parse_supported_versions_server(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_client: " + message)?,
            }
        } else if ext.kind == tls::extension_type_key_share {
            if seen_key_share {
                return Result::Err("tls_client: duplicate key_share in ServerHello")
            }
            seen_key_share = true
            if hrr {
                group = match tls::parse_hello_retry_key_share(ext.data) {
                    Result::Ok(value) => value,
                    Result::Err(message) => Result::Err("tls_client: " + message)?,
                }
            } else {
                let entry = match tls::parse_server_key_share(ext.data) {
                    Result::Ok(value) => value,
                    Result::Err(message) => Result::Err("tls_client: " + message)?,
                }
                group = entry.group
                key_exchange = entry.key_exchange
            }
        } else {
            return Result::Err(
                "tls_client: server sent unoffered ServerHello extension " + from_int(ext.kind),
            )
        }
        i = i + 1
    }
    if !seen_versions {
        return Result::Err("tls_client: ServerHello is missing supported_versions (not TLS 1.3)")
    }
    if version != tls_client_version_tls13() {
        return Result::Err(
            "tls_client: server negotiated version 0x" +
                c::hex_encode([version / 256, version % 256]) +
                " instead of TLS 1.3",
        )
    }
    if !seen_key_share {
        return Result::Err("tls_client: ServerHello is missing key_share")
    }
    if group != tls_client_group_x25519() && group != tls_client_group_secp256r1() {
        if hrr {
            return Result::Err(
                "tls_client: HelloRetryRequest requested unsupported group 0x" +
                    c::hex_encode([group / 256, group % 256]) +
                    " (supported groups are X25519 and secp256r1)",
            )
        }
        return Result::Err(
            "tls_client: server selected unoffered key share group 0x" +
                c::hex_encode([group / 256, group % 256]) +
                " (only X25519 and secp256r1 are supported)",
        )
    }
    if hrr && group == offered_key_share_group {
        return Result::Err(
            "tls_client: HelloRetryRequest selected group 0x" +
                c::hex_encode([group / 256, group % 256]) +
                " already offered in key_share",
        )
    }
    if !hrr {
        if group == tls_client_group_x25519() && len(key_exchange) != 32 {
            return Result::Err("tls_client: server X25519 key share must be 32 bytes")
        }
        if group == tls_client_group_secp256r1() {
            if len(key_exchange) != 65 || key_exchange[0] != 4 {
                return Result::Err(
                    "tls_client: server P-256 key share must be a 65-byte uncompressed point",
                )
            }
        }
    }
    return Result::Ok(
        TlsClientServerHello {
            hello_random: sh.hello_random,
            is_hrr: hrr,
            cipher_suite: sh.cipher_suite,
            selected_group: group,
            key_exchange: key_exchange,
        },
    )
}

fn tls_client_parse_ee_alpn(ee: tls::EncryptedExtensions) -> Result<String, String> {
    var seen_alpn = false
    var seen_sni = false
    var alpn = ""
    var i = 0
    while i < len(ee.extensions) {
        let ext = ee.extensions[i]
        if ext.kind == tls::extension_type_alpn {
            if seen_alpn {
                return Result::Err("tls_client: duplicate ALPN in EncryptedExtensions")
            }
            seen_alpn = true
            let protos = match tls::parse_alpn(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_client: " + message)?,
            }
            if len(protos) != 1 || protos[0] != "http/1.1" {
                return Result::Err("tls_client: server did not select the offered ALPN http/1.1")
            }
            alpn = protos[0]
        } else if ext.kind == tls::extension_type_server_name {
            if seen_sni {
                return Result::Err("tls_client: duplicate server_name in EncryptedExtensions")
            }
            if len(ext.data) != 0 {
                return Result::Err(
                    "tls_client: malformed server_name EncryptedExtensions extension",
                )
            }
            seen_sni = true
        } else if ext.kind == tls::extension_type_supported_groups {
            let groups = tls::parse_u16_list(ext.data)?
            if len(groups) == 0 {
                return Result::Err("tls_client: empty supported_groups in EncryptedExtensions")
            }
        } else {
            return Result::Err(
                "tls_client: server sent unoffered EncryptedExtensions extension " +
                    from_int(ext.kind),
            )
        }
        i = i + 1
    }
    if !seen_alpn {
        return Result::Err("tls_client: server did not negotiate ALPN http/1.1")
    }
    return Result::Ok(alpn)
}

fn tls_client_parse_certificate_chain(
    cert_msg: tls::CertificateMessage,
) -> Result<List<x::X509Certificate>, String> {
    if len(cert_msg.request_context) != 0 {
        return Result::Err("tls_client: server Certificate request_context must be empty")
    }
    if len(cert_msg.entries) == 0 {
        return Result::Err("tls_client: server sent an empty Certificate message")
    }
    var chain: List<x::X509Certificate> = []
    var i = 0
    while i < len(cert_msg.entries) {
        let entry = cert_msg.entries[i]
        let cert = match x::parse_der_certificate(entry.cert_data) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err(
                "tls_client: server certificate parse failed: " + message,
            )?,
        }
        push(chain, cert)
        i = i + 1
    }
    return Result::Ok(chain)
}

fn tls_client_hostname_matches(leaf: x::X509Certificate, name: String) -> Result<Bool, String> {
    let ip = x::parse_ipv4(name)
    if ip.is_ok() {
        return x::match_ip_address(leaf, ip.unwrap())
    }
    return x::match_hostname(leaf, name)
}

fn tls_client_verify_server_chain(
    cert_msg: tls::CertificateMessage,
    store: x::X509TrustStore,
    opts: TlsClientOptions,
) -> Result<x::X509Certificate, String> {
    let chain = tls_client_parse_certificate_chain(cert_msg)?
    let verified = match x::verify_certificate_chain(chain, store, opts.unix_time, opts.skew_seconds) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err(
            "tls_client: server certificate chain rejected: " + message,
        )?,
    }
    let leaf = verified[0]
    if leaf.has_key_usage && !x::key_usage_has(leaf.key_usage_bits, 0) {
        return Result::Err(
            "tls_client: server certificate keyUsage does not allow digitalSignature",
        )
    }
    if leaf.has_ext_key_usage && !leaf.ext_key_usage_server_auth {
        return Result::Err(
            "tls_client: server certificate extendedKeyUsage does not allow serverAuth",
        )
    }
    let matched = match tls_client_hostname_matches(leaf, opts.server_name) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    if !matched {
        return Result::Err("tls_client: server certificate does not match " + opts.server_name)
    }
    return Result::Ok(leaf)
}

fn tls_client_rsa_modulus_bits(modulus: List<Int>) -> Int {
    var i = 0
    while i < len(modulus) && modulus[i] % 256 == 0 {
        i = i + 1
    }
    if i >= len(modulus) {
        return 0
    }
    var first = modulus[i] % 256
    var bits = 0
    while first > 0 {
        bits = bits + 1
        first = first / 2
    }
    return (len(modulus) - 1 - i) * 8 + bits
}

/// Verify the server CertificateVerify signature with the scheme the server
/// chose. The scheme must be one we offered and must match the leaf key type;
/// RSA leaf keys must be at least 2048 bits.
fn tls_client_verify_certificate_verify(
    leaf: x::X509Certificate,
    scheme: Int,
    signed_input: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if scheme == 1027 {
        if leaf.key_kind != "p256" {
            return Result::Err(
                "tls_client: server chose ecdsa_secp256r1_sha256 but leaf key is " + leaf.key_kind,
            )
        }
        let pk = sig::p256_public_key(leaf.key_bytes)?
        let result = sig::verify_dispatched(scheme, pk, signed_input, signature)
        return match result {
            Result::Ok(value) => Result::Ok(value),
            Result::Err(message) => Result::Err(
                "tls_client: CertificateVerify check failed: " + message,
            ),
        }
    }
    if scheme == 2055 {
        if leaf.key_kind != "ed25519" {
            return Result::Err("tls_client: server chose ed25519 but leaf key is " + leaf.key_kind)
        }
        let pk = sig::ed25519_public_key(leaf.key_bytes)?
        let result = sig::verify_dispatched(scheme, pk, signed_input, signature)
        return match result {
            Result::Ok(value) => Result::Ok(value),
            Result::Err(message) => Result::Err(
                "tls_client: CertificateVerify check failed: " + message,
            ),
        }
    }
    if scheme == 2052 || scheme == 1025 {
        if leaf.key_kind != "rsa" {
            return Result::Err(
                "tls_client: server chose an RSA scheme but leaf key is " + leaf.key_kind,
            )
        }
        if tls_client_rsa_modulus_bits(leaf.rsa_modulus) < 2048 {
            return Result::Err("tls_client: server RSA leaf key is smaller than 2048 bits")
        }
        let pk = sig::rsa_public_key(leaf.rsa_modulus, leaf.rsa_exponent)?
        let result = sig::verify_dispatched(scheme, pk, signed_input, signature)
        return match result {
            Result::Ok(value) => Result::Ok(value),
            Result::Err(message) => Result::Err(
                "tls_client: CertificateVerify check failed: " + message,
            ),
        }
    }
    return Result::Err("tls_client: server chose unoffered signature scheme " + from_int(scheme))
}

fn tls_client_load_trust(opts: TlsClientOptions) -> Result<x::X509TrustStore, String> {
    if len(opts.trust_der) > 0 {
        let store = match x::load_trust_store_der(opts.trust_der) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_client: trust store rejected: " + message)?,
        }
        return Result::Ok(store)
    }
    if len(opts.trust_pem) == 0 {
        return Result::Err("tls_client: trust store is empty; pass PEM or DER trust anchors")
    }
    let store = match x::load_trust_store_pem(opts.trust_pem) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: trust store rejected: " + message)?,
    }
    return Result::Ok(store)
}

fn tls_client_do_handshake(
    io: TlsClientIo,
    opts: TlsClientOptions,
    store: x::X509TrustStore,
) -> Result<TlsClientConnection, String> {
    if len(opts.server_name) == 0 {
        return Result::Err("tls_client: server_name is empty")
    }
    if opts.skew_seconds < 0 {
        return Result::Err("tls_client: clock skew must not be negative")
    }
    let hello_random = match c::random_bytes(32) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    let session_id = match c::random_bytes(32) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    let x25519_private = match c::random_bytes(32) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    let ch1 = tls_client_build_client_hello(
        opts,
        hello_random,
        session_id,
        tls_client_group_x25519(),
        x25519_private,
    )?
    let transcript = tls::transcript_new
    tls::transcript_update(transcript, ch1)
    tls_client_write_plain(io, ch1)?
    let plain_pending = tls_client_pending_new()
    let raw_sh = tls_client_next_plain_message(io, plain_pending)?
    if raw_sh.kind != tls::handshake_server_hello {
        return Result::Err(
            "tls_client: expected ServerHello message, got handshake type " + from_int(raw_sh.kind),
        )
    }
    var sh_info = tls_client_parse_server_hello(raw_sh.raw, session_id, tls_client_group_x25519())?
    var active_group = tls_client_group_x25519()
    var active_private = x25519_private
    var final_sh_raw = raw_sh.raw
    if sh_info.is_hrr {
        tls::transcript_add_hello_retry_request(transcript, raw_sh.raw)?
        active_group = sh_info.selected_group
        if active_group == tls_client_group_secp256r1() {
            active_private = tls_client_generate_p256_private()?
        } else {
            active_private = match c::random_bytes(32) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_client: " + message)?,
            }
        }
        let ch2 = tls_client_build_client_hello(
            opts,
            hello_random,
            session_id,
            active_group,
            active_private,
        )?
        tls::transcript_update(transcript, ch2)
        tls_client_write_plain(io, ch2)?
        let raw_sh2 = tls_client_next_plain_message(io, plain_pending)?
        if raw_sh2.kind != tls::handshake_server_hello {
            return Result::Err(
                "tls_client: expected ServerHello after HelloRetryRequest, got handshake type " +
                    from_int(raw_sh2.kind),
            )
        }
        sh_info = tls_client_parse_server_hello(raw_sh2.raw, session_id, active_group)?
        if sh_info.is_hrr {
            return Result::Err("tls_client: server sent a second HelloRetryRequest")
        }
        final_sh_raw = raw_sh2.raw
    }
    if tls_client_pending_available(plain_pending) != 0 {
        return Result::Err(
            "tls_client: unexpected extra plaintext handshake bytes after ServerHello",
        )
    }
    tls::transcript_update(transcript, final_sh_raw)
    var shared: List<Int> = []
    if sh_info.selected_group == tls_client_group_x25519() {
        shared = match c::x25519_shared(active_private, sh_info.key_exchange) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err(
                "tls_client: server X25519 key share rejected: " + message,
            )?,
        }
    } else {
        shared = match sig::p256_ecdh(active_private, sh_info.key_exchange) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err(
                "tls_client: server P-256 key share rejected: " + message,
            )?,
        }
    }
    let early = tls::early_secret([])
    let hs_secret = tls::handshake_secret(early, shared)?
    let th_sh = tls::transcript_hash(transcript)
    let server_hs_secret = tls::server_handshake_traffic_secret(hs_secret, th_sh)?
    let client_hs_secret = tls::client_handshake_traffic_secret(hs_secret, th_sh)?
    let server_hs_keys = tls::traffic_keys(server_hs_secret)?
    let client_hs_keys = tls::traffic_keys(client_hs_secret)?
    let server_hs_state = tls::record_state(server_hs_keys)
    let client_hs_state = tls::record_state(client_hs_keys)
    let hs_pending = tls_client_pending_new()
    let allow_ccs = [1]
    // EncryptedExtensions
    let raw_ee = tls_client_next_encrypted_handshake(io, server_hs_state, hs_pending, allow_ccs)?
    if raw_ee.kind != tls::handshake_encrypted_extensions {
        return Result::Err(
            "tls_client: expected EncryptedExtensions, got handshake type " + from_int(raw_ee.kind),
        )
    }
    let ee = match tls::decode_encrypted_extensions(raw_ee.raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    let alpn = tls_client_parse_ee_alpn(ee)?
    tls::transcript_update(transcript, raw_ee.raw)
    // Certificate
    let raw_cert = tls_client_next_encrypted_handshake(io, server_hs_state, hs_pending, allow_ccs)?
    if raw_cert.kind != tls::handshake_certificate {
        return Result::Err(
            "tls_client: expected Certificate, got handshake type " + from_int(raw_cert.kind),
        )
    }
    let cert_msg = match tls::decode_certificate(raw_cert.raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    let leaf = tls_client_verify_server_chain(cert_msg, store, opts)?
    tls::transcript_update(transcript, raw_cert.raw)
    // CertificateVerify
    let raw_cv = tls_client_next_encrypted_handshake(io, server_hs_state, hs_pending, allow_ccs)?
    if raw_cv.kind != tls::handshake_certificate_verify {
        return Result::Err(
            "tls_client: expected CertificateVerify, got handshake type " + from_int(raw_cv.kind),
        )
    }
    let cv = match tls::decode_certificate_verify(raw_cv.raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    if !tls_client_scheme_offered(cv.algorithm) {
        return Result::Err(
            "tls_client: server chose unoffered signature scheme 0x" +
                c::hex_encode([cv.algorithm / 256, cv.algorithm % 256]),
        )
    }
    let hash_before_cv = tls::transcript_hash(transcript)
    let cv_input = tls::server_certificate_verify_input(hash_before_cv)?
    let cv_ok = tls_client_verify_certificate_verify(leaf, cv.algorithm, cv_input, cv.signature)?
    if !cv_ok {
        return Result::Err("tls_client: server CertificateVerify signature is invalid")
    }
    tls::transcript_update(transcript, raw_cv.raw)
    // Server Finished
    let raw_fin = tls_client_next_encrypted_handshake(io, server_hs_state, hs_pending, allow_ccs)?
    if raw_fin.kind != tls::handshake_finished {
        return Result::Err(
            "tls_client: expected server Finished, got handshake type " + from_int(raw_fin.kind),
        )
    }
    let server_fin = match tls::decode_finished(raw_fin.raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: " + message)?,
    }
    if tls_client_pending_available(hs_pending) != 0 {
        return Result::Err("tls_client: unexpected extra handshake bytes after server Finished")
    }
    let expected_server_fin = tls::verify_data(server_hs_secret, tls::transcript_hash(transcript))?
    if !c::constant_time_eq(server_fin.verify_data, expected_server_fin) {
        return Result::Err("tls_client: server Finished verification failed")
    }
    tls::transcript_update(transcript, raw_fin.raw)
    let th_server_finished = tls::transcript_hash(transcript)
    let master = tls::master_secret(hs_secret)?
    let client_app_secret = tls::client_application_traffic_secret(master, th_server_finished)?
    let server_app_secret = tls::server_application_traffic_secret(master, th_server_finished)?
    let client_app_state = tls::record_state(tls::traffic_keys(client_app_secret)?)
    let server_app_state = tls::record_state(tls::traffic_keys(server_app_secret)?)
    // Client Finished, encrypted under the client handshake traffic keys.
    let client_fin_data = tls::verify_data(client_hs_secret, th_server_finished)?
    let client_fin_raw = tls::encode_finished(tls::Finished { verify_data: client_fin_data })?
    let client_fin_record = tls::record_encrypt(
        client_hs_state,
        tls::content_type_handshake,
        client_fin_raw,
        0,
    )?
    tls_client_write_record(io, client_fin_record)?
    tls::transcript_update(transcript, client_fin_raw)
    return Result::Ok(
        TlsClientConnection {
            fd: io.fd,
            server_name: opts.server_name,
            cipher_suite: sh_info.cipher_suite,
            group: sh_info.selected_group,
            sig_scheme: cv.algorithm,
            alpn: alpn,
            cert_subject: leaf.subject,
            cert_issuer: leaf.issuer,
            cert_dns_names: leaf.dns_names,
            cert_not_before: leaf.not_before,
            cert_not_after: leaf.not_after,
            chain_length: len(cert_msg.entries),
            cert_sha256: c::hex_encode(c::sha256(leaf.der)),
            spki_sha256: c::hex_encode(c::sha256(leaf.spki_der)),
            records_sent: io.records_sent,
            records_received: io.records_received,
            client_app: client_app_state,
            server_app: server_app_state,
            post_hs_pending: tls_client_pending_new(),
            peer_closed: [0],
            local_closed: [0],
            socket_open: [1],
            handshake_complete: true,
            rekey_limit: [tls_client_rekey_default_limit()],
            key_updates_sent: [0],
            key_updates_received: [0],
        },
    )
}

/// Connect to a TLS 1.3 server and complete the client handshake:
/// ClientHello -> ServerHello (HelloRetryRequest supported for secp256r1 when
/// the first key_share was X25519; HRR for an unoffered group or a group
/// already offered in key_share gives a clear Err) ->
/// EncryptedExtensions -> Certificate -> CertificateVerify -> Finished ->
/// client Finished. Certificate verification is always required: the leaf
/// chain must verify against the caller's trust store, match server_name
/// (DNS or IPv4) and be valid at unix_time with skew_seconds.
fn tls_client_connect(opts: TlsClientOptions) -> Result<TlsClientConnection, String> {
    if opts.connect_port < 1 || opts.connect_port > 65535 {
        return Result::Err("tls_client: port must be between 1 and 65535")
    }
    if opts.timeout_ms < 1 || opts.timeout_ms > 600000 {
        return Result::Err("tls_client: timeout_ms must be between 1 and 600000")
    }
    let store = tls_client_load_trust(opts)?
    let fd = match net::connect_timeout(opts.connect_host, opts.connect_port, opts.timeout_ms) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_client: connect failed: " + message)?,
    }
    let timeout_result = net::set_timeout(fd, opts.timeout_ms)
    if timeout_result.is_err() {
        let ignored = net::close(fd)
        let timeout_message = match timeout_result {
            Result::Ok(_) => "",
            Result::Err(message) => message,
        }
        return Result::Err("tls_client: set_timeout failed: " + timeout_message)
    }
    let io = TlsClientIo { fd: fd, records_sent: [0], records_received: [0] }
    let result = tls_client_do_handshake(io, opts, store)
    if result.is_err() {
        let ignored_close = net::close(fd)
        let handshake_message = match result {
            Result::Ok(_) => "",
            Result::Err(message) => message,
        }
        return Result::Err(handshake_message)
    }
    return Result::Ok(result.unwrap())
}

fn tls_client_send_key_update(
    conn: TlsClientConnection,
    request_update: Bool,
) -> Result<Bool, String> {
    if conn.local_closed[0] == 1 {
        return Result::Err("tls_client: connection is already closed locally")
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_client: socket is closed")
    }
    var req = 0
    if request_update {
        req = 1
    }
    let ku = tls::KeyUpdate { request_update: req }
    let raw = tls::encode_key_update(ku)?
    let rec = tls::record_encrypt(conn.client_app, tls::content_type_handshake, raw, 0)?
    let io = TlsClientIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    tls_client_write_record(io, rec)?
    tls::record_state_rotate(conn.client_app)?
    tls::set_at(conn.key_updates_sent, 0, conn.key_updates_sent[0] + 1)
    return Result::Ok(true)
}

/// Send a KeyUpdate when the current send key approaches its record limit.
/// The KeyUpdate itself is protected with the old key, then the send keys rotate.
fn tls_client_maybe_rekey(conn: TlsClientConnection) -> Result<Bool, String> {
    let limit = conn.rekey_limit[0]
    if limit < 1 || limit > tls_client_aes_gcm_hard_limit() {
        return Result::Err("tls_client: rekey limit is outside the allowed range")
    }
    if tls::record_state_seq(conn.client_app) >= limit - 1 {
        let sent = tls_client_send_key_update(conn, false)?
    }
    return Result::Ok(true)
}

fn tls_client_receive(conn: TlsClientConnection) -> Result<List<Int>, String> {
    if conn.peer_closed[0] == 1 {
        return Result::Ok([])
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_client: socket is closed")
    }
    let io = TlsClientIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    while true {
        if tls::record_state_seq(conn.server_app) >= tls_client_aes_gcm_hard_limit() {
            return Result::Err(
                "tls_client: server exceeded the AES-GCM per-key record limit without KeyUpdate",
            )
        }
        let avail = tls_client_pending_available(conn.post_hs_pending)
        if avail > 0 {
            if avail < 4 {
                let rec = tls_client_read_record(io)?
                if rec[0] != 23 {
                    return Result::Err(
                        "tls_client: unexpected plaintext record inside post-handshake message",
                    )
                }
                let plain = match tls::record_decrypt(conn.server_app, rec) {
                    Result::Ok(value) => value,
                    Result::Err(message) => Result::Err("tls_client: " + message)?,
                }
                if plain.inner_type != 22 {
                    return Result::Err(
                        "tls_client: unexpected record inside fragmented post-handshake message",
                    )
                }
                tls_client_pending_append(conn.post_hs_pending, plain.content)
            } else {
                let p = conn.post_hs_pending.pos[0]
                let blen = conn.post_hs_pending.data[p + 1] * 65536 +
                    conn.post_hs_pending.data[p + 2] * 256 +
                    conn.post_hs_pending.data[p + 3]
                if blen > 1048576 {
                    return Result::Err("tls_client: post-handshake message exceeds the 1 MiB limit")
                }
                if avail < 4 + blen {
                    let rec = tls_client_read_record(io)?
                    if rec[0] != 23 {
                        return Result::Err(
                            "tls_client: unexpected plaintext record inside post-handshake message",
                        )
                    }
                    let plain = match tls::record_decrypt(conn.server_app, rec) {
                        Result::Ok(value) => value,
                        Result::Err(message) => Result::Err("tls_client: " + message)?,
                    }
                    if plain.inner_type != 22 {
                        return Result::Err(
                            "tls_client: unexpected record inside fragmented post-handshake message",
                        )
                    }
                    tls_client_pending_append(conn.post_hs_pending, plain.content)
                } else {
                    let raw = slice(conn.post_hs_pending.data, p, p + 4 + blen)
                    tls::set_at(conn.post_hs_pending.pos, 0, p + 4 + blen)
                    let msg = match tls::decode_handshake(raw) {
                        Result::Ok(value) => value,
                        Result::Err(message) => Result::Err("tls_client: " + message)?,
                    }
                    if msg.kind == tls::handshake_new_session_ticket {
                        let parsed = match tls::decode_new_session_ticket(raw) {
                            Result::Ok(value) => value,
                            Result::Err(message) => Result::Err("tls_client: " + message)?,
                        }
                    } else if msg.kind == tls::handshake_key_update {
                        let ku = match tls::decode_key_update(raw) {
                            Result::Ok(value) => value,
                            Result::Err(message) => Result::Err("tls_client: " + message)?,
                        }
                        tls::record_state_rotate(conn.server_app)?
                        tls::set_at(conn.key_updates_received, 0, conn.key_updates_received[0] + 1)
                        if ku.request_update == 1 {
                            let sent = tls_client_send_key_update(conn, false)?
                        }
                    } else {
                        return Result::Err(
                            "tls_client: unexpected post-handshake handshake message " +
                                from_int(msg.kind),
                        )
                    }
                }
            }
        } else {
            let rec = tls_client_read_record(io)?
            if rec[0] != 23 {
                return Result::Err(
                    "tls_client: unexpected plaintext record type " + from_int(rec[0]) +
                        " after handshake",
                )
            }
            let plain = match tls::record_decrypt(conn.server_app, rec) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_client: " + message)?,
            }
            if plain.inner_type == 21 {
                let text = tls_client_alert_from_bytes(plain.content)?
                if len(plain.content) == 2 && plain.content[1] == 0 {
                    tls::set_at(conn.peer_closed, 0, 1)
                    return Result::Ok([])
                }
                return Result::Err("tls_client: server sent alert: " + text)
            }
            if plain.inner_type == 22 {
                tls_client_pending_append(conn.post_hs_pending, plain.content)
            } else if plain.inner_type == 23 {
                return Result::Ok(plain.content)
            } else {
                return Result::Err("tls_client: unknown encrypted inner content type")
            }
        }
    }
    return Result::Err("tls_client: unreachable receive state")
}

/// Decrypt and return the next application-data chunk. Returns an empty list
/// after the server's close_notify (check tls_client_peer_closed). NewSessionTicket
/// messages are validated and ignored. A server KeyUpdate is processed and
/// rotates the receive keys (and sends our own KeyUpdate when the server asked
/// for one); unknown post-handshake messages give a clear Err.
fn tls_client_read(conn: TlsClientConnection) -> Result<List<Int>, String> {
    return tls_client_receive(conn)
}

/// Read application data until the server sends close_notify. A TCP close
/// without close_notify is an error (truncated TLS stream).
fn tls_client_read_to_close(conn: TlsClientConnection) -> Result<List<Int>, String> {
    var out: List<Int> = []
    var done = false
    while !done {
        let chunk = tls_client_receive(conn)?
        if conn.peer_closed[0] == 1 {
            done = true
        } else if len(chunk) == 0 {
            done = true
        } else {
            var i = 0
            while i < len(chunk) {
                push(out, chunk[i] % 256)
                i = i + 1
            }
            if len(out) > 4194304 {
                return Result::Err("tls_client: response exceeds the 4 MiB limit")
            }
        }
    }
    return Result::Ok(out)
}

fn tls_client_send(conn: TlsClientConnection, data: List<Int>) -> Result<Int, String> {
    if conn.local_closed[0] == 1 {
        return Result::Err("tls_client: connection is already closed locally")
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_client: socket is closed")
    }
    let io = TlsClientIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    var offset = 0
    while offset < len(data) {
        let rekeyed = tls_client_maybe_rekey(conn)?
        let remaining = len(data) - offset
        var take = remaining
        if take > 16383 {
            take = 16383
        }
        let chunk = slice(data, offset, offset + take)
        let rec = tls::record_encrypt(conn.client_app, tls::content_type_application_data, chunk, 0)?
        tls_client_write_record(io, rec)?
        offset = offset + take
    }
    return Result::Ok(len(data))
}

fn tls_client_send_text(conn: TlsClientConnection, text: String) -> Result<Int, String> {
    return tls_client_send(conn, c::bytes_from_string(text))
}

/// Send an encrypted close_notify alert and close the TCP socket. Safe to call
/// after the peer has already sent close_notify.
fn tls_client_close(conn: TlsClientConnection) -> Result<Bool, String> {
    if conn.local_closed[0] == 1 {
        return Result::Ok(true)
    }
    if conn.socket_open[0] == 1 {
        let rekeyed = tls_client_maybe_rekey(conn)?
        let rec = tls::record_close_notify(conn.client_app)?
        let io = TlsClientIo {
            fd: conn.fd,
            records_sent: conn.records_sent,
            records_received: conn.records_received,
        }
        tls_client_write_record(io, rec)?
        let closed = net::close(conn.fd)
        tls::set_at(conn.socket_open, 0, 0)
        tls::set_at(conn.local_closed, 0, 1)
        if closed.is_ok() {
            return Result::Ok(true)
        }
        let close_message = match closed {
            Result::Ok(_) => "",
            Result::Err(message) => message,
        }
        return Result::Err("tls_client: socket close failed: " + close_message)
    }
    tls::set_at(conn.local_closed, 0, 1)
    return Result::Ok(true)
}

fn tls_client_peer_closed(conn: TlsClientConnection) -> Bool {
    return conn.peer_closed[0] == 1
}

fn tls_client_records_sent(conn: TlsClientConnection) -> Int {
    return conn.records_sent[0]
}

fn tls_client_records_received(conn: TlsClientConnection) -> Int {
    return conn.records_received[0]
}

/// Send a KeyUpdate with request_update = 0 or 1 and rotate our send keys.
fn tls_client_key_update(conn: TlsClientConnection, request_update: Bool) -> Result<Bool, String> {
    return tls_client_send_key_update(conn, request_update)
}

fn tls_client_key_updates_sent(conn: TlsClientConnection) -> Int {
    return conn.key_updates_sent[0]
}

fn tls_client_key_updates_received(conn: TlsClientConnection) -> Int {
    return conn.key_updates_received[0]
}

/// Lower the automatic rekey threshold (for tests or stricter policy). The
/// value must stay between 1 and the conservative hard AES-GCM cap.
fn tls_client_set_rekey_limit(conn: TlsClientConnection, limit: Int) -> Result<Bool, String> {
    if limit < 1 || limit > tls_client_aes_gcm_hard_limit() {
        return Result::Err("tls_client: rekey limit is outside the allowed range")
    }
    tls::set_at(conn.rekey_limit, 0, limit)
    return Result::Ok(true)
}

fn tls_client_rekey_limit(conn: TlsClientConnection) -> Int {
    return conn.rekey_limit[0]
}
`,tls_server:`// std/tls_server (v0.42): a real TLS 1.3 server state machine over std/net.
// Native only: socket calls come from std/net (POSIX sockets). It uses
// TLS_AES_128_GCM_SHA256 (0x1301) only, X25519 and P-256 (secp256r1) key
// shares with HelloRetryRequest, and signs with Ed25519 (0x0807) or ECDSA
// P-256 (0x0403) from a parsed private key. RSA signing is not implemented in
// v0.42. No PSK/session resumption, no client certificates and no
// renegotiation: post-handshake ClientHello messages are refused.
import std::net
import std::crypto as c
import std::tls
import std::sig
import std::x509 as x
import std::io

fn tls_server_cipher_aes_128_gcm_sha256() -> Int {
    return 4865
}

fn tls_server_group_x25519() -> Int {
    return 29
}

fn tls_server_group_secp256r1() -> Int {
    return 23
}

fn tls_server_version_tls13() -> Int {
    return 772
}

fn tls_server_rekey_default_limit() -> Int {
    return 1048576
}

/// Conservative hard cap below the RFC 8446 section 5.5 AES-GCM limit.
fn tls_server_aes_gcm_hard_limit() -> Int {
    return 16777216
}

/// Signature schemes this server can produce: ECDSA P-256 SHA-256 and Ed25519.
/// RSA schemes 0x0804/0x0401 are not produced because RSA signing is not
/// implemented in v0.42.
fn tls_server_signature_schemes() -> List<Int> {
    return [1027, 2055]
}

fn tls_server_scheme_for_key(kind: String) -> Result<Int, String> {
    if kind == "p256" {
        return Result::Ok(1027)
    }
    if kind == "ed25519" {
        return Result::Ok(2055)
    }
    return Result::Err(
        "tls_server: unsupported certificate key type \`" + kind +
            "\` (only P-256 and Ed25519 sign in v0.42)",
    )
}

fn tls_server_scheme_offered(schemes: List<Int>, scheme: Int) -> Bool {
    var i = 0
    while i < len(schemes) {
        if schemes[i] == scheme {
            return true
        }
        i = i + 1
    }
    return false
}

fn tls_server_contains_u16(values: List<Int>, want: Int) -> Bool {
    var i = 0
    while i < len(values) {
        if values[i] == want {
            return true
        }
        i = i + 1
    }
    return false
}

struct TlsServerCredentials {
    chain: List<List<Int>>,
    leaf_subject: String,
    leaf_issuer: String,
    leaf_dns_names: List<String>,
    leaf_not_before: Int,
    leaf_not_after: Int,
    leaf_der: List<Int>,
    cert_sha256: String,
    spki_sha256: String,
    key: sig::PrivateKey,
    key_kind: String,
    sig_scheme: Int,
}

/// Build server credentials from certificate PEM text (leaf first, optional
/// intermediates) and private key PEM text (PKCS#8 or SEC1 for Ed25519/P-256).
/// The private key is checked against the leaf certificate SPKI before any
/// handshake can start. RSA keys and unknown curves are refused.
fn tls_server_credentials(
    cert_pem: String,
    key_pem: String,
) -> Result<TlsServerCredentials, String> {
    let blocks = match x::split_pem_blocks(cert_pem) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: certificate: " + message)?,
    }
    if len(blocks) == 0 {
        return Result::Err("tls_server: no certificate found")
    }
    let leaf = match x::parse_der_certificate(blocks[0]) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: certificate: " + message)?,
    }
    var chain: List<List<Int>> = []
    push(chain, blocks[0])
    var i = 1
    while i < len(blocks) {
        let parsed = match x::parse_der_certificate(blocks[i]) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: certificate: " + message)?,
        }
        push(chain, blocks[i])
        i = i + 1
    }
    let key = match sig::parse_private_key_pem(key_pem) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: invalid private key: " + message)?,
    }
    if leaf.key_kind != "p256" && leaf.key_kind != "ed25519" {
        return Result::Err(
            "tls_server: certificate public key type \`" + leaf.key_kind +
                "\` cannot sign in v0.42 (only P-256 and Ed25519 are supported)",
        )
    }
    if key.kind != leaf.key_kind {
        return Result::Err(
            "tls_server: private key type \`" + key.kind + "\` does not match certificate key type \`" +
                leaf.key_kind +
                "\`",
        )
    }
    let matches = match sig::private_key_matches_public(key, leaf.key_bytes) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    if !matches {
        return Result::Err("tls_server: private key does not match the certificate public key")
    }
    let scheme = tls_server_scheme_for_key(key.kind)?
    return Result::Ok(
        TlsServerCredentials {
            chain: chain,
            leaf_subject: leaf.subject,
            leaf_issuer: leaf.issuer,
            leaf_dns_names: leaf.dns_names,
            leaf_not_before: leaf.not_before,
            leaf_not_after: leaf.not_after,
            leaf_der: leaf.der,
            cert_sha256: c::hex_encode(c::sha256(leaf.der)),
            spki_sha256: c::hex_encode(c::sha256(leaf.spki_der)),
            key: key,
            key_kind: key.kind,
            sig_scheme: scheme,
        },
    )
}

/// Load certificate and key files and validate them. Unreadable files, bad
/// keys, bad certificates and key/certificate mismatches return clear Errs.
fn tls_server_load_credentials(
    cert_path: String,
    key_path: String,
) -> Result<TlsServerCredentials, String> {
    let cert_file = io::read_file(cert_path)
    if cert_file.is_err() {
        let msg = match cert_file {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err(
            "tls_server: could not read certificate file \`" + cert_path + "\`: " + msg,
        )
    }
    let cert_pem = match cert_file {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    let key_file = io::read_file(key_path)
    if key_file.is_err() {
        let msg = match key_file {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err("tls_server: could not read private key file \`" + key_path + "\`: " + msg)
    }
    let key_pem = match key_file {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    return tls_server_credentials(cert_pem, key_pem)
}

struct TlsServerIo {
    fd: Int,
    records_sent: List<Int>,
    records_received: List<Int>,
}

struct TlsServerPending {
    data: List<Int>,
    pos: List<Int>,
}

struct TlsServerRaw {
    kind: Int,
    raw: List<Int>,
}

struct TlsServerClientHelloInfo {
    hello: tls::ClientHello,
    sni_present: Bool,
    server_name: String,
    supported_groups: List<Int>,
    shares: List<tls::KeyShareEntry>,
    offered_sigs: List<Int>,
    alpn: String,
}

struct TlsServerConnection {
    fd: Int,
    server_name: String,
    cipher_suite: Int,
    group: Int,
    sig_scheme: Int,
    alpn: String,
    cert_subject: String,
    cert_issuer: String,
    cert_dns_names: List<String>,
    cert_not_before: Int,
    cert_not_after: Int,
    cert_sha256: String,
    spki_sha256: String,
    chain_length: Int,
    records_sent: List<Int>,
    records_received: List<Int>,
    server_app: tls::RecordState,
    client_app: tls::RecordState,
    post_hs_pending: TlsServerPending,
    peer_closed: List<Int>,
    local_closed: List<Int>,
    socket_open: List<Int>,
    handshake_complete: Bool,
    rekey_limit: List<Int>,
    key_updates_sent: List<Int>,
    key_updates_received: List<Int>,
}

fn tls_server_pending_new() -> TlsServerPending {
    return TlsServerPending { data: [], pos: [0] }
}

fn tls_server_pending_available(p: TlsServerPending) -> Int {
    return len(p.data) - p.pos[0]
}

fn tls_server_pending_append(p: TlsServerPending, bytes: List<Int>) {
    var i = 0
    while i < len(bytes) {
        push(p.data, bytes[i] % 256)
        i = i + 1
    }
}

fn tls_server_alert_name(desc: Int) -> String {
    if desc == 0 {
        return "close_notify"
    }
    if desc == 10 {
        return "unexpected_message"
    }
    if desc == 20 {
        return "bad_record_mac"
    }
    if desc == 40 {
        return "handshake_failure"
    }
    if desc == 47 {
        return "illegal_parameter"
    }
    if desc == 50 {
        return "decode_error"
    }
    if desc == 51 {
        return "decrypt_error"
    }
    if desc == 70 {
        return "protocol_version"
    }
    if desc == 71 {
        return "insufficient_security"
    }
    if desc == 80 {
        return "internal_error"
    }
    if desc == 109 {
        return "missing_extension"
    }
    if desc == 120 {
        return "no_application_protocol"
    }
    return "unknown"
}

fn tls_server_alert_from_bytes(bytes: List<Int>) -> Result<String, String> {
    if len(bytes) != 2 {
        return Result::Err("tls_server: malformed alert record")
    }
    let level = bytes[0]
    let desc = bytes[1]
    if level != 1 && level != 2 {
        return Result::Err("tls_server: malformed alert level")
    }
    return Result::Ok(
        "level " + from_int(level) + " description " + from_int(desc) + " (" +
            tls_server_alert_name(desc) +
            ")",
    )
}

fn tls_server_read_exact(io: TlsServerIo, n: Int) -> Result<List<Int>, String> {
    if n < 0 || n > 1048576 {
        return Result::Err("tls_server: invalid read size")
    }
    var out: List<Int> = []
    while len(out) < n {
        let want = n - len(out)
        let chunk = match net::read_bytes(io.fd, want) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: socket read failed: " + message)?,
        }
        if len(chunk) == 0 {
            return Result::Err("tls_server: connection closed before end of TLS record")
        }
        var i = 0
        while i < len(chunk) {
            push(out, chunk[i] % 256)
            i = i + 1
        }
    }
    return Result::Ok(out)
}

/// Read one complete TLS record (5-byte header plus body). Records over the
/// RFC 8446 limit (2^14 + 256 ciphertext bytes) or with a bad type/version are
/// refused before reading the body.
fn tls_server_read_record(io: TlsServerIo) -> Result<List<Int>, String> {
    let head = tls_server_read_exact(io, 5)?
    let typ = head[0]
    if typ != 20 && typ != 21 && typ != 22 && typ != 23 {
        return Result::Err("tls_server: unexpected TLS record type " + from_int(typ))
    }
    // RFC 8446 section 5.1: legacy_record_version is 0x0303, except the
    // initial ClientHello record may use 0x0301 for middlebox compatibility.
    if head[1] != 3 || head[2] != 1 && head[2] != 3 {
        return Result::Err("tls_server: unexpected TLS record version")
    }
    let body_len = head[3] * 256 + head[4]
    if body_len == 0 {
        return Result::Err("tls_server: empty TLS record")
    }
    if body_len > 16640 {
        return Result::Err("tls_server: TLS record exceeds the 16640-byte limit")
    }
    let body = tls_server_read_exact(io, body_len)?
    tls::set_at(io.records_received, 0, io.records_received[0] + 1)
    var out: List<Int> = []
    var i = 0
    while i < 5 {
        push(out, head[i])
        i = i + 1
    }
    i = 0
    while i < len(body) {
        push(out, body[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn tls_server_write_record(io: TlsServerIo, record: List<Int>) -> Result<Bool, String> {
    if len(record) < 5 || len(record) > 16645 {
        return Result::Err("tls_server: invalid outgoing TLS record size")
    }
    let written = net::write_all_bytes(io.fd, record)
    if written.is_ok() {
        tls::set_at(io.records_sent, 0, io.records_sent[0] + 1)
        return Result::Ok(true)
    }
    let write_message = match written {
        Result::Ok(_) => "",
        Result::Err(message) => message,
    }
    return Result::Err("tls_server: socket write failed: " + write_message)
}

fn tls_server_write_plain(io: TlsServerIo, handshake: List<Int>) -> Result<Bool, String> {
    if len(handshake) == 0 || len(handshake) > 16384 {
        return Result::Err("tls_server: plaintext handshake record too large")
    }
    var rec: List<Int> = [
        tls::content_type_handshake,
        3,
        3,
        len(handshake) / 256,
        len(handshake) % 256,
    ]
    var i = 0
    while i < len(handshake) {
        push(rec, handshake[i] % 256)
        i = i + 1
    }
    return tls_server_write_record(io, rec)
}

/// Read the next plaintext handshake message before ServerHello. A plaintext
/// alert is reported as an error; compat ChangeCipherSpec is accepted only in
/// its exact form (type 20, version 0x0303, one byte 0x01); any other
/// plaintext record type is refused.
fn tls_server_next_plain_message(
    io: TlsServerIo,
    pending: TlsServerPending,
) -> Result<TlsServerRaw, String> {
    while true {
        let avail = tls_server_pending_available(pending)
        if avail >= 4 {
            let p = pending.pos[0]
            let body_len = pending.data[p + 1] * 65536 + pending.data[p + 2] * 256 +
                pending.data[p + 3]
            if body_len > 1048576 {
                return Result::Err("tls_server: handshake message exceeds the 1 MiB limit")
            }
            if avail >= 4 + body_len {
                let raw = slice(pending.data, p, p + 4 + body_len)
                tls::set_at(pending.pos, 0, p + 4 + body_len)
                return Result::Ok(TlsServerRaw { kind: raw[0], raw: raw })
            }
        }
        let rec = tls_server_read_record(io)?
        let typ = rec[0]
        let body = slice(rec, 5, len(rec))
        if typ == 20 {
            if len(rec) != 6 || rec[5] != 1 {
                return Result::Err(
                    "tls_server: unexpected plaintext ChangeCipherSpec before ServerHello",
                )
            }
            // Compatibility-mode dummy CCS; ignored, does not change keys.
        } else if typ == 21 {
            let text = tls_server_alert_from_bytes(body)?
            return Result::Err("tls_server: client sent alert before ServerHello: " + text)
        } else if typ != 22 {
            return Result::Err(
                "tls_server: unexpected plaintext record type " + from_int(typ) +
                    " before ServerHello",
            )
        } else {
            tls_server_pending_append(pending, body)
        }
    }
    return Result::Err("tls_server: unreachable plaintext read state")
}

/// Read the next handshake message protected by \`state\`. ChangeCipherSpec is
/// accepted only once, only when allow_ccs[0] == 1, and only in its exact
/// compatibility form. Plaintext handshake/alert/binary records after
/// ServerHello, application data during the handshake, and bad MACs fail
/// closed.
fn tls_server_next_encrypted_handshake(
    io: TlsServerIo,
    state: tls::RecordState,
    pending: TlsServerPending,
    allow_ccs: List<Int>,
) -> Result<TlsServerRaw, String> {
    while true {
        let avail = tls_server_pending_available(pending)
        if avail >= 4 {
            let p = pending.pos[0]
            let body_len = pending.data[p + 1] * 65536 + pending.data[p + 2] * 256 +
                pending.data[p + 3]
            if body_len > 1048576 {
                return Result::Err("tls_server: handshake message exceeds the 1 MiB limit")
            }
            if avail >= 4 + body_len {
                let raw = slice(pending.data, p, p + 4 + body_len)
                tls::set_at(pending.pos, 0, p + 4 + body_len)
                return Result::Ok(TlsServerRaw { kind: raw[0], raw: raw })
            }
        }
        let rec = tls_server_read_record(io)?
        if rec[2] != 3 {
            return Result::Err("tls_server: encrypted TLS record version must be 0x0303")
        }
        let typ = rec[0]
        if typ == 20 {
            if allow_ccs[0] == 1 && len(rec) == 6 && rec[5] == 1 {
                tls::set_at(allow_ccs, 0, 0)
            } else {
                return Result::Err(
                    "tls_server: unexpected plaintext ChangeCipherSpec after ServerHello",
                )
            }
        } else if typ == 21 {
            let text = tls_server_alert_from_bytes(slice(rec, 5, len(rec)))?
            return Result::Err("tls_server: unexpected plaintext alert after ServerHello: " + text)
        } else if typ != 23 {
            return Result::Err(
                "tls_server: unexpected plaintext record type " + from_int(typ) +
                    " after ServerHello",
            )
        } else {
            let plain = match tls::record_decrypt(state, rec) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if plain.inner_type == 21 {
                let text = tls_server_alert_from_bytes(plain.content)?
                return Result::Err("tls_server: client sent alert: " + text)
            }
            if plain.inner_type == 22 {
                tls_server_pending_append(pending, plain.content)
            } else if plain.inner_type == 23 {
                return Result::Err("tls_server: unexpected application data during handshake")
            } else {
                return Result::Err("tls_server: unknown encrypted inner content type")
            }
        }
    }
    return Result::Err("tls_server: unreachable encrypted handshake read state")
}

fn tls_server_generate_key(group: Int) -> Result<List<Int>, String> {
    if group == tls_server_group_x25519() {
        let raw = match c::random_bytes(32) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: " + message)?,
        }
        return Result::Ok(raw)
    }
    if group == tls_server_group_secp256r1() {
        var attempt = 0
        while attempt < 32 {
            let raw = match c::random_bytes(32) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            let valid = sig::p256_public_key_from_private(raw)
            if valid.is_ok() {
                return Result::Ok(raw)
            }
            attempt = attempt + 1
        }
        return Result::Err("tls_server: could not generate a valid P-256 private key")
    }
    return Result::Err(
        "tls_server: unsupported key share group 0x" + c::hex_encode([group / 256, group % 256]),
    )
}

fn tls_server_public_for_group(group: Int, private: List<Int>) -> Result<List<Int>, String> {
    if group == tls_server_group_x25519() {
        let public = match c::x25519_public(private) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: " + message)?,
        }
        return Result::Ok(public)
    }
    if group == tls_server_group_secp256r1() {
        let public = match sig::p256_public_key_from_private(private) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: " + message)?,
        }
        return Result::Ok(public)
    }
    return Result::Err(
        "tls_server: unsupported key share group 0x" + c::hex_encode([group / 256, group % 256]),
    )
}

fn tls_server_shared_secret(
    group: Int,
    private: List<Int>,
    peer_public: List<Int>,
) -> Result<List<Int>, String> {
    if group == tls_server_group_x25519() {
        let shared = match c::x25519_shared(private, peer_public) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err(
                "tls_server: client X25519 key share rejected: " + message,
            )?,
        }
        return Result::Ok(shared)
    }
    if group == tls_server_group_secp256r1() {
        let shared = match sig::p256_ecdh(private, peer_public) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err(
                "tls_server: client P-256 key share rejected: " + message,
            )?,
        }
        return Result::Ok(shared)
    }
    return Result::Err(
        "tls_server: unsupported key share group 0x" + c::hex_encode([group / 256, group % 256]),
    )
}

fn tls_server_extension_seen(seen_kinds: List<Int>, kind: Int) -> Bool {
    var i = 0
    while i < len(seen_kinds) {
        if seen_kinds[i] == kind {
            return true
        }
        i = i + 1
    }
    return false
}

fn tls_server_u16_list_has_duplicates(values: List<Int>) -> Bool {
    var i = 0
    while i < len(values) {
        var j = i + 1
        while j < len(values) {
            if values[i] == values[j] {
                return true
            }
            j = j + 1
        }
        i = i + 1
    }
    return false
}

/// Strict ClientHello parser: legacy_version 0x0303, 32-byte random, session
/// id at most 32 bytes, non-empty even cipher suite list, null-only
/// compression, unique extensions, TLS 1.3 in supported_versions, valid SNI,
/// supported_groups, key_share (with strict lengths for X25519/P-256),
/// signature_algorithms and ALPN. Malformed or duplicate known extensions give
/// clear Errs. Unknown extensions are ignored, except that pre_shared_key is
/// parsed for shape and ignored because PSK resumption is not supported.
fn tls_server_parse_client_hello(raw: List<Int>) -> Result<TlsServerClientHelloInfo, String> {
    let ch = match tls::decode_client_hello(raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    if len(ch.compression_methods) != 1 || ch.compression_methods[0] != 0 {
        return Result::Err("tls_server: ClientHello compression_methods must be null only")
    }
    var seen_kinds: List<Int> = []
    var seen_versions = false
    var offers_tls13 = false
    var seen_groups = false
    var supported_groups: List<Int> = []
    var seen_sigs = false
    var offered_sigs: List<Int> = []
    var seen_shares = false
    var shares: List<tls::KeyShareEntry> = []
    var seen_sni = false
    var server_name = ""
    var seen_alpn = false
    var alpn = ""
    var i = 0
    while i < len(ch.extensions) {
        let ext = ch.extensions[i]
        if tls_server_extension_seen(seen_kinds, ext.kind) {
            return Result::Err("tls_server: duplicate ClientHello extension " + from_int(ext.kind))
        }
        push(seen_kinds, ext.kind)
        if ext.kind == tls::extension_type_server_name {
            seen_sni = true
            let host = match tls::parse_server_name(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if len(host) == 0 {
                return Result::Err("tls_server: empty SNI host_name in ClientHello")
            }
            server_name = host
        } else if ext.kind == tls::extension_type_supported_groups {
            seen_groups = true
            supported_groups = match tls::parse_u16_list(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if len(supported_groups) == 0 {
                return Result::Err("tls_server: empty supported_groups in ClientHello")
            }
            if tls_server_u16_list_has_duplicates(supported_groups) {
                return Result::Err("tls_server: duplicate group in ClientHello supported_groups")
            }
        } else if ext.kind == tls::extension_type_signature_algorithms {
            seen_sigs = true
            offered_sigs = match tls::parse_u16_list(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if len(offered_sigs) == 0 {
                return Result::Err("tls_server: empty signature_algorithms in ClientHello")
            }
            if tls_server_u16_list_has_duplicates(offered_sigs) {
                return Result::Err(
                    "tls_server: duplicate scheme in ClientHello signature_algorithms",
                )
            }
        } else if ext.kind == tls::extension_type_alpn {
            seen_alpn = true
            let protos = match tls::parse_alpn(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            var found = false
            var j = 0
            while j < len(protos) {
                if protos[j] == "http/1.1" {
                    found = true
                }
                j = j + 1
            }
            if !found {
                return Result::Err(
                    "tls_server: client ALPN offer does not include http/1.1 (no_application_protocol)",
                )
            }
            alpn = "http/1.1"
        } else if ext.kind == tls::extension_type_supported_versions {
            seen_versions = true
            let versions = match tls::parse_supported_versions_client(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if tls_server_u16_list_has_duplicates(versions) {
                return Result::Err(
                    "tls_server: duplicate version in ClientHello supported_versions",
                )
            }
            offers_tls13 = tls_server_contains_u16(versions, tls_server_version_tls13())
        } else if ext.kind == tls::extension_type_key_share {
            seen_shares = true
            shares = match tls::parse_client_key_share(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            var seen_groups_in_share: List<Int> = []
            var j = 0
            while j < len(shares) {
                let entry = shares[j]
                if tls_server_extension_seen(seen_groups_in_share, entry.group) {
                    return Result::Err(
                        "tls_server: duplicate key_share group 0x" +
                            c::hex_encode([entry.group / 256, entry.group % 256]),
                    )
                }
                push(seen_groups_in_share, entry.group)
                if entry.group == tls_server_group_x25519() {
                    if len(entry.key_exchange) != 32 {
                        return Result::Err("tls_server: X25519 key share must be 32 bytes")
                    }
                } else if entry.group == tls_server_group_secp256r1() {
                    if len(entry.key_exchange) != 65 || entry.key_exchange[0] != 4 {
                        return Result::Err(
                            "tls_server: P-256 key share must be a 65-byte uncompressed point",
                        )
                    }
                }
                j = j + 1
            }
        } else if ext.kind == tls::extension_type_pre_shared_key {
            let _stub = match tls::parse_pre_shared_key_stub(ext.data) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
        }
        i = i + 1
    }
    if !seen_versions || !offers_tls13 {
        return Result::Err("tls_server: client does not offer TLS 1.3 (supported_versions)")
    }
    if !seen_sigs {
        return Result::Err("tls_server: ClientHello is missing signature_algorithms")
    }
    if seen_shares && !seen_groups {
        return Result::Err("tls_server: ClientHello key_share without supported_groups")
    }
    return Result::Ok(
        TlsServerClientHelloInfo {
            hello: ch,
            sni_present: seen_sni,
            server_name: server_name,
            supported_groups: supported_groups,
            shares: shares,
            offered_sigs: offered_sigs,
            alpn: alpn,
        },
    )
}

fn tls_server_share_for_group(
    shares: List<tls::KeyShareEntry>,
    group: Int,
) -> Result<List<Int>, String> {
    var i = 0
    while i < len(shares) {
        if shares[i].group == group {
            return Result::Ok(shares[i].key_exchange)
        }
        i = i + 1
    }
    return Result::Err(
        "tls_server: ClientHello has no key_share for group 0x" +
            c::hex_encode([group / 256, group % 256]),
    )
}

fn tls_server_choose_share_group(shares: List<tls::KeyShareEntry>) -> Int {
    if tls_server_u16_contains_share(shares, tls_server_group_x25519()) {
        return tls_server_group_x25519()
    }
    if tls_server_u16_contains_share(shares, tls_server_group_secp256r1()) {
        return tls_server_group_secp256r1()
    }
    return 0
}

fn tls_server_u16_contains_share(shares: List<tls::KeyShareEntry>, group: Int) -> Bool {
    var i = 0
    while i < len(shares) {
        if shares[i].group == group {
            return true
        }
        i = i + 1
    }
    return false
}

fn tls_server_choose_retry_group(groups: List<Int>) -> Int {
    if tls_server_contains_u16(groups, tls_server_group_x25519()) {
        return tls_server_group_x25519()
    }
    if tls_server_contains_u16(groups, tls_server_group_secp256r1()) {
        return tls_server_group_secp256r1()
    }
    return 0
}

fn tls_server_build_server_hello(
    hello_random: List<Int>,
    session_id: List<Int>,
    extensions: List<tls::Extension>,
) -> Result<List<Int>, String> {
    let sh = tls::ServerHello {
        hello_random: hello_random,
        session_id_echo: session_id,
        cipher_suite: tls_server_cipher_aes_128_gcm_sha256(),
        compression_method: 0,
        extensions: extensions,
    }
    return tls::encode_server_hello(sh)
}

fn tls_server_send_encrypted_handshake(
    io: TlsServerIo,
    state: tls::RecordState,
    raw: List<Int>,
) -> Result<Bool, String> {
    let rec = tls::record_encrypt(state, tls::content_type_handshake, raw, 0)?
    return tls_server_write_record(io, rec)
}

fn tls_server_do_handshake(
    io: TlsServerIo,
    creds: TlsServerCredentials,
) -> Result<TlsServerConnection, String> {
    let transcript = tls::transcript_new
    let plain_pending = tls_server_pending_new()
    let raw_ch1 = tls_server_next_plain_message(io, plain_pending)?
    if raw_ch1.kind != tls::handshake_client_hello {
        return Result::Err(
            "tls_server: expected ClientHello, got handshake type " + from_int(raw_ch1.kind),
        )
    }
    let ch1 = tls_server_parse_client_hello(raw_ch1.raw)?
    if tls_server_pending_available(plain_pending) != 0 {
        return Result::Err("tls_server: unexpected extra handshake bytes after ClientHello")
    }
    if !tls_server_scheme_offered(ch1.offered_sigs, creds.sig_scheme) {
        return Result::Err(
            "tls_server: client did not offer signature scheme 0x" +
                c::hex_encode([creds.sig_scheme / 256, creds.sig_scheme % 256]) +
                " for the certificate key (" +
                creds.key_kind +
                ")",
        )
    }
    tls::transcript_update(transcript, raw_ch1.raw)
    let group1 = tls_server_choose_share_group(ch1.shares)
    var active = ch1
    var final_group = group1
    if final_group == 0 {
        // HelloRetryRequest when the client supports one of our groups but did
        // not send a usable key share for it.
        let retry_group = tls_server_choose_retry_group(ch1.supported_groups)
        if retry_group == 0 {
            return Result::Err(
                "tls_server: client offered no supported key share group (need X25519 or secp256r1)",
            )
        }
        let hrr_raw = tls_server_build_server_hello(
            tls::hello_retry_request_random,
            ch1.hello.session_id,
            [
                tls::extension_supported_versions_server(tls_server_version_tls13()),
                tls::extension_hello_retry_key_share(retry_group),
            ],
        )?
        tls::transcript_add_hello_retry_request(transcript, hrr_raw)?
        tls_server_write_plain(io, hrr_raw)?
        let raw_ch2 = tls_server_next_plain_message(io, plain_pending)?
        if raw_ch2.kind != tls::handshake_client_hello {
            return Result::Err(
                "tls_server: expected second ClientHello after HelloRetryRequest, got handshake type " +
                    from_int(raw_ch2.kind),
            )
        }
        let ch2 = tls_server_parse_client_hello(raw_ch2.raw)?
        if tls_server_pending_available(plain_pending) != 0 {
            return Result::Err(
                "tls_server: unexpected extra handshake bytes after second ClientHello",
            )
        }
        if !c::constant_time_eq(ch2.hello.hello_random, ch1.hello.hello_random) {
            return Result::Err("tls_server: second ClientHello changed hello_random")
        }
        if !c::constant_time_eq(ch2.hello.session_id, ch1.hello.session_id) {
            return Result::Err("tls_server: second ClientHello changed session_id")
        }
        if !c::constant_time_eq(ch2.hello.cipher_suites, ch1.hello.cipher_suites) {
            return Result::Err("tls_server: second ClientHello changed cipher_suites")
        }
        if !tls_server_contains_u16(ch2.supported_groups, retry_group) {
            return Result::Err(
                "tls_server: second ClientHello dropped the requested supported_group",
            )
        }
        if !tls_server_u16_contains_share(ch2.shares, retry_group) {
            return Result::Err(
                "tls_server: second ClientHello did not include the requested key_share group 0x" +
                    c::hex_encode([retry_group / 256, retry_group % 256]),
            )
        }
        if !tls_server_scheme_offered(ch2.offered_sigs, creds.sig_scheme) {
            return Result::Err(
                "tls_server: second ClientHello dropped the required signature scheme",
            )
        }
        tls::transcript_update(transcript, raw_ch2.raw)
        active = ch2
        final_group = retry_group
    }
    let client_share = tls_server_share_for_group(active.shares, final_group)?
    let server_private = tls_server_generate_key(final_group)?
    let server_public = tls_server_public_for_group(final_group, server_private)?
    let shared = tls_server_shared_secret(final_group, server_private, client_share)?
    let server_random = match c::random_bytes(32) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    let sh_raw = tls_server_build_server_hello(
        server_random,
        active.hello.session_id,
        [
            tls::extension_supported_versions_server(tls_server_version_tls13()),
            tls::extension_key_share_server(final_group, server_public)?,
        ],
    )?
    tls_server_write_plain(io, sh_raw)?
    tls::transcript_update(transcript, sh_raw)
    let early = tls::early_secret([])
    let hs_secret = tls::handshake_secret(early, shared)?
    let th_sh = tls::transcript_hash(transcript)
    let server_hs_secret = tls::server_handshake_traffic_secret(hs_secret, th_sh)?
    let client_hs_secret = tls::client_handshake_traffic_secret(hs_secret, th_sh)?
    let server_hs_state = tls::record_state(tls::traffic_keys(server_hs_secret)?)
    let client_hs_state = tls::record_state(tls::traffic_keys(client_hs_secret)?)
    let hs_pending = tls_server_pending_new()
    let allow_ccs = [1]
    // EncryptedExtensions
    var ee_exts: List<tls::Extension> = []
    if active.sni_present {
        push(ee_exts, tls::Extension { kind: tls::extension_type_server_name, data: [] })
    }
    if len(active.alpn) > 0 {
        let alpn_ext = match tls::extension_alpn_protocols([active.alpn]) {
            Result::Ok(value) => value,
            Result::Err(message) => Result::Err("tls_server: " + message)?,
        }
        push(ee_exts, alpn_ext)
    }
    let ee_raw = match tls::encode_encrypted_extensions(tls::EncryptedExtensions { extensions: ee_exts }) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    tls_server_send_encrypted_handshake(io, server_hs_state, ee_raw)?
    tls::transcript_update(transcript, ee_raw)
    // Certificate (leaf first, each entry with empty extensions)
    var chain_entries: List<tls::CertificateEntry> = []
    var ci = 0
    while ci < len(creds.chain) {
        push(chain_entries, tls::CertificateEntry { cert_data: creds.chain[ci], extensions: [] })
        ci = ci + 1
    }
    let cert_raw = match tls::encode_certificate(
        tls::CertificateMessage { request_context: [], entries: chain_entries },
    ) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    tls_server_send_encrypted_handshake(io, server_hs_state, cert_raw)?
    tls::transcript_update(transcript, cert_raw)
    // CertificateVerify
    let cv_input = match tls::server_certificate_verify_input(tls::transcript_hash(transcript)) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    let signature = match sig::sign_dispatched(creds.sig_scheme, creds.key, cv_input) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    let cv_raw = match tls::encode_certificate_verify(
        tls::CertificateVerify { algorithm: creds.sig_scheme, signature: signature },
    ) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    tls_server_send_encrypted_handshake(io, server_hs_state, cv_raw)?
    tls::transcript_update(transcript, cv_raw)
    // Server Finished
    let server_fin_data = match tls::verify_data(server_hs_secret, tls::transcript_hash(transcript)) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    let server_fin_raw = match tls::encode_finished(tls::Finished { verify_data: server_fin_data }) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    tls_server_send_encrypted_handshake(io, server_hs_state, server_fin_raw)?
    tls::transcript_update(transcript, server_fin_raw)
    let th_server_finished = tls::transcript_hash(transcript)
    let master = tls::master_secret(hs_secret)?
    let client_app_secret = tls::client_application_traffic_secret(master, th_server_finished)?
    let server_app_secret = tls::server_application_traffic_secret(master, th_server_finished)?
    let client_app_state = tls::record_state(tls::traffic_keys(client_app_secret)?)
    let server_app_state = tls::record_state(tls::traffic_keys(server_app_secret)?)
    // Client Finished, encrypted under the client handshake traffic keys.
    let raw_cfin = tls_server_next_encrypted_handshake(io, client_hs_state, hs_pending, allow_ccs)?
    if raw_cfin.kind != tls::handshake_finished {
        return Result::Err(
            "tls_server: expected client Finished, got handshake type " + from_int(raw_cfin.kind),
        )
    }
    let client_fin = match tls::decode_finished(raw_cfin.raw) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    if tls_server_pending_available(hs_pending) != 0 {
        return Result::Err("tls_server: unexpected extra handshake bytes after client Finished")
    }
    let expected_client_fin = match tls::verify_data(client_hs_secret, th_server_finished) {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err("tls_server: " + message)?,
    }
    if !c::constant_time_eq(client_fin.verify_data, expected_client_fin) {
        return Result::Err("tls_server: client Finished verification failed")
    }
    tls::transcript_update(transcript, raw_cfin.raw)
    return Result::Ok(
        TlsServerConnection {
            fd: io.fd,
            server_name: active.server_name,
            cipher_suite: tls_server_cipher_aes_128_gcm_sha256(),
            group: final_group,
            sig_scheme: creds.sig_scheme,
            alpn: active.alpn,
            cert_subject: creds.leaf_subject,
            cert_issuer: creds.leaf_issuer,
            cert_dns_names: creds.leaf_dns_names,
            cert_not_before: creds.leaf_not_before,
            cert_not_after: creds.leaf_not_after,
            cert_sha256: creds.cert_sha256,
            spki_sha256: creds.spki_sha256,
            chain_length: len(creds.chain),
            records_sent: io.records_sent,
            records_received: io.records_received,
            server_app: server_app_state,
            client_app: client_app_state,
            post_hs_pending: tls_server_pending_new(),
            peer_closed: [0],
            local_closed: [0],
            socket_open: [1],
            handshake_complete: true,
            rekey_limit: [tls_server_rekey_default_limit()],
            key_updates_sent: [0],
            key_updates_received: [0],
        },
    )
}

fn tls_server_accept_inner(
    fd: Int,
    creds: TlsServerCredentials,
) -> Result<TlsServerConnection, String> {
    let io = TlsServerIo { fd: fd, records_sent: [0], records_received: [0] }
    let result = tls_server_do_handshake(io, creds)
    if result.is_err() {
        net::close(fd)
    }
    return result
}

/// Complete a TLS 1.3 server handshake on an accepted socket using validated
/// credentials. On failure the socket is closed and a clear Err is returned.
fn tls_server_accept(fd: Int, creds: TlsServerCredentials) -> Result<TlsServerConnection, String> {
    return tls_server_accept_inner(fd, creds)
}

/// Load and validate cert/key files, then complete the handshake on fd.
fn tls_server_accept_paths(
    fd: Int,
    cert_path: String,
    key_path: String,
) -> Result<TlsServerConnection, String> {
    let loaded = tls_server_load_credentials(cert_path, key_path)
    if loaded.is_err() {
        net::close(fd)
        let message = match loaded {
            Result::Ok(_) => "",
            Result::Err(error) => error,
        }
        return Result::Err(message)
    }
    let creds = match loaded {
        Result::Ok(value) => value,
        Result::Err(_) => tls_server_load_credentials(cert_path, key_path)?,
    }
    return tls_server_accept_inner(fd, creds)
}

fn tls_server_send_key_update(
    conn: TlsServerConnection,
    request_update: Bool,
) -> Result<Bool, String> {
    if conn.local_closed[0] == 1 {
        return Result::Err("tls_server: connection is already closed locally")
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_server: socket is closed")
    }
    var req = 0
    if request_update {
        req = 1
    }
    let raw = tls::encode_key_update(tls::KeyUpdate { request_update: req })?
    let rec = tls::record_encrypt(conn.server_app, tls::content_type_handshake, raw, 0)?
    let io = TlsServerIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    tls_server_write_record(io, rec)?
    tls::record_state_rotate(conn.server_app)?
    tls::set_at(conn.key_updates_sent, 0, conn.key_updates_sent[0] + 1)
    return Result::Ok(true)
}

fn tls_server_maybe_rekey(conn: TlsServerConnection) -> Result<Bool, String> {
    let limit = conn.rekey_limit[0]
    if limit < 1 || limit > tls_server_aes_gcm_hard_limit() {
        return Result::Err("tls_server: rekey limit is outside the allowed range")
    }
    if tls::record_state_seq(conn.server_app) >= limit - 1 {
        let sent = tls_server_send_key_update(conn, false)?
    }
    return Result::Ok(true)
}

/// Decrypt and return the next application-data chunk from the client. Handles
/// client KeyUpdate (rotates receive keys and sends our own KeyUpdate when the
/// client asked for one). A client close_notify returns an empty list (check
/// tls_server_peer_closed). Renegotiation and any other post-handshake
/// handshake message fail closed. Bad MAC, reorder, duplicates, oversize
/// records and plaintext records after ServerHello return clear Errs.
fn tls_server_receive(conn: TlsServerConnection) -> Result<List<Int>, String> {
    if conn.peer_closed[0] == 1 {
        return Result::Ok([])
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_server: socket is closed")
    }
    let io = TlsServerIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    while true {
        if tls::record_state_seq(conn.client_app) >= tls_server_aes_gcm_hard_limit() {
            return Result::Err(
                "tls_server: client exceeded the AES-GCM per-key record limit without KeyUpdate",
            )
        }
        let avail = tls_server_pending_available(conn.post_hs_pending)
        if avail > 0 {
            if avail < 4 {
                let rec = tls_server_read_record(io)?
                if rec[2] != 3 {
                    return Result::Err("tls_server: encrypted TLS record version must be 0x0303")
                }
                if rec[0] != 23 {
                    return Result::Err(
                        "tls_server: unexpected plaintext record inside post-handshake message",
                    )
                }
                let plain = match tls::record_decrypt(conn.client_app, rec) {
                    Result::Ok(value) => value,
                    Result::Err(message) => Result::Err("tls_server: " + message)?,
                }
                if plain.inner_type != 22 {
                    return Result::Err(
                        "tls_server: unexpected record inside fragmented post-handshake message",
                    )
                }
                tls_server_pending_append(conn.post_hs_pending, plain.content)
            } else {
                let p = conn.post_hs_pending.pos[0]
                let blen = conn.post_hs_pending.data[p + 1] * 65536 +
                    conn.post_hs_pending.data[p + 2] * 256 +
                    conn.post_hs_pending.data[p + 3]
                if blen > 1048576 {
                    return Result::Err("tls_server: post-handshake message exceeds the 1 MiB limit")
                }
                if avail < 4 + blen {
                    let rec = tls_server_read_record(io)?
                    if rec[2] != 3 {
                        return Result::Err(
                            "tls_server: encrypted TLS record version must be 0x0303",
                        )
                    }
                    if rec[0] != 23 {
                        return Result::Err(
                            "tls_server: unexpected plaintext record inside post-handshake message",
                        )
                    }
                    let plain = match tls::record_decrypt(conn.client_app, rec) {
                        Result::Ok(value) => value,
                        Result::Err(message) => Result::Err("tls_server: " + message)?,
                    }
                    if plain.inner_type != 22 {
                        return Result::Err(
                            "tls_server: unexpected record inside fragmented post-handshake message",
                        )
                    }
                    tls_server_pending_append(conn.post_hs_pending, plain.content)
                } else {
                    let raw = slice(conn.post_hs_pending.data, p, p + 4 + blen)
                    tls::set_at(conn.post_hs_pending.pos, 0, p + 4 + blen)
                    let msg = match tls::decode_handshake(raw) {
                        Result::Ok(value) => value,
                        Result::Err(message) => Result::Err("tls_server: " + message)?,
                    }
                    if msg.kind == tls::handshake_key_update {
                        let ku = match tls::decode_key_update(raw) {
                            Result::Ok(value) => value,
                            Result::Err(message) => Result::Err("tls_server: " + message)?,
                        }
                        tls::record_state_rotate(conn.client_app)?
                        tls::set_at(conn.key_updates_received, 0, conn.key_updates_received[0] + 1)
                        if ku.request_update == 1 {
                            let sent = tls_server_send_key_update(conn, false)?
                        }
                    } else if msg.kind == tls::handshake_client_hello {
                        return Result::Err(
                            "tls_server: renegotiation is not supported (unexpected post-handshake ClientHello)",
                        )
                    } else {
                        return Result::Err(
                            "tls_server: unexpected post-handshake handshake message " +
                                from_int(msg.kind),
                        )
                    }
                }
            }
        } else {
            let rec = tls_server_read_record(io)?
            if rec[2] != 3 {
                return Result::Err("tls_server: encrypted TLS record version must be 0x0303")
            }
            if rec[0] != 23 {
                return Result::Err(
                    "tls_server: unexpected plaintext record type " + from_int(rec[0]) +
                        " after handshake",
                )
            }
            let plain = match tls::record_decrypt(conn.client_app, rec) {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err("tls_server: " + message)?,
            }
            if plain.inner_type == 21 {
                let text = tls_server_alert_from_bytes(plain.content)?
                if len(plain.content) == 2 && plain.content[1] == 0 {
                    tls::set_at(conn.peer_closed, 0, 1)
                    return Result::Ok([])
                }
                return Result::Err("tls_server: client sent alert: " + text)
            }
            if plain.inner_type == 22 {
                tls_server_pending_append(conn.post_hs_pending, plain.content)
            } else if plain.inner_type == 23 {
                return Result::Ok(plain.content)
            } else {
                return Result::Err("tls_server: unknown encrypted inner content type")
            }
        }
    }
    return Result::Err("tls_server: unreachable receive state")
}

fn tls_server_read(conn: TlsServerConnection) -> Result<List<Int>, String> {
    return tls_server_receive(conn)
}

fn tls_server_read_to_close(conn: TlsServerConnection) -> Result<List<Int>, String> {
    var out: List<Int> = []
    var done = false
    while !done {
        let chunk = tls_server_receive(conn)?
        if conn.peer_closed[0] == 1 {
            done = true
        } else if len(chunk) == 0 {
            done = true
        } else {
            var i = 0
            while i < len(chunk) {
                push(out, chunk[i] % 256)
                i = i + 1
            }
            if len(out) > 4194304 {
                return Result::Err("tls_server: request exceeds the 4 MiB limit")
            }
        }
    }
    return Result::Ok(out)
}

fn tls_server_send(conn: TlsServerConnection, data: List<Int>) -> Result<Int, String> {
    if conn.local_closed[0] == 1 {
        return Result::Err("tls_server: connection is already closed locally")
    }
    if conn.socket_open[0] != 1 {
        return Result::Err("tls_server: socket is closed")
    }
    let io = TlsServerIo {
        fd: conn.fd,
        records_sent: conn.records_sent,
        records_received: conn.records_received,
    }
    var offset = 0
    while offset < len(data) {
        let rekeyed = tls_server_maybe_rekey(conn)?
        let remaining = len(data) - offset
        var take = remaining
        if take > 16383 {
            take = 16383
        }
        let chunk = slice(data, offset, offset + take)
        let rec = tls::record_encrypt(conn.server_app, tls::content_type_application_data, chunk, 0)?
        tls_server_write_record(io, rec)?
        offset = offset + take
    }
    return Result::Ok(len(data))
}

fn tls_server_send_text(conn: TlsServerConnection, text: String) -> Result<Int, String> {
    return tls_server_send(conn, c::bytes_from_string(text))
}

/// Send an encrypted close_notify alert and close the TCP socket. Safe to call
/// after the peer has already sent close_notify.
fn tls_server_close(conn: TlsServerConnection) -> Result<Bool, String> {
    if conn.local_closed[0] == 1 {
        return Result::Ok(true)
    }
    if conn.socket_open[0] == 1 {
        if conn.peer_closed[0] != 1 {
            let rekeyed = tls_server_maybe_rekey(conn)?
            let rec = tls::record_close_notify(conn.server_app)?
            let io = TlsServerIo {
                fd: conn.fd,
                records_sent: conn.records_sent,
                records_received: conn.records_received,
            }
            tls_server_write_record(io, rec)?
        }
        let closed = net::close(conn.fd)
        tls::set_at(conn.socket_open, 0, 0)
        tls::set_at(conn.local_closed, 0, 1)
        if closed.is_ok() {
            return Result::Ok(true)
        }
        let close_message = match closed {
            Result::Ok(_) => "",
            Result::Err(message) => message,
        }
        return Result::Err("tls_server: socket close failed: " + close_message)
    }
    tls::set_at(conn.local_closed, 0, 1)
    return Result::Ok(true)
}

fn tls_server_peer_closed(conn: TlsServerConnection) -> Bool {
    return conn.peer_closed[0] == 1
}

fn tls_server_records_sent(conn: TlsServerConnection) -> Int {
    return conn.records_sent[0]
}

fn tls_server_records_received(conn: TlsServerConnection) -> Int {
    return conn.records_received[0]
}

/// Send a KeyUpdate with request_update = 0 or 1 and rotate our send keys.
fn tls_server_key_update(conn: TlsServerConnection, request_update: Bool) -> Result<Bool, String> {
    return tls_server_send_key_update(conn, request_update)
}

fn tls_server_key_updates_sent(conn: TlsServerConnection) -> Int {
    return conn.key_updates_sent[0]
}

fn tls_server_key_updates_received(conn: TlsServerConnection) -> Int {
    return conn.key_updates_received[0]
}

/// Lower the automatic rekey threshold (for tests or stricter policy). The
/// value must stay between 1 and the conservative hard AES-GCM cap.
fn tls_server_set_rekey_limit(conn: TlsServerConnection, limit: Int) -> Result<Bool, String> {
    if limit < 1 || limit > tls_server_aes_gcm_hard_limit() {
        return Result::Err("tls_server: rekey limit is outside the allowed range")
    }
    tls::set_at(conn.rekey_limit, 0, limit)
    return Result::Ok(true)
}

fn tls_server_rekey_limit(conn: TlsServerConnection) -> Int {
    return conn.rekey_limit[0]
}
`,ws:`// std/ws: RFC 6455 WebSocket framing and handshake, shared by client and
// server (v0.44). Pure Velith on top of std::crypto, std::net and
// std::tls_client. Native builds only for sockets; the pure handshake/frame
// helpers also work on Wasm.
//
// Supported: version 13 handshake, single subprotocol negotiation, 7/16/64-bit
// lengths, masking rules, fragmentation, strict UTF-8 on text and close
// reasons, ping/pong, close codes, a 1 MiB message cap by default. Not
// supported: extensions (RSV bits are rejected), permessage-deflate, HTTP/2
// or HTTP/3.
import std::crypto as c
import std::net as net
import std::time as time
import std::tls_client as tc
import std::io as io

struct WsError {
    code: Int,
    message: String,
}

struct Handshake {
    accept: String,
    protocol: String,
}

struct Message {
    kind: String,
    text: String,
    binary: List<Int>,
    code: Int,
    reason: String,
}

struct Stream {
    expect_mask: Bool,
    max_bytes: Int,
    buffer: List<Int>,
    frag_kind: List<String>,
    frag: List<Int>,
    frag_len: List<Int>,
}

enum Transport {
    Plain(Int),
    Tls(tc::TlsClientConnection),
}

struct Client {
    transport: Transport,
    stream: Stream,
    tls: Bool,
    closed: List<Bool>,
}

fn default_max_bytes() -> Int {
    return 1048576
}

// ---- byte helpers ----
fn byte_at_or(bytes: List<Int>, i: Int, fallback: Int) -> Int {
    if i < 0 || i >= len(bytes) {
        return fallback
    }
    return bytes[i]
}

fn drop_front(bytes: List<Int>, n: Int) {
    var i = 0
    while i < n {
        remove_at(bytes, 0)
        i = i + 1
    }
}

fn append_bytes(out: List<Int>, bytes: List<Int>) {
    var i = 0
    while i < len(bytes) {
        push(out, bytes[i] % 256)
        i = i + 1
    }
}

fn bytes_to_string_ascii(bytes: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(bytes) {
        let b = bytes[i] % 256
        if b >= 128 {
            out = out + "?"
        } else {
            out = out + from_codepoint(b)
        }
        i = i + 1
    }
    return out
}

fn bytes_equal(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) {
        return false
    }
    var i = 0
    while i < len(a) {
        if a[i] % 256 != b[i] % 256 {
            return false
        }
        i = i + 1
    }
    return true
}

fn list_from_string(text: String) -> List<Int> {
    return c::bytes_from_string(text)
}

fn random_bytes_or(n: Int) -> List<Int> {
    let raw = c::random_bytes(n)
    return match raw {
        Result::Ok(value) => value,
        Result::Err(_) => [1, 2, 3, 4],
    }
}

fn trim_lower(text: String) -> String {
    return lower(trim(text))
}

fn header_token(headers: Map<String, String>, name: String, token: String) -> Bool {
    let raw = headers.get_or(lower(name), "")
    if len(raw) == 0 {
        return false
    }
    let parts = split(raw, ",")
    let want = lower(token)
    var i = 0
    while i < len(parts) {
        if trim_lower(parts[i]) == want {
            return true
        }
        i = i + 1
    }
    return false
}

fn header_first(headers: Map<String, String>, name: String) -> String {
    let raw = headers.get_or(lower(name), "")
    let parts = split(raw, ",")
    if len(parts) == 0 {
        return ""
    }
    return trim(parts[0])
}

// ---- SHA-1 (RFC 3174) ----
fn pow2(n: Int) -> Int {
    var out = 1
    var i = 0
    while i < n {
        out = out * 2
        i = i + 1
    }
    return out
}

fn xor_byte(a: Int, b: Int) -> Int {
    var x = a % 256
    var y = b % 256
    var out = 0
    var bit = 1
    while x > 0 || y > 0 {
        if x % 2 != y % 2 {
            out = out + bit
        }
        x = x / 2
        y = y / 2
        bit = bit * 2
    }
    return out
}

fn sha1_rotl(x: Int, n: Int) -> Int {
    let mask = 4294967295
    let v = x % 4294967296
    return (v * pow2(n) % 4294967296 + v / pow2(32 - n)) % 4294967296
}

fn sha1_bytes(data: List<Int>) -> List<Int> {
    let bit_len = len(data) * 8
    let pad_len = ((56 - (len(data) + 1) % 64) + 64) % 64
    var msg: List<Int> = []
    append_bytes(msg, data)
    push(msg, 128)
    var p = 0
    while p < pad_len {
        push(msg, 0)
        p = p + 1
    }
    // 64-bit big-endian length (high 32 bits are zero for our inputs).
    push(msg, 0)
    push(msg, 0)
    push(msg, 0)
    push(msg, 0)
    push(msg, (bit_len / 16777216) % 256)
    push(msg, (bit_len / 65536) % 256)
    push(msg, (bit_len / 256) % 256)
    push(msg, bit_len % 256)
    let mask = 4294967295
    var h0 = 1732584193
    var h1 = 4023233417
    var h2 = 2562383102
    var h3 = 271733878
    var h4 = 3285377520
    var off = 0
    while off < len(msg) {
        var w: List<Int> = []
        var i = 0
        while i < 16 {
            let j = off + i * 4
            let word = (msg[j] % 256) * 16777216 + (msg[j + 1] % 256) * 65536 + (msg[j + 2] % 256) * 256 + (msg[j + 3] % 256)
            push(w, word)
            i = i + 1
        }
        while i < 80 {
            let x = c::xor32(c::xor32(w[i - 3], w[i - 8]), c::xor32(w[i - 14], w[i - 16]))
            push(w, sha1_rotl(x, 1))
            i = i + 1
        }
        var a = h0
        var b = h1
        var cc = h2
        var d = h3
        var e = h4
        i = 0
        while i < 80 {
            var f = 0
            var k = 0
            if i < 20 {
                f = c::ch32(b, cc, d)
                k = 1518500249
            } else if i < 40 {
                f = c::xor32(c::xor32(b, cc), d)
                k = 1859775393
            } else if i < 60 {
                f = c::maj32(b, cc, d)
                k = 2400959708
            } else {
                f = c::xor32(c::xor32(b, cc), d)
                k = 3395469782
            }
            let temp = (sha1_rotl(a, 5) + f + e + k + w[i]) % 4294967296
            e = d
            d = cc
            cc = sha1_rotl(b, 30)
            b = a
            a = temp
            i = i + 1
        }
        h0 = ((h0 + a)) % 4294967296
        h1 = ((h1 + b)) % 4294967296
        h2 = ((h2 + cc)) % 4294967296
        h3 = ((h3 + d)) % 4294967296
        h4 = ((h4 + e)) % 4294967296
        off = off + 64
    }
    var out: List<Int> = []
    let hs = [h0, h1, h2, h3, h4]
    var q = 0
    while q < 5 {
        let v = hs[q]
        push(out, (v / 16777216) % 256)
        push(out, (v / 65536) % 256)
        push(out, (v / 256) % 256)
        push(out, v % 256)
        q = q + 1
    }
    return out
}

fn sha1_hex(data: List<Int>) -> String {
    return c::hex_encode(sha1_bytes(data))
}

fn ws_guid() -> String {
    return "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
}

fn set_str(xs: List<String>, i: Int, v: String) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn set_int(xs: List<Int>, i: Int, v: Int) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn set_bool(xs: List<Bool>, i: Int, v: Bool) {
    remove_at(xs, i)
    insert(xs, i, v)
}

fn clear_ints(xs: List<Int>) {
    while len(xs) > 0 {
        remove_at(xs, 0)
    }
}

fn accept_for_key(key: String) -> String {
    let data = list_from_string(key + ws_guid())
    return c::base64_encode(sha1_bytes(data))
}

fn valid_key(key: String) -> Bool {
    let trimmed = trim(key)
    let decoded = c::base64_decode(trimmed)
    if decoded.is_err() {
        return false
    }
    let bytes = match decoded {
        Result::Ok(value) => value,
        Result::Err(_) => [],
    }
    return len(bytes) == 16
}

// ---- strict UTF-8 ----
fn utf8_valid(bytes: List<Int>) -> Bool {
    var i = 0
    while i < len(bytes) {
        let b = bytes[i] % 256
        if b < 128 {
            i = i + 1
        } else if b >= 194 && b <= 223 {
            if i + 1 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            if b1 < 128 || b1 > 191 {
                return false
            }
            i = i + 2
        } else if b == 224 {
            if i + 2 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            if b1 < 160 || b1 > 191 || b2 < 128 || b2 > 191 {
                return false
            }
            i = i + 3
        } else if (b >= 225 && b <= 236) || (b >= 238 && b <= 239) {
            if i + 2 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 {
                return false
            }
            i = i + 3
        } else if b == 237 {
            if i + 2 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            if b1 < 128 || b1 > 159 || b2 < 128 || b2 > 191 {
                return false
            }
            i = i + 3
        } else if b == 240 {
            if i + 3 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            let b3 = bytes[i + 3] % 256
            if b1 < 144 || b1 > 191 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191 {
                return false
            }
            i = i + 4
        } else if b >= 241 && b <= 243 {
            if i + 3 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            let b3 = bytes[i + 3] % 256
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191 {
                return false
            }
            i = i + 4
        } else if b == 244 {
            if i + 3 >= len(bytes) {
                return false
            }
            let b1 = bytes[i + 1] % 256
            let b2 = bytes[i + 2] % 256
            let b3 = bytes[i + 3] % 256
            if b1 < 128 || b1 > 143 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191 {
                return false
            }
            i = i + 4
        } else {
            return false
        }
    }
    return true
}

fn utf8_decode(bytes: List<Int>) -> Result<String, WsError> {
    if !utf8_valid(bytes) {
        return Result::Err(WsError { code: 1007, message: "ws: invalid UTF-8 in text message" })
    }
    var out = ""
    var i = 0
    while i < len(bytes) {
        let b = bytes[i] % 256
        if b < 128 {
            out = out + from_codepoint(b)
            i = i + 1
        } else if b <= 223 {
            let cp = (b - 192) * 64 + (bytes[i + 1] % 256 - 128)
            out = out + from_codepoint(cp)
            i = i + 2
        } else if b <= 239 {
            let cp = (b - 224) * 4096 + (bytes[i + 1] % 256 - 128) * 64 + (bytes[i + 2] % 256 - 128)
            out = out + from_codepoint(cp)
            i = i + 3
        } else {
            let cp = (b - 240) * 262144 + (bytes[i + 1] % 256 - 128) * 4096 + (bytes[i + 2] % 256 - 128) * 64 + (bytes[i + 3] % 256 - 128)
            out = out + from_codepoint(cp)
            i = i + 4
        }
    }
    return Result::Ok(out)
}

// ---- handshake ----
fn key_from_headers(headers: Map<String, String>) -> Result<String, WsError> {
    let key = trim(headers.get_or("sec-websocket-key", ""))
    if len(key) == 0 {
        return Result::Err(WsError { code: 0, message: "ws: missing Sec-WebSocket-Key header" })
    }
    if !valid_key(key) {
        return Result::Err(WsError { code: 0, message: "ws: Sec-WebSocket-Key must be 16 random bytes in base64" })
    }
    return Result::Ok(key)
}

fn choose_protocol(headers: Map<String, String>, wanted: String) -> Result<String, WsError> {
    let raw = headers.get_or("sec-websocket-protocol", "")
    let configured = trim(wanted)
    if len(configured) == 0 {
        if len(trim(raw)) > 0 {
            return Result::Err(WsError { code: 0, message: "ws: no subprotocol is configured for this endpoint" })
        }
        return Result::Ok("")
    }
    if len(trim(raw)) == 0 {
        return Result::Err(WsError { code: 0, message: "ws: client did not offer subprotocol \`" + configured + "\`" })
    }
    let parts = split(raw, ",")
    var found = ""
    var count = 0
    var i = 0
    while i < len(parts) {
        let token = trim(parts[i])
        if len(token) > 0 {
            count = count + 1
            if token == configured {
                found = token
            }
        }
        i = i + 1
    }
    if count > 1 {
        return Result::Err(WsError { code: 0, message: "ws: only one subprotocol may be offered" })
    }
    if len(found) == 0 {
        return Result::Err(WsError { code: 0, message: "ws: client did not offer subprotocol \`" + configured + "\`" })
    }
    return Result::Ok(found)
}

/// Validate a server-side upgrade request and build the 101 handshake values.
fn server_handshake(
    method: String,
    version: String,
    headers: Map<String, String>,
    protocol: String,
) -> Result<Handshake, WsError> {
    if upper(trim(method)) != "GET" {
        return Result::Err(WsError { code: 0, message: "ws: WebSocket upgrade requires GET" })
    }
    if trim(version) != "HTTP/1.1" {
        return Result::Err(WsError { code: 0, message: "ws: WebSocket upgrade requires HTTP/1.1" })
    }
    if !header_token(headers, "upgrade", "websocket") {
        return Result::Err(WsError { code: 0, message: "ws: missing \`Upgrade: websocket\` header" })
    }
    if !header_token(headers, "connection", "upgrade") {
        return Result::Err(WsError { code: 0, message: "ws: missing \`Connection: Upgrade\` header" })
    }
    let ver = trim(headers.get_or("sec-websocket-version", ""))
    if len(ver) == 0 {
        return Result::Err(WsError { code: 0, message: "ws: missing Sec-WebSocket-Version header (only 13 is supported)" })
    }
    if ver != "13" {
        return Result::Err(WsError { code: 0, message: "ws: unsupported Sec-WebSocket-Version \`" + ver + "\` (only 13 is supported)" })
    }
    let key = key_from_headers(headers)?
    let proto = choose_protocol(headers, protocol)?
    return Result::Ok(Handshake { accept: accept_for_key(key), protocol: proto })
}

fn handshake_response(h: Handshake) -> String {
    var out = "HTTP/1.1 101 Switching Protocols\\r\\n"
    out = out + "Upgrade: websocket\\r\\n"
    out = out + "Connection: Upgrade\\r\\n"
    out = out + "Sec-WebSocket-Accept: " + h.accept + "\\r\\n"
    if len(h.protocol) > 0 {
        out = out + "Sec-WebSocket-Protocol: " + h.protocol + "\\r\\n"
    }
    return out + "\\r\\n"
}

fn close_code_allowed(code: Int) -> Bool {
    if code >= 3000 && code <= 4999 {
        return true
    }
    if code == 1000 || code == 1001 || code == 1002 || code == 1003 {
        return true
    }
    if code == 1007 || code == 1008 || code == 1009 || code == 1010 {
        return true
    }
    if code == 1011 || code == 1012 || code == 1013 || code == 1014 {
        return true
    }
    return false
}

fn close_payload(code: Int, reason: String) -> List<Int> {
    var out: List<Int> = []
    if code > 0 {
        push(out, (code / 256) % 256)
        push(out, code % 256)
        append_bytes(out, list_from_string(reason))
    }
    return out
}

// ---- streams and frames ----
fn stream_new(expect_mask: Bool, max_bytes: Int) -> Stream {
    var cap = max_bytes
    if cap <= 0 {
        cap = default_max_bytes()
    }
    return Stream {
        expect_mask: expect_mask,
        max_bytes: cap,
        buffer: [],
        frag_kind: [""],
        frag: [],
        frag_len: [0],
    }
}

fn stream_take(stream: Stream, n: Int) -> List<Int> {
    var out: List<Int> = []
    var i = 0
    while i < n {
        push(out, stream.buffer[i] % 256)
        i = i + 1
    }
    drop_front(stream.buffer, n)
    return out
}

fn parse_close_payload(payload: List<Int>) -> Result<Message, WsError> {
    if len(payload) == 0 {
        return Result::Ok(Message { kind: "close", text: "", binary: [], code: 1000, reason: "" })
    }
    if len(payload) == 1 {
        return Result::Err(WsError { code: 1002, message: "ws: one-byte close payload" })
    }
    let code = (payload[0] % 256) * 256 + (payload[1] % 256)
    if !close_code_allowed(code) {
        return Result::Err(WsError { code: 1002, message: "ws: invalid close code " + from_int(code) })
    }
    var reason_bytes: List<Int> = []
    var i = 2
    while i < len(payload) {
        push(reason_bytes, payload[i] % 256)
        i = i + 1
    }
    let reason_res = utf8_decode(reason_bytes)
    if reason_res.is_err() {
        let failed = match reason_res {
            Result::Ok(_) => WsError { code: 1007, message: "" },
            Result::Err(e) => e,
        }
        return Result::Err(WsError { code: 1007, message: "ws: invalid UTF-8 in close reason: " + failed.message })
    }
    let reason = match reason_res {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    return Result::Ok(Message { kind: "close", text: "", binary: [], code: code, reason: reason })
}

fn make_text_message(payload: List<Int>) -> Result<Message, WsError> {
    let text_res = utf8_decode(payload)
    if text_res.is_err() {
        let message = match text_res {
            Result::Ok(_) => "",
            Result::Err(e) => e.message,
        }
        return Result::Err(WsError { code: 1007, message: message })
    }
    let text = match text_res {
        Result::Ok(value) => value,
        Result::Err(_) => "",
    }
    return Result::Ok(Message { kind: "text", text: text, binary: [], code: 0, reason: "" })
}

/// Feed bytes into the stream and return every complete message. A protocol
/// error returns WsError with the close code the caller must send first.
fn feed(stream: Stream, bytes: List<Int>) -> Result<List<Message>, WsError> {
    append_bytes(stream.buffer, bytes)
    var messages: List<Message> = []
    var stop = false
    while !stop {
        if len(stream.buffer) < 2 {
            stop = true
        } else {
            let b0 = stream.buffer[0] % 256
            let b1 = stream.buffer[1] % 256
            let fin = b0 >= 128
            let rsv = (b0 / 16) % 8
            let opcode = b0 % 16
            let masked = b1 >= 128
            let len7 = b1 % 128
            if rsv != 0 {
                return Result::Err(WsError { code: 1002, message: "ws: reserved bit set (extensions are not supported)" })
            }
            if opcode != 0 && opcode != 1 && opcode != 2 && opcode != 8 && opcode != 9 && opcode != 10 {
                return Result::Err(WsError { code: 1002, message: "ws: unknown opcode " + from_int(opcode) })
            }
            if masked != stream.expect_mask {
                if stream.expect_mask {
                    return Result::Err(WsError { code: 1002, message: "ws: client frame is not masked" })
                }
                return Result::Err(WsError { code: 1002, message: "ws: server frame must not be masked" })
            }
            let is_control = opcode == 8 || opcode == 9 || opcode == 10
            if is_control && !fin {
                return Result::Err(WsError { code: 1002, message: "ws: fragmented control frame" })
            }
            var header_len = 2
            var payload_len = len7
            if len7 == 126 {
                if len(stream.buffer) < 4 {
                    stop = true
                } else {
                    payload_len = (stream.buffer[2] % 256) * 256 + (stream.buffer[3] % 256)
                    header_len = 4
                    if payload_len < 126 {
                        return Result::Err(WsError { code: 1002, message: "ws: non-minimal 16-bit length" })
                    }
                }
            } else if len7 == 127 {
                if len(stream.buffer) < 10 {
                    stop = true
                } else {
                    if (stream.buffer[2] % 256) >= 128 {
                        return Result::Err(WsError { code: 1002, message: "ws: 64-bit length high bit is set" })
                    }
                    var big = 0
                    var bi = 0
                    while bi < 8 {
                        big = big * 256 + (stream.buffer[2 + bi] % 256)
                        bi = bi + 1
                    }
                    payload_len = big
                    header_len = 10
                    if payload_len < 65536 {
                        return Result::Err(WsError { code: 1002, message: "ws: non-minimal 64-bit length" })
                    }
                }
            }
            if !stop && is_control && payload_len > 125 {
                return Result::Err(WsError { code: 1002, message: "ws: control frame longer than 125 bytes" })
            }
            if !stop && payload_len > stream.max_bytes {
                return Result::Err(
                    WsError {
                        code: 1009,
                        message: "ws: message of " + from_int(payload_len) + " bytes exceeds the " +
                            from_int(stream.max_bytes) + "-byte cap",
                    },
                )
            }
            var mask_len = 0
            if masked {
                mask_len = 4
            }
            let total = header_len + mask_len + payload_len
            if !stop && len(stream.buffer) >= total {
                var mask_key = stream_take(stream, header_len)
                var key: List<Int> = []
                if masked {
                    key = stream_take(stream, 4)
                }
                var payload = stream_take(stream, payload_len)
                if masked {
                    var mi = 0
                    while mi < len(payload) {
                        set_int(payload, mi, xor_byte(payload[mi], key[mi % 4]))
                        mi = mi + 1
                    }
                }
                if opcode == 8 {
                    let parsed = parse_close_payload(payload)?
                    push(messages, parsed)
                } else if opcode == 9 {
                    push(messages, Message { kind: "ping", text: "", binary: payload, code: 0, reason: "" })
                } else if opcode == 10 {
                    push(messages, Message { kind: "pong", text: "", binary: payload, code: 0, reason: "" })
                } else if opcode == 0 {
                    if len(stream.frag_kind[0]) == 0 {
                        return Result::Err(WsError { code: 1002, message: "ws: unexpected continuation frame" })
                    }
                    if stream.frag_len[0] + len(payload) > stream.max_bytes {
                        return Result::Err(
                            WsError {
                                code: 1009,
                                message: "ws: fragmented message exceeds the " + from_int(stream.max_bytes) +
                                    "-byte cap",
                            },
                        )
                    }
                    append_bytes(stream.frag, payload)
                    set_int(stream.frag_len, 0, stream.frag_len[0] + len(payload))
                    if fin {
                        let kind = stream.frag_kind[0]
                        var data: List<Int> = []
                        append_bytes(data, stream.frag)
                        set_str(stream.frag_kind, 0, "")
                        clear_ints(stream.frag)
                        set_int(stream.frag_len, 0, 0)
                        if kind == "text" {
                            let msg = make_text_message(data)?
                            push(messages, msg)
                        } else {
                            push(messages, Message { kind: "binary", text: "", binary: data, code: 0, reason: "" })
                        }
                    }
                } else {
                    if len(stream.frag_kind[0]) > 0 {
                        return Result::Err(WsError { code: 1002, message: "ws: new data frame during fragmented message" })
                    }
                    if opcode == 1 {
                        if fin {
                            let msg = make_text_message(payload)?
                            push(messages, msg)
                        } else {
                            set_str(stream.frag_kind, 0, "text")
                            clear_ints(stream.frag)
                            append_bytes(stream.frag, payload)
                            set_int(stream.frag_len, 0, len(payload))
                        }
                    } else {
                        if fin {
                            push(messages, Message { kind: "binary", text: "", binary: payload, code: 0, reason: "" })
                        } else {
                            set_str(stream.frag_kind, 0, "binary")
                            clear_ints(stream.frag)
                            append_bytes(stream.frag, payload)
                            set_int(stream.frag_len, 0, len(payload))
                        }
                    }
                }
            } else {
                stop = true
            }
        }
    }
    return Result::Ok(messages)
}

fn push_u64_be(out: List<Int>, n: Int) {
    var v = n
    var shift = 56
    while shift >= 0 {
        var div = 1
        var k = 0
        while k < shift / 8 {
            div = div * 256
            k = k + 1
        }
        push(out, (v / div) % 256)
        v = v % div
        shift = shift - 8
    }
}

/// Encode one WebSocket frame. Server frames use mask=false; client frames
/// use mask=true with a random 4-byte key.
fn encode_frame(opcode: Int, payload: List<Int>, mask: Bool) -> List<Int> {
    var out: List<Int> = []
    push(out, 128 + (opcode % 16))
    let n = len(payload)
    var mask_bit = 0
    if mask {
        mask_bit = 128
    }
    if n < 126 {
        push(out, mask_bit + n)
    } else if n <= 65535 {
        push(out, mask_bit + 126)
        push(out, (n / 256) % 256)
        push(out, n % 256)
    } else {
        push(out, mask_bit + 127)
        push_u64_be(out, n)
    }
    if mask {
        let key = random_bytes_or(4)
        var ki = 0
        while ki < 4 {
            push(out, key[ki] % 256)
            ki = ki + 1
        }
        var i = 0
        while i < n {
            push(out, xor_byte(payload[i], key[i % 4]))
            i = i + 1
        }
    } else {
        append_bytes(out, payload)
    }
    return out
}

fn encode_text_frame(text: String, mask: Bool) -> List<Int> {
    return encode_frame(1, list_from_string(text), mask)
}

fn encode_binary_frame(bytes: List<Int>, mask: Bool) -> List<Int> {
    return encode_frame(2, bytes, mask)
}

fn encode_ping_frame(payload: List<Int>, mask: Bool) -> List<Int> {
    var data = payload
    if len(data) > 125 {
        data = []
    }
    return encode_frame(9, data, mask)
}

fn encode_pong_frame(payload: List<Int>, mask: Bool) -> List<Int> {
    var data = payload
    if len(data) > 125 {
        data = []
    }
    return encode_frame(10, data, mask)
}

fn encode_close_frame(code: Int, reason: String, mask: Bool) -> List<Int> {
    return encode_frame(8, close_payload(code, reason), mask)
}

// ---- client ----
struct ParsedUrl {
    tls: Bool,
    host: String,
    port: Int,
    path: String,
}

fn parse_ws_url(url: String) -> Result<ParsedUrl, String> {
    let text = trim(url)
    var rest = ""
    var tls = false
    if starts_with(lower(text), "ws://") {
        rest = slice(text, 5, len(text))
    } else if starts_with(lower(text), "wss://") {
        rest = slice(text, 6, len(text))
        tls = true
    } else {
        return Result::Err("ws: URL must start with ws:// or wss://")
    }
    let slash = index_of(rest, "/")
    var authority = rest
    var path = "/"
    if slash >= 0 {
        authority = slice(rest, 0, slash)
        path = slice(rest, slash, len(rest))
    }
    if len(authority) == 0 {
        return Result::Err("ws: URL needs a host")
    }
    if contains(authority, "@") {
        return Result::Err("ws: URL must not contain userinfo")
    }
    var host = authority
    var port = 80
    if tls {
        port = 443
    }
    let colon = index_of(authority, ":")
    if colon >= 0 {
        host = slice(authority, 0, colon)
        let port_text = slice(authority, colon + 1, len(authority))
        let parsed = parse_int(port_text)
        if parsed.is_err() {
            return Result::Err("ws: bad port \`" + port_text + "\`")
        }
        port = match parsed {
            Result::Ok(value) => value,
            Result::Err(_) => 0,
        }
        if port < 1 || port > 65535 {
            return Result::Err("ws: port must be between 1 and 65535")
        }
    }
    if len(host) == 0 {
        return Result::Err("ws: URL needs a host")
    }
    return Result::Ok(ParsedUrl { tls: tls, host: host, port: port, path: path })
}

fn default_trust_pem() -> Result<String, String> {
    let from_env = trim(io::env("VELITH_CA_BUNDLE"))
    if len(from_env) > 0 {
        let read_res = io::read_file(from_env)
        if read_res.is_err() {
            let message = match read_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: could not read CA bundle \`" + from_env + "\`: " + message)
        }
        return Result::Ok(match read_res {
            Result::Ok(value) => value,
            Result::Err(_) => "",
        })
    }
    let candidates = ["stdlib/ca-bundle.pem", "../stdlib/ca-bundle.pem", "../../stdlib/ca-bundle.pem"]
    var i = 0
    while i < len(candidates) {
        if io::file_exists(candidates[i]) {
            let read_res = io::read_file(candidates[i])
            if read_res.is_ok() {
                return Result::Ok(match read_res {
                    Result::Ok(value) => value,
                    Result::Err(_) => "",
                })
            }
        }
        i = i + 1
    }
    return Result::Err(
        "ws: default CA bundle not found (looked for stdlib/ca-bundle.pem); set VELITH_CA_BUNDLE or use connect_with_trust",
    )
}

fn trust_pem_from(value: String) -> Result<String, String> {
    let text = trim(value)
    if len(text) == 0 {
        return Result::Err("ws: trust store is empty")
    }
    if contains(text, "-----BEGIN CERTIFICATE-----") {
        return Result::Ok(value)
    }
    if io::file_exists(text) {
        let read_res = io::read_file(text)
        if read_res.is_err() {
            let message = match read_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: could not read trust store \`" + text + "\`: " + message)
        }
        return Result::Ok(match read_res {
            Result::Ok(value) => value,
            Result::Err(_) => "",
        })
    }
    return Result::Err("ws: trust store is not a readable PEM or file: " + text)
}

fn transport_read(transport: Transport, max_bytes: Int) -> Result<List<Int>, String> {
    return match transport {
        Transport::Plain(fd) => net::read_bytes(fd, max_bytes),
        Transport::Tls(conn) => tc::tls_client_read(conn),
    }
}

fn transport_write(transport: Transport, bytes: List<Int>) -> Result<Int, String> {
    return match transport {
        Transport::Plain(fd) => net::write_all_bytes(fd, bytes),
        Transport::Tls(conn) => tc::tls_client_send(conn, bytes),
    }
}

fn close_plain(fd: Int) -> Bool {
    let closed = net::close(fd)
    return match closed {
        Result::Ok(_) => true,
        Result::Err(_) => false,
    }
}

fn close_tls(conn: tc::TlsClientConnection) -> Bool {
    let closed = tc::tls_client_close(conn)
    return match closed {
        Result::Ok(_) => true,
        Result::Err(_) => false,
    }
}

fn transport_close(transport: Transport) -> Bool {
    return match transport {
        Transport::Plain(fd) => close_plain(fd),
        Transport::Tls(conn) => close_tls(conn),
    }
}

fn connect_with_trust(
    url: String,
    headers: Map<String, String>,
    trust_store: String,
) -> Result<Client, String> {
    let parsed = parse_ws_url(url)?
    var transport: Transport = Transport::Plain(-1)
    if parsed.tls {
        let pem = trust_pem_from(trust_store)?
        let opts = tc::tls_client_options(
            parsed.host,
            parsed.port,
            parsed.host,
            pem,
            [],
            time::now_secs,
            300,
            10000,
        )
        let conn_res = tc::tls_client_connect(opts)
        if conn_res.is_err() {
            let message = match conn_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: wss connect failed: " + message)
        }
        transport = Transport::Tls(match conn_res {
            Result::Ok(value) => value,
            Result::Err(_) => Result::Err("ws: wss connect failed")?,
        })
    } else {
        let fd_res = net::connect_timeout(parsed.host, parsed.port, 10000)
        if fd_res.is_err() {
            let message = match fd_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: connect failed: " + message)
        }
        let fd = match fd_res {
            Result::Ok(value) => value,
            Result::Err(_) => -1,
        }
        let timeout_res = net::set_timeout(fd, 10000)
        if timeout_res.is_err() {
            let ignored = net::close(fd)
            return Result::Err("ws: set_timeout failed")
        }
        transport = Transport::Plain(fd)
    }
    let key = c::base64_encode(random_bytes_or(16))
    var req = "GET " + parsed.path + " HTTP/1.1\\r\\n"
    req = req + "Host: " + parsed.host + ":" + from_int(parsed.port) + "\\r\\n"
    req = req + "Upgrade: websocket\\r\\n"
    req = req + "Connection: Upgrade\\r\\n"
    req = req + "Sec-WebSocket-Key: " + key + "\\r\\n"
    req = req + "Sec-WebSocket-Version: 13\\r\\n"
    let proto = trim(headers.get_or("sec-websocket-protocol", ""))
    if len(proto) > 0 {
        req = req + "Sec-WebSocket-Protocol: " + proto + "\\r\\n"
    }
    // Add caller headers except the handshake headers we set above.
    let names = headers.keys()
    var hi = 0
    while hi < len(names) {
        let name = names[hi]
        let lname = lower(name)
        if lname != "host" && lname != "upgrade" && lname != "connection" &&
            lname != "sec-websocket-key" && lname != "sec-websocket-version" &&
            lname != "sec-websocket-protocol" {
            req = req + name + ": " + headers.get_or(name, "") + "\\r\\n"
        }
        hi = hi + 1
    }
    req = req + "\\r\\n"
    let send_res = transport_write(transport, list_from_string(req))
    if send_res.is_err() {
        let ignored = transport_close(transport)
        let message = match send_res {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        return Result::Err("ws: handshake send failed: " + message)
    }
    var raw: List<Int> = []
    var header_end = -1
    while header_end < 0 {
        let chunk_res = transport_read(transport, 4096)
        if chunk_res.is_err() {
            let ignored = transport_close(transport)
            let message = match chunk_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: handshake read failed: " + message)
        }
        let chunk = match chunk_res {
            Result::Ok(value) => value,
            Result::Err(_) => [],
        }
        if len(chunk) == 0 {
            let ignored = transport_close(transport)
            return Result::Err("ws: connection closed during handshake")
        }
        append_bytes(raw, chunk)
        header_end = find_header_end(raw)
        if len(raw) > 65536 && header_end < 0 {
            let ignored = transport_close(transport)
            return Result::Err("ws: handshake response headers too large")
        }
    }
    var head_bytes: List<Int> = []
    var i = 0
    while i < header_end {
        push(head_bytes, raw[i])
        i = i + 1
    }
    let head = bytes_to_string_ascii(head_bytes)
    let lines = split(replace(head, "\\r\\n", "\\n"), "\\n")
    if len(lines) == 0 {
        let ignored = transport_close(transport)
        return Result::Err("ws: empty handshake response")
    }
    let status = split(trim(lines[0]), " ")
    if len(status) < 2 || status[1] != "101" {
        let shown = trim(lines[0])
        let ignored = transport_close(transport)
        return Result::Err("ws: expected 101 Switching Protocols, got \`" + shown + "\`")
    }
    let resp_headers: Map<String, String> = Map::new()
    var li = 1
    while li < len(lines) {
        let line = lines[li]
        let colon = index_of(line, ":")
        if colon > 0 {
            resp_headers.insert(lower(trim(slice(line, 0, colon))), trim(slice(line, colon + 1, len(line))))
        }
        li = li + 1
    }
    if !header_token(resp_headers, "upgrade", "websocket") {
        let ignored = transport_close(transport)
        return Result::Err("ws: server response is missing \`Upgrade: websocket\`")
    }
    if !header_token(resp_headers, "connection", "upgrade") {
        let ignored = transport_close(transport)
        return Result::Err("ws: server response is missing \`Connection: Upgrade\`")
    }
    let expected = accept_for_key(key)
    let got = trim(resp_headers.get_or("sec-websocket-accept", ""))
    if got != expected {
        let ignored = transport_close(transport)
        return Result::Err("ws: server Sec-WebSocket-Accept does not match the key")
    }
    let after = header_end + 4
    var leftover: List<Int> = []
    var r = after
    while r < len(raw) {
        push(leftover, raw[r] % 256)
        r = r + 1
    }
    let stream = stream_new(false, default_max_bytes())
    append_bytes(stream.buffer, leftover)
    return Result::Ok(Client { transport: transport, stream: stream, tls: parsed.tls, closed: [false] })
}

/// Connect to a ws:// or wss:// URL. Certificates are always verified with
/// the shipped CA bundle (or VELITH_CA_BUNDLE / connect_with_trust).
fn connect(url: String, headers: Map<String, String>) -> Result<Client, String> {
    let pem = default_trust_pem()?
    return connect_with_trust(url, headers, pem)
}

fn (client: Client) send_bytes(bytes: List<Int>) -> Result<Bool, String> {
    if client.closed[0] {
        return Result::Err("ws: connection is closed")
    }
    let sent = transport_write(client.transport, bytes)
    if sent.is_err() {
        let message = match sent {
            Result::Ok(_) => "",
            Result::Err(e) => e,
        }
        return Result::Err("ws: send failed: " + message)
    }
    return Result::Ok(true)
}

fn (client: Client) send_text(text: String) -> Result<Bool, String> {
    return client.send_bytes(encode_text_frame(text, true))
}

fn (client: Client) send_binary(bytes: List<Int>) -> Result<Bool, String> {
    return client.send_bytes(encode_binary_frame(bytes, true))
}

fn (client: Client) ping(payload: List<Int>) -> Result<Bool, String> {
    return client.send_bytes(encode_ping_frame(payload, true))
}

fn (client: Client) pong(payload: List<Int>) -> Result<Bool, String> {
    return client.send_bytes(encode_pong_frame(payload, true))
}

fn (client: Client) recv() -> Result<Message, String> {
    if client.closed[0] {
        return Result::Err("ws: connection is closed")
    }
    while true {
        var pending: List<Message> = []
        let fed = feed(client.stream, [])
        if fed.is_ok() {
            pending = match fed {
                Result::Ok(value) => value,
                Result::Err(_) => [],
            }
        } else {
            let failure = match fed {
                Result::Ok(_) => WsError { code: 0, message: "" },
                Result::Err(e) => e,
            }
            let ignored = client.send_bytes(encode_close_frame(failure.code, failure.message, true))
            return Result::Err(failure.message)
        }
        var i = 0
        while i < len(pending) {
            let msg = pending[i]
            if msg.kind == "ping" {
                let ignored = client.pong(msg.binary)
            } else if msg.kind == "pong" {
                // ignore
            } else {
                if msg.kind == "close" {
                    set_bool(client.closed, 0, true)
                }
                return Result::Ok(msg)
            }
            i = i + 1
        }
        let chunk_res = transport_read(client.transport, 8192)
        if chunk_res.is_err() {
            let message = match chunk_res {
                Result::Ok(_) => "",
                Result::Err(e) => e,
            }
            return Result::Err("ws: recv failed: " + message)
        }
        let chunk = match chunk_res {
            Result::Ok(value) => value,
            Result::Err(_) => [],
        }
        if len(chunk) == 0 {
            set_bool(client.closed, 0, true)
            return Result::Err("ws: connection closed by peer")
        }
        append_bytes(client.stream.buffer, chunk)
        let fed2 = feed(client.stream, [])
        if fed2.is_err() {
            let failure = match fed2 {
                Result::Ok(_) => WsError { code: 0, message: "" },
                Result::Err(e) => e,
            }
            let ignored = client.send_bytes(encode_close_frame(failure.code, failure.message, true))
            return Result::Err(failure.message)
        }
        let msgs = match fed2 {
            Result::Ok(value) => value,
            Result::Err(_) => [],
        }
        var k = 0
        while k < len(msgs) {
            let msg = msgs[k]
            if msg.kind == "ping" {
                let ignored = client.pong(msg.binary)
            } else if msg.kind == "pong" {
                // ignore
            } else {
                if msg.kind == "close" {
                    set_bool(client.closed, 0, true)
                }
                return Result::Ok(msg)
            }
            k = k + 1
        }
    }
    return Result::Err("ws: recv failed")
}

/// Send a close frame and wait briefly for the peer's close frame.
fn (client: Client) close(code: Int, reason: String) -> Result<Bool, String> {
    if client.closed[0] {
        return Result::Ok(true)
    }
    let send_res = client.send_bytes(encode_close_frame(code, reason, true))
    set_bool(client.closed, 0, true)
    var waited = 0
    while waited < 200 {
        let fed = feed(client.stream, [])
        if fed.is_ok() {
            let msgs = match fed {
                Result::Ok(value) => value,
                Result::Err(_) => [],
            }
            var i = 0
            while i < len(msgs) {
                if msgs[i].kind == "close" {
                    let ignored = transport_close(client.transport)
                    return send_res
                }
                i = i + 1
            }
        }
        // A short non-blocking style read: peer usually replies immediately.
        let poll_res = net::poll([transport_fd(client.transport)], 20)
        if poll_res.is_ok() {
            let ready = match poll_res {
                Result::Ok(value) => value,
                Result::Err(_) => [],
            }
            if len(ready) > 0 {
                let chunk_res = transport_read(client.transport, 1024)
                if chunk_res.is_ok() {
                    let chunk = match chunk_res {
                        Result::Ok(value) => value,
                        Result::Err(_) => [],
                    }
                    if len(chunk) == 0 {
                        let ignored = transport_close(client.transport)
                        return send_res
                    }
                    append_bytes(client.stream.buffer, chunk)
                    let fed2 = feed(client.stream, [])
                    if fed2.is_ok() {
                        let msgs = match fed2 {
                            Result::Ok(value) => value,
                            Result::Err(_) => [],
                        }
                        var j = 0
                        while j < len(msgs) {
                            if msgs[j].kind == "close" {
                                let ignored = transport_close(client.transport)
                                return send_res
                            }
                            j = j + 1
                        }
                    }
                }
            }
        }
        waited = waited + 20
    }
    let ignored = transport_close(client.transport)
    return send_res
}

fn transport_fd(transport: Transport) -> Int {
    return match transport {
        Transport::Plain(fd) => fd,
        Transport::Tls(conn) => conn.fd,
    }
}

fn find_header_end(bytes: List<Int>) -> Int {
    var i = 0
    while i + 3 < len(bytes) {
        if bytes[i] % 256 == 13 && bytes[i + 1] % 256 == 10 && bytes[i + 2] % 256 == 13 && bytes[i + 3] % 256 == 10 {
            return i
        }
        i = i + 1
    }
    return -1
}
`,x509:`// X.509 certificate parsing and path validation (v0.39).
//
// Pure Velith: a small strict DER reader, X.509 Certificate parser, RFC 6125
// DNS hostname matching, validity checks against a caller-supplied Unix time,
// signature verification through std::sig and trust-store based chain
// verification. The trust store is always supplied by the caller; there are no
// built-in roots and no "accept anything" path.
import std::crypto as c
import std::sig as sig

// ---- DER reader ----
struct DerTlv {
    cls: Int,
    constructed: Bool,
    number: Int,
    start: Int,
    value_start: Int,
    end: Int,
}

fn x509_slice(data: List<Int>, start: Int, end: Int) -> Result<List<Int>, String> {
    if start < 0 || end < start || end > len(data) {
        return Result::Err("x509: byte slice out of range")
    }
    var out: List<Int> = []
    var i = start
    while i < end {
        push(out, data[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn x509_bytes_eq(a: List<Int>, b: List<Int>) -> Bool {
    if len(a) != len(b) {
        return false
    }
    var i = 0
    while i < len(a) {
        if a[i] != b[i] {
            return false
        }
        i = i + 1
    }
    return true
}

fn x509_fail(prefix: String, message: String) -> Result<DerTlv, String> {
    return Result::Err("x509: " + prefix + ": " + message)
}

/// Read one DER TLV at \`offset\`. Only definite-length, minimally encoded
/// definite lengths and minimally encoded tags are accepted. \`depth\` is the
/// current nesting depth and is checked against 16.
fn der_read_tlv(data: List<Int>, offset: Int, depth: Int) -> Result<DerTlv, String> {
    if depth > 16 {
        return Result::Err("x509: DER nesting exceeds depth limit")
    }
    let n = len(data)
    if offset < 0 || offset >= n {
        return Result::Err("x509: DER TLV truncated (no tag)")
    }
    let first = data[offset]
    if first < 0 || first > 255 {
        return Result::Err("x509: DER byte out of range")
    }
    let cls = first / 64
    let is_constructed = first / 32 % 2 == 1
    var number = first % 32
    var pos = offset + 1
    if number == 31 {
        number = 0
        var digits = 0
        var done = false
        while !done {
            if pos >= n {
                return Result::Err("x509: DER high tag number truncated")
            }
            let b = data[pos]
            if digits == 0 && b == 128 {
                return Result::Err("x509: DER non-minimal tag encoding")
            }
            digits = digits + 1
            if digits > 8 {
                return Result::Err("x509: DER tag number too large")
            }
            number = number * 128 + b % 128
            pos = pos + 1
            if b < 128 {
                done = true
            }
        }
        if number < 31 {
            return Result::Err("x509: DER tag number uses non-minimal form")
        }
    }
    if pos >= n {
        return Result::Err("x509: DER length truncated")
    }
    let lb = data[pos]
    pos = pos + 1
    var length = 0
    if lb < 128 {
        length = lb
    } else if lb == 128 {
        return Result::Err("x509: DER indefinite length is not allowed")
    } else {
        let count = lb - 128
        if count > 4 {
            return Result::Err("x509: DER length field too large")
        }
        if pos + count > n {
            return Result::Err("x509: DER length field truncated")
        }
        if data[pos] == 0 {
            return Result::Err("x509: DER non-minimal length encoding")
        }
        var i = 0
        while i < count {
            length = length * 256 + data[pos + i]
            i = i + 1
        }
        pos = pos + count
        if length < 128 {
            return Result::Err("x509: DER long-form length for a short value")
        }
    }
    if length > n - pos {
        return Result::Err("x509: DER length overruns input")
    }
    return Result::Ok(
        DerTlv {
            cls: cls,
            constructed: is_constructed,
            number: number,
            start: offset,
            value_start: pos,
            end: pos + length,
        },
    )
}

/// Recursively validate a DER TLV tree (for constructed values) and return the
/// offset just past the TLV. Enforces the nesting depth cap.
fn der_validate(data: List<Int>, offset: Int, depth: Int) -> Result<Int, String> {
    if depth > 16 {
        return Result::Err("x509: DER nesting exceeds depth limit")
    }
    let t = der_read_tlv(data, offset, depth)?
    if t.constructed {
        var p = t.value_start
        while p < t.end {
            p = der_validate(data, p, depth + 1)?
        }
        if p != t.end {
            return Result::Err("x509: DER constructed length mismatch")
        }
    }
    return Result::Ok(t.end)
}

fn der_is(t: DerTlv, cls: Int, constructed: Bool, number: Int) -> Bool {
    return t.cls == cls && t.constructed == constructed && t.number == number
}

fn der_require(
    t: DerTlv,
    cls: Int,
    constructed: Bool,
    number: Int,
    what: String,
) -> Result<Bool, String> {
    if !der_is(t, cls, constructed, number) {
        return Result::Err("x509: expected " + what)
    }
    return Result::Ok(true)
}

fn der_children(data: List<Int>, parent: DerTlv, depth: Int) -> Result<List<DerTlv>, String> {
    var out: List<DerTlv> = []
    var p = parent.value_start
    while p < parent.end {
        let child = der_read_tlv(data, p, depth)?
        push(out, child)
        p = child.end
    }
    if p != parent.end {
        return Result::Err("x509: DER children do not fill parent")
    }
    return Result::Ok(out)
}

fn der_content(data: List<Int>, t: DerTlv) -> Result<List<Int>, String> {
    return x509_slice(data, t.value_start, t.end)
}

fn der_integer_positive(data: List<Int>, t: DerTlv, what: String) -> Result<List<Int>, String> {
    der_require(t, 0, false, 2, what)?
    let raw = der_content(data, t)?
    if len(raw) == 0 {
        return Result::Err("x509: empty INTEGER for " + what)
    }
    if raw[0] >= 128 {
        return Result::Err("x509: negative INTEGER for " + what)
    }
    if len(raw) > 1 && raw[0] == 0 && raw[1] < 128 {
        return Result::Err("x509: non-minimal INTEGER for " + what)
    }
    var out: List<Int> = []
    var i = 0
    if len(raw) > 1 && raw[0] == 0 {
        i = 1
    }
    while i < len(raw) {
        push(out, raw[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn der_small_uint(data: List<Int>, t: DerTlv, what: String) -> Result<Int, String> {
    let raw = der_integer_positive(data, t, what)?
    if len(raw) == 0 {
        return Result::Ok(0)
    }
    if len(raw) > 4 {
        return Result::Err("x509: INTEGER too large for " + what)
    }
    var v = 0
    var i = 0
    while i < len(raw) {
        v = v * 256 + raw[i]
        i = i + 1
    }
    return Result::Ok(v)
}

fn der_boolean(data: List<Int>, t: DerTlv, what: String) -> Result<Bool, String> {
    der_require(t, 0, false, 1, what)?
    let raw = der_content(data, t)?
    if len(raw) != 1 {
        return Result::Err("x509: malformed BOOLEAN for " + what)
    }
    if raw[0] == 0 {
        return Result::Ok(false)
    }
    if raw[0] == 255 {
        return Result::Ok(true)
    }
    return Result::Err("x509: non-canonical BOOLEAN for " + what)
}

fn der_octet_string(data: List<Int>, t: DerTlv, what: String) -> Result<List<Int>, String> {
    der_require(t, 0, false, 4, what)?
    return der_content(data, t)
}

fn der_bit_string(data: List<Int>, t: DerTlv, what: String) -> Result<List<Int>, String> {
    der_require(t, 0, false, 3, what)?
    let raw = der_content(data, t)?
    if len(raw) == 0 {
        return Result::Err("x509: empty BIT STRING for " + what)
    }
    let unused = raw[0]
    if unused > 7 {
        return Result::Err("x509: invalid BIT STRING unused-bit count for " + what)
    }
    var out: List<Int> = []
    var i = 1
    while i < len(raw) {
        push(out, raw[i])
        i = i + 1
    }
    if len(out) == 0 && unused != 0 {
        return Result::Err("x509: BIT STRING has unused bits but no data for " + what)
    }
    if len(out) > 0 && unused > 0 {
        let last = out[len(out) - 1]
        if last % x509_pow2(unused) != 0 {
            return Result::Err("x509: BIT STRING unused bits are not zero for " + what)
        }
    }
    return Result::Ok(out)
}

fn x509_pow2(n: Int) -> Int {
    var v = 1
    var i = 0
    while i < n {
        v = v * 2
        i = i + 1
    }
    return v
}

fn x509_bit(raw: List<Int>, index: Int) -> Int {
    let byte_index = index / 8
    if byte_index < 0 || byte_index >= len(raw) {
        return 0
    }
    let shift = 7 - index % 8
    return raw[byte_index] / x509_pow2(shift) % 2
}

// ---- OID and text helpers ----
struct OidArc {
    value: Int,
    next: Int,
}

fn oid_read_arc(bytes: List<Int>, pos: Int) -> Result<OidArc, String> {
    var value = 0
    var digits = 0
    var p = pos
    var done = false
    while !done {
        if p >= len(bytes) {
            return Result::Err("x509: OID subidentifier truncated")
        }
        let b = bytes[p]
        if digits == 0 && b == 128 {
            return Result::Err("x509: OID non-minimal subidentifier")
        }
        digits = digits + 1
        if digits > 8 {
            return Result::Err("x509: OID subidentifier too large")
        }
        value = value * 128 + b % 128
        p = p + 1
        if b < 128 {
            done = true
        }
    }
    return Result::Ok(OidArc { value: value, next: p })
}

fn oid_to_string(bytes: List<Int>) -> Result<String, String> {
    if len(bytes) == 0 {
        return Result::Err("x509: empty OID")
    }
    let first = oid_read_arc(bytes, 0)?
    var text = ""
    if first.value < 40 {
        text = "0." + from_int(first.value)
    } else if first.value < 80 {
        text = "1." + from_int(first.value - 40)
    } else {
        text = "2." + from_int(first.value - 80)
    }
    var p = first.next
    while p < len(bytes) {
        let arc = oid_read_arc(bytes, p)?
        text = text + "." + from_int(arc.value)
        p = arc.next
    }
    return Result::Ok(text)
}

fn der_oid(data: List<Int>, t: DerTlv, what: String) -> Result<String, String> {
    der_require(t, 0, false, 6, what)?
    let raw = der_content(data, t)?
    return oid_to_string(raw)
}

fn x509_ascii_to_string(bytes: List<Int>) -> Result<String, String> {
    var out = ""
    var i = 0
    while i < len(bytes) {
        let b = bytes[i]
        if b < 32 || b > 126 {
            return Result::Err("x509: non-ASCII byte in IA5String")
        }
        out = out + from_codepoint(b)
        i = i + 1
    }
    return Result::Ok(out)
}

fn bytes_to_text_ascii(bytes: List<Int>) -> Result<String, String> {
    var out = ""
    var i = 0
    while i < len(bytes) {
        out = out + from_codepoint(bytes[i])
        i = i + 1
    }
    return Result::Ok(out)
}

fn utf8_decode(bytes: List<Int>) -> Result<String, String> {
    var out = ""
    var i = 0
    let n = len(bytes)
    while i < n {
        let b = bytes[i]
        if b < 128 {
            if b == 0 {
                return Result::Err("x509: NUL in text string")
            }
            out = out + from_codepoint(b)
            i = i + 1
        } else if b >= 194 && b <= 223 {
            if i + 1 >= n {
                return Result::Err("x509: truncated UTF-8 sequence")
            }
            let b1 = bytes[i + 1]
            if b1 < 128 || b1 > 191 {
                return Result::Err("x509: invalid UTF-8 continuation byte")
            }
            out = out + from_codepoint((b - 192) * 64 + (b1 - 128))
            i = i + 2
        } else if b >= 224 && b <= 239 {
            if i + 2 >= n {
                return Result::Err("x509: truncated UTF-8 sequence")
            }
            let b1 = bytes[i + 1]
            let b2 = bytes[i + 2]
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 {
                return Result::Err("x509: invalid UTF-8 continuation byte")
            }
            if b == 224 && b1 < 160 {
                return Result::Err("x509: overlong UTF-8 sequence")
            }
            if b == 237 && b1 > 159 {
                return Result::Err("x509: UTF-8 surrogate code point")
            }
            let cp = (b - 224) * 4096 + (b1 - 128) * 64 + (b2 - 128)
            out = out + from_codepoint(cp)
            i = i + 3
        } else if b >= 240 && b <= 244 {
            if i + 3 >= n {
                return Result::Err("x509: truncated UTF-8 sequence")
            }
            let b1 = bytes[i + 1]
            let b2 = bytes[i + 2]
            let b3 = bytes[i + 3]
            if b1 < 128 || b1 > 191 || b2 < 128 || b2 > 191 || b3 < 128 || b3 > 191 {
                return Result::Err("x509: invalid UTF-8 continuation byte")
            }
            if b == 240 && b1 < 144 {
                return Result::Err("x509: overlong UTF-8 sequence")
            }
            if b == 244 && b1 > 143 {
                return Result::Err("x509: UTF-8 code point out of range")
            }
            let cp = (b - 240) * 262144 + (b1 - 128) * 4096 + (b2 - 128) * 64 + (b3 - 128)
            out = out + from_codepoint(cp)
            i = i + 4
        } else {
            return Result::Err("x509: invalid UTF-8 leading byte")
        }
    }
    return Result::Ok(out)
}

// ---- Time parsing ----
fn x509_digits(bytes: List<Int>, start: Int, count: Int) -> Result<Int, String> {
    var v = 0
    var i = 0
    while i < count {
        let b = bytes[start + i]
        if b < 48 || b > 57 {
            return Result::Err("x509: non-digit in certificate time")
        }
        v = v * 10 + (b - 48)
        i = i + 1
    }
    return Result::Ok(v)
}

fn x509_floor_div(a: Int, b: Int) -> Int {
    let q = a / b
    if a % b < 0 {
        return q - 1
    }
    return q
}

fn x509_days_from_civil(y: Int, m: Int, d: Int) -> Int {
    var yy = y
    if m <= 2 {
        yy = yy - 1
    }
    let era = x509_floor_div(yy, 400)
    let yoe = yy - era * 400
    var mp = m - 3
    if m <= 2 {
        mp = m + 9
    }
    let doy = (153 * mp + 2) / 5 + d - 1
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
    return era * 146097 + doe - 719468
}

fn x509_is_leap(y: Int) -> Bool {
    return y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)
}

fn x509_days_in_month(y: Int, m: Int) -> Int {
    if m == 2 {
        if x509_is_leap(y) {
            return 29
        }
        return 28
    }
    if m == 4 || m == 6 || m == 9 || m == 11 {
        return 30
    }
    return 31
}

fn x509_pad(num: Int, width: Int) -> String {
    var s = from_int(num)
    while len(s) < width {
        s = "0" + s
    }
    return s
}

struct X509Time {
    unix: Int,
    text: String,
}

fn parse_x509_time(data: List<Int>, t: DerTlv, depth: Int) -> Result<X509Time, String> {
    if depth > 16 {
        return Result::Err("x509: DER nesting exceeds depth limit")
    }
    if t.cls != 0 || t.constructed {
        return Result::Err("x509: time is not a primitive universal value")
    }
    if t.number != 23 && t.number != 24 {
        return Result::Err("x509: expected UTCTime or GeneralizedTime")
    }
    let raw = der_content(data, t)?
    let utc = t.number == 23
    var expected_len = 13
    if !utc {
        expected_len = 15
    }
    if len(raw) != expected_len {
        return Result::Err("x509: certificate time has wrong length")
    }
    if raw[len(raw) - 1] != 90 {
        return Result::Err("x509: certificate time must end in Z")
    }
    var year = 0
    var pos = 0
    if utc {
        let yy = x509_digits(raw, 0, 2)?
        if yy >= 50 {
            year = 1900 + yy
        } else {
            year = 2000 + yy
        }
        pos = 2
    } else {
        year = x509_digits(raw, 0, 4)?
        pos = 4
    }
    let month = x509_digits(raw, pos, 2)?
    let day = x509_digits(raw, pos + 2, 2)?
    let hour = x509_digits(raw, pos + 4, 2)?
    let minute = x509_digits(raw, pos + 6, 2)?
    let second = x509_digits(raw, pos + 8, 2)?
    if month < 1 || month > 12 {
        return Result::Err("x509: certificate time month out of range")
    }
    if day < 1 || day > x509_days_in_month(year, month) {
        return Result::Err("x509: certificate time day out of range")
    }
    if hour > 23 || minute > 59 || second > 59 {
        return Result::Err("x509: certificate time clock out of range")
    }
    let days = x509_days_from_civil(year, month, day)
    let unix = days * 86400 + hour * 3600 + minute * 60 + second
    let text = x509_pad(year, 4) + "-" + x509_pad(month, 2) + "-" + x509_pad(day, 2) + "T" +
        x509_pad(hour, 2) +
        ":" +
        x509_pad(minute, 2) +
        ":" +
        x509_pad(second, 2) +
        "Z"
    return Result::Ok(X509Time { unix: unix, text: text })
}

// ---- Algorithm identifiers ----
struct X509Alg {
    oid: String,
    name: String,
}

fn x509_sig_alg_name(oid: String) -> String {
    if oid == "1.2.840.113549.1.1.11" {
        return "sha256WithRSAEncryption"
    }
    if oid == "1.2.840.113549.1.1.12" {
        return "sha384WithRSAEncryption"
    }
    if oid == "1.2.840.113549.1.1.13" {
        return "sha512WithRSAEncryption"
    }
    if oid == "1.2.840.10045.4.3.2" {
        return "ecdsa-with-SHA256"
    }
    if oid == "1.2.840.10045.4.3.3" {
        return "ecdsa-with-SHA384"
    }
    if oid == "1.2.840.10045.4.3.4" {
        return "ecdsa-with-SHA512"
    }
    if oid == "1.3.101.112" {
        return "Ed25519"
    }
    return ""
}

fn parse_x509_sig_alg(data: List<Int>, t: DerTlv, depth: Int) -> Result<X509Alg, String> {
    der_require(t, 0, true, 16, "signature AlgorithmIdentifier SEQUENCE")?
    let kids = der_children(data, t, depth)?
    if len(kids) == 0 || len(kids) > 2 {
        return Result::Err("x509: malformed signature AlgorithmIdentifier")
    }
    let oid = der_oid(data, kids[0], "signature algorithm OID")?
    let name = x509_sig_alg_name(oid)
    if name == "" {
        return Result::Err("x509: unsupported signature algorithm " + oid)
    }
    if name == "sha256WithRSAEncryption" || name == "sha384WithRSAEncryption" ||
        name == "sha512WithRSAEncryption" {
        if len(kids) != 2 {
            return Result::Err("x509: RSA signature algorithm requires NULL parameters")
        }
        der_require(kids[1], 0, false, 5, "RSA signature algorithm NULL parameters")?
        let raw = der_content(data, kids[1])?
        if len(raw) != 0 {
            return Result::Err("x509: RSA signature algorithm NULL parameters are not empty")
        }
    } else {
        if len(kids) != 1 {
            return Result::Err("x509: signature algorithm must not have parameters")
        }
    }
    return Result::Ok(X509Alg { oid: oid, name: name })
}

// ---- Names ----
fn x509_name_attr_label(oid: String) -> String {
    if oid == "2.5.4.3" {
        return "CN"
    }
    if oid == "2.5.4.6" {
        return "C"
    }
    if oid == "2.5.4.7" {
        return "L"
    }
    if oid == "2.5.4.8" {
        return "ST"
    }
    if oid == "2.5.4.10" {
        return "O"
    }
    if oid == "2.5.4.11" {
        return "OU"
    }
    if oid == "2.5.4.5" {
        return "serialNumber"
    }
    return oid
}

fn parse_name_value(data: List<Int>, t: DerTlv) -> Result<String, String> {
    if t.cls != 0 || t.constructed {
        return Result::Err("x509: Name attribute value is not a primitive string")
    }
    let raw = der_content(data, t)?
    if t.number == 12 {
        return utf8_decode(raw)
    }
    if t.number == 19 || t.number == 22 || t.number == 26 {
        return x509_ascii_to_string(raw)
    }
    if t.number == 20 {
        return utf8_decode(raw)
    }
    return Result::Err("x509: unsupported Name attribute string type")
}

fn parse_x509_name(data: List<Int>, t: DerTlv, depth: Int) -> Result<String, String> {
    der_require(t, 0, true, 16, "Name SEQUENCE")?
    var rdn_texts: List<String> = []
    var p = t.value_start
    while p < t.end {
        let rdn = der_read_tlv(data, p, depth + 1)?
        der_require(rdn, 0, true, 17, "Name RDN SET")?
        let attrs = der_children(data, rdn, depth + 2)?
        if len(attrs) == 0 {
            return Result::Err("x509: empty Name RDN")
        }
        var attr_text = ""
        var ai = 0
        while ai < len(attrs) {
            let atv = attrs[ai]
            der_require(atv, 0, true, 16, "AttributeTypeAndValue")?
            let parts = der_children(data, atv, depth + 3)?
            if len(parts) != 2 {
                return Result::Err("x509: malformed AttributeTypeAndValue")
            }
            let oid = der_oid(data, parts[0], "Name attribute OID")?
            let val = parse_name_value(data, parts[1])?
            if ai > 0 {
                attr_text = attr_text + "+"
            }
            attr_text = attr_text + x509_name_attr_label(oid) + "=" + val
            ai = ai + 1
        }
        push(rdn_texts, attr_text)
        p = rdn.end
    }
    if p != t.end {
        return Result::Err("x509: Name SEQUENCE length mismatch")
    }
    if len(rdn_texts) == 0 {
        return Result::Err("x509: empty Name")
    }
    var out = ""
    var i = 0
    while i < len(rdn_texts) {
        if i > 0 {
            out = out + ", "
        }
        out = out + rdn_texts[i]
        i = i + 1
    }
    return Result::Ok(out)
}

// ---- SubjectAltName ----
struct X509San {
    dns_names: List<String>,
    ip_addresses: List<List<Int>>,
}

fn parse_subject_alt_name(value_der: List<Int>) -> Result<X509San, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after subjectAltName")
    }
    let seq = der_read_tlv(value_der, 0, 0)?
    der_require(seq, 0, true, 16, "subjectAltName GeneralNames SEQUENCE")?
    let kids = der_children(value_der, seq, 1)?
    if len(kids) == 0 {
        return Result::Err("x509: empty subjectAltName")
    }
    var dns_names: List<String> = []
    var ip_addresses: List<List<Int>> = []
    var i = 0
    while i < len(kids) {
        let gn = kids[i]
        if gn.cls != 2 || gn.constructed {
            return Result::Err("x509: unsupported or malformed subjectAltName entry")
        }
        if gn.number == 2 {
            let raw = der_content(value_der, gn)?
            if len(raw) == 0 {
                return Result::Err("x509: empty dNSName in subjectAltName")
            }
            var j = 0
            while j < len(raw) {
                if raw[j] < 33 || raw[j] > 126 {
                    return Result::Err("x509: non-ASCII dNSName in subjectAltName")
                }
                j = j + 1
            }
            let name = bytes_to_text_ascii(raw)?
            push(dns_names, name)
        } else if gn.number == 7 {
            let raw = der_content(value_der, gn)?
            if len(raw) != 4 && len(raw) != 16 {
                return Result::Err("x509: iPAddress SAN must be 4 or 16 bytes")
            }
            push(ip_addresses, raw)
        } else {
            return Result::Err(
                "x509: unsupported GeneralName tag in subjectAltName (only dNSName and iPAddress)",
            )
        }
        i = i + 1
    }
    return Result::Ok(X509San { dns_names: dns_names, ip_addresses: ip_addresses })
}

// ---- Extensions ----
struct X509BasicConstraints {
    is_ca: Bool,
    has_path_len: Bool,
    path_len: Int,
}

fn parse_basic_constraints(value_der: List<Int>) -> Result<X509BasicConstraints, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after basicConstraints")
    }
    let seq = der_read_tlv(value_der, 0, 0)?
    der_require(seq, 0, true, 16, "basicConstraints SEQUENCE")?
    let kids = der_children(value_der, seq, 1)?
    var is_ca = false
    var has_path = false
    var path = -1
    var idx = 0
    if idx < len(kids) && der_is(kids[idx], 0, false, 1) {
        is_ca = der_boolean(value_der, kids[idx], "basicConstraints cA")?
        idx = idx + 1
    }
    if idx < len(kids) {
        path = der_small_uint(value_der, kids[idx], "basicConstraints pathLenConstraint")?
        has_path = true
        idx = idx + 1
        if !is_ca {
            return Result::Err("x509: pathLenConstraint requires cA TRUE")
        }
    }
    if idx != len(kids) {
        return Result::Err("x509: malformed basicConstraints")
    }
    return Result::Ok(X509BasicConstraints { is_ca: is_ca, has_path_len: has_path, path_len: path })
}

struct X509KeyUsage {
    bits: Int,
    raw: List<Int>,
}

fn parse_key_usage(value_der: List<Int>) -> Result<X509KeyUsage, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after keyUsage")
    }
    let bs = der_read_tlv(value_der, 0, 0)?
    der_require(bs, 0, false, 3, "keyUsage BIT STRING")?
    let raw_content = der_content(value_der, bs)?
    if len(raw_content) < 2 {
        return Result::Err("x509: keyUsage BIT STRING has no bits")
    }
    let unused = raw_content[0]
    if unused > 7 {
        return Result::Err("x509: keyUsage has invalid unused-bit count")
    }
    var bits_raw: List<Int> = []
    var i = 1
    while i < len(raw_content) {
        push(bits_raw, raw_content[i])
        i = i + 1
    }
    if len(bits_raw) > 2 {
        return Result::Err("x509: keyUsage has more than 9 bits")
    }
    let last = bits_raw[len(bits_raw) - 1]
    if unused > 0 && last % x509_pow2(unused) != 0 {
        return Result::Err("x509: keyUsage unused bits are not zero")
    }
    let total_bits = len(bits_raw) * 8 - unused
    if total_bits < 1 {
        return Result::Err("x509: keyUsage has no bits")
    }
    if x509_bit(bits_raw, total_bits - 1) != 1 {
        return Result::Err("x509: keyUsage has non-minimal trailing zero bits")
    }
    var mask = 0
    var bit = 0
    let limit = total_bits
    if limit > 9 {
        return Result::Err("x509: keyUsage has more than 9 bits")
    }
    while bit < limit {
        if x509_bit(bits_raw, bit) == 1 {
            mask = mask + x509_pow2(bit)
        }
        bit = bit + 1
    }
    return Result::Ok(X509KeyUsage { bits: mask, raw: bits_raw })
}

fn parse_ext_key_usage(value_der: List<Int>) -> Result<Bool, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after extendedKeyUsage")
    }
    let seq = der_read_tlv(value_der, 0, 0)?
    der_require(seq, 0, true, 16, "extendedKeyUsage SEQUENCE")?
    let kids = der_children(value_der, seq, 1)?
    if len(kids) == 0 {
        return Result::Err("x509: empty extendedKeyUsage")
    }
    var server_auth = false
    var i = 0
    while i < len(kids) {
        let oid = der_oid(value_der, kids[i], "extendedKeyUsage OID")?
        if oid == "1.3.6.1.5.5.7.3.1" {
            server_auth = true
        }
        i = i + 1
    }
    return Result::Ok(server_auth)
}

fn parse_ski(value_der: List<Int>) -> Result<List<Int>, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after subjectKeyIdentifier")
    }
    let t = der_read_tlv(value_der, 0, 0)?
    let key_id = der_octet_string(value_der, t, "subjectKeyIdentifier OCTET STRING")?
    if len(key_id) == 0 {
        return Result::Err("x509: empty subjectKeyIdentifier")
    }
    return Result::Ok(key_id)
}

struct X509Aki {
    has_key_id: Bool,
    key_id: List<Int>,
}

fn parse_aki(value_der: List<Int>) -> Result<X509Aki, String> {
    let end = der_validate(value_der, 0, 0)?
    if end != len(value_der) {
        return Result::Err("x509: trailing bytes after authorityKeyIdentifier")
    }
    let seq = der_read_tlv(value_der, 0, 0)?
    der_require(seq, 0, true, 16, "authorityKeyIdentifier SEQUENCE")?
    let kids = der_children(value_der, seq, 1)?
    if len(kids) == 0 {
        return Result::Err("x509: empty authorityKeyIdentifier")
    }
    var has = false
    var key_id: List<Int> = []
    var i = 0
    while i < len(kids) {
        let k = kids[i]
        if k.cls != 2 {
            return Result::Err("x509: malformed authorityKeyIdentifier entry")
        }
        if k.constructed {
            return Result::Err("x509: constructed authorityKeyIdentifier entry")
        }
        if k.number == 0 {
            if has {
                return Result::Err("x509: duplicate authorityKeyIdentifier keyIdentifier")
            }
            let raw = der_content(value_der, k)?
            if len(raw) == 0 {
                return Result::Err("x509: empty authorityKeyIdentifier keyIdentifier")
            }
            key_id = raw
            has = true
        } else if k.number == 1 || k.number == 2 {
            let ignored_aki_field = der_content(value_der, k)?
        } else {
            return Result::Err("x509: unknown authorityKeyIdentifier entry")
        }
        i = i + 1
    }
    return Result::Ok(X509Aki { has_key_id: has, key_id: key_id })
}

struct X509Extensions {
    has_basic_constraints: Bool,
    is_ca: Bool,
    path_len: Int,
    has_key_usage: Bool,
    key_usage_bits: Int,
    has_ext_key_usage: Bool,
    ext_key_usage_server_auth: Bool,
    has_san: Bool,
    dns_names: List<String>,
    ip_addresses: List<List<Int>>,
    has_ski: Bool,
    ski: List<Int>,
    has_aki: Bool,
    aki: List<Int>,
}

fn parse_extensions(data: List<Int>, seq: DerTlv, depth: Int) -> Result<X509Extensions, String> {
    der_require(seq, 0, true, 16, "Extensions SEQUENCE")?
    let kids = der_children(data, seq, depth + 1)?
    var has_bc = false
    var is_ca = false
    var path_len = -1
    var has_ku = false
    var ku_bits = 0
    var has_eku = false
    var eku_server = false
    var has_san = false
    var dns_names: List<String> = []
    var ip_addresses: List<List<Int>> = []
    var has_ski = false
    var ski: List<Int> = []
    var has_aki = false
    var aki: List<Int> = []
    var seen: List<String> = []
    var i = 0
    while i < len(kids) {
        let ext = kids[i]
        der_require(ext, 0, true, 16, "Extension SEQUENCE")?
        let parts = der_children(data, ext, depth + 2)?
        if len(parts) < 2 || len(parts) > 3 {
            return Result::Err("x509: malformed Extension")
        }
        let oid = der_oid(data, parts[0], "extension OID")?
        var p = 1
        var critical = false
        if der_is(parts[p], 0, false, 1) {
            critical = der_boolean(data, parts[p], "extension critical flag")?
            p = p + 1
        }
        if p != len(parts) - 1 {
            return Result::Err("x509: malformed Extension fields")
        }
        let val = der_octet_string(data, parts[p], "extension extnValue")?
        var si = 0
        while si < len(seen) {
            if seen[si] == oid {
                return Result::Err("x509: duplicate extension " + oid)
            }
            si = si + 1
        }
        push(seen, oid)
        if oid == "2.5.29.19" {
            let bc = parse_basic_constraints(val)?
            has_bc = true
            is_ca = bc.is_ca
            if bc.has_path_len {
                path_len = bc.path_len
            } else {
                path_len = -1
            }
        } else if oid == "2.5.29.15" {
            let ku = parse_key_usage(val)?
            has_ku = true
            ku_bits = ku.bits
        } else if oid == "2.5.29.37" {
            let eku = parse_ext_key_usage(val)?
            has_eku = true
            eku_server = eku
        } else if oid == "2.5.29.17" {
            let san = parse_subject_alt_name(val)?
            has_san = true
            dns_names = san.dns_names
            ip_addresses = san.ip_addresses
        } else if oid == "2.5.29.14" {
            let id = parse_ski(val)?
            has_ski = true
            ski = id
        } else if oid == "2.5.29.35" {
            let a = parse_aki(val)?
            has_aki = a.has_key_id
            aki = a.key_id
        } else {
            if critical {
                return Result::Err("x509: unsupported critical extension " + oid)
            }
        }
        i = i + 1
    }
    return Result::Ok(
        X509Extensions {
            has_basic_constraints: has_bc,
            is_ca: is_ca,
            path_len: path_len,
            has_key_usage: has_ku,
            key_usage_bits: ku_bits,
            has_ext_key_usage: has_eku,
            ext_key_usage_server_auth: eku_server,
            has_san: has_san,
            dns_names: dns_names,
            ip_addresses: ip_addresses,
            has_ski: has_ski,
            ski: ski,
            has_aki: has_aki,
            aki: aki,
        },
    )
}

// ---- SubjectPublicKeyInfo ----
struct X509Spki {
    alg_oid: String,
    alg_name: String,
    key_kind: String,
    key_bytes: List<Int>,
    rsa_modulus: List<Int>,
    rsa_exponent: List<Int>,
}

fn parse_spki(data: List<Int>, t: DerTlv, depth: Int) -> Result<X509Spki, String> {
    der_require(t, 0, true, 16, "SubjectPublicKeyInfo SEQUENCE")?
    let kids = der_children(data, t, depth)?
    if len(kids) != 2 {
        return Result::Err("x509: malformed SubjectPublicKeyInfo")
    }
    let alg_t = kids[0]
    der_require(alg_t, 0, true, 16, "SPKI algorithm SEQUENCE")?
    let alg_parts = der_children(data, alg_t, depth + 1)?
    if len(alg_parts) == 0 || len(alg_parts) > 2 {
        return Result::Err("x509: malformed SPKI AlgorithmIdentifier")
    }
    let oid = der_oid(data, alg_parts[0], "SPKI algorithm OID")?
    let key_bytes = der_bit_string(data, kids[1], "subjectPublicKey")?
    if oid == "1.2.840.113549.1.1.1" {
        if len(alg_parts) != 2 {
            return Result::Err("x509: rsaEncryption requires NULL parameters")
        }
        der_require(alg_parts[1], 0, false, 5, "rsaEncryption NULL parameters")?
        let null_raw = der_content(data, alg_parts[1])?
        if len(null_raw) != 0 {
            return Result::Err("x509: rsaEncryption NULL parameters are not empty")
        }
        let rsa_end = der_validate(key_bytes, 0, 0)?
        if rsa_end != len(key_bytes) {
            return Result::Err("x509: trailing bytes after RSAPublicKey")
        }
        let rsa_t = der_read_tlv(key_bytes, 0, 0)?
        der_require(rsa_t, 0, true, 16, "RSAPublicKey SEQUENCE")?
        let rsa_kids = der_children(key_bytes, rsa_t, 1)?
        if len(rsa_kids) != 2 {
            return Result::Err("x509: malformed RSAPublicKey")
        }
        let modulus = der_integer_positive(key_bytes, rsa_kids[0], "RSA modulus")?
        let exponent = der_integer_positive(key_bytes, rsa_kids[1], "RSA exponent")?
        if len(exponent) == 0 || len(exponent) > 8 {
            return Result::Err("x509: RSA exponent out of range")
        }
        let validated_rsa_key = sig::rsa_public_key(modulus, exponent)?
        return Result::Ok(
            X509Spki {
                alg_oid: oid,
                alg_name: "rsaEncryption",
                key_kind: "rsa",
                key_bytes: key_bytes,
                rsa_modulus: modulus,
                rsa_exponent: exponent,
            },
        )
    }
    if oid == "1.2.840.10045.2.1" {
        if len(alg_parts) != 2 {
            return Result::Err("x509: id-ecPublicKey requires a named curve parameter")
        }
        let curve = der_oid(data, alg_parts[1], "EC named curve OID")?
        if curve == "1.2.840.10045.3.1.7" {
            let validated_p256_key = sig::p256_public_key(key_bytes)?
            return Result::Ok(
                X509Spki {
                    alg_oid: oid,
                    alg_name: "id-ecPublicKey",
                    key_kind: "p256",
                    key_bytes: key_bytes,
                    rsa_modulus: [],
                    rsa_exponent: [],
                },
            )
        }
        if curve == "1.3.132.0.34" {
            let validated_p384_key = sig::p384_public_key(key_bytes)?
            return Result::Ok(
                X509Spki {
                    alg_oid: oid,
                    alg_name: "id-ecPublicKey",
                    key_kind: "p384",
                    key_bytes: key_bytes,
                    rsa_modulus: [],
                    rsa_exponent: [],
                },
            )
        }
        return Result::Err("x509: unsupported EC curve " + curve + " (supported: P-256, P-384)")
    }
    if oid == "1.3.101.112" {
        if len(alg_parts) != 1 {
            return Result::Err("x509: Ed25519 SPKI must not have parameters")
        }
        let validated_ed_key = sig::ed25519_public_key(key_bytes)?
        return Result::Ok(
            X509Spki {
                alg_oid: oid,
                alg_name: "Ed25519",
                key_kind: "ed25519",
                key_bytes: key_bytes,
                rsa_modulus: [],
                rsa_exponent: [],
            },
        )
    }
    return Result::Err("x509: unsupported SPKI algorithm " + oid)
}

// ---- Certificate ----
struct X509Certificate {
    der: List<Int>,
    tbs: List<Int>,
    spki_der: List<Int>,
    version: Int,
    serial: List<Int>,
    serial_hex: String,
    sig_alg_oid: String,
    sig_alg_name: String,
    inner_sig_alg_oid: String,
    inner_sig_alg_name: String,
    issuer_der: List<Int>,
    issuer: String,
    subject_der: List<Int>,
    subject: String,
    not_before: Int,
    not_after: Int,
    not_before_text: String,
    not_after_text: String,
    spki_alg_oid: String,
    spki_alg_name: String,
    key_kind: String,
    key_bytes: List<Int>,
    rsa_modulus: List<Int>,
    rsa_exponent: List<Int>,
    is_ca: Bool,
    has_basic_constraints: Bool,
    path_len: Int,
    has_key_usage: Bool,
    key_usage_bits: Int,
    has_ext_key_usage: Bool,
    ext_key_usage_server_auth: Bool,
    has_san: Bool,
    dns_names: List<String>,
    ip_addresses: List<List<Int>>,
    has_ski: Bool,
    ski: List<Int>,
    has_aki: Bool,
    aki: List<Int>,
    signature: List<Int>,
}

fn parse_der_certificate(der: List<Int>) -> Result<X509Certificate, String> {
    if len(der) == 0 {
        return Result::Err("x509: empty certificate input")
    }
    let valid_end = der_validate(der, 0, 0)?
    if valid_end != len(der) {
        return Result::Err("x509: trailing bytes after certificate")
    }
    let top = der_read_tlv(der, 0, 0)?
    der_require(top, 0, true, 16, "Certificate SEQUENCE")?
    let top_kids = der_children(der, top, 1)?
    if len(top_kids) != 3 {
        return Result::Err("x509: Certificate SEQUENCE must have 3 fields")
    }
    let tbs_t = top_kids[0]
    der_require(tbs_t, 0, true, 16, "TBSCertificate SEQUENCE")?
    let tbs = x509_slice(der, tbs_t.start, tbs_t.end)?
    let outer_alg = parse_x509_sig_alg(der, top_kids[1], 1)?
    let signature = der_bit_string(der, top_kids[2], "Certificate signatureValue")?
    if len(signature) == 0 {
        return Result::Err("x509: empty certificate signatureValue")
    }
    let tbs_kids = der_children(der, tbs_t, 2)?
    var idx = 0
    var version = 1
    if idx < len(tbs_kids) && der_is(tbs_kids[idx], 2, true, 0) {
        let vwrap = der_children(der, tbs_kids[idx], 3)?
        if len(vwrap) != 1 {
            return Result::Err("x509: malformed explicit version")
        }
        let vnum = der_small_uint(der, vwrap[0], "certificate version")?
        if vnum > 2 {
            return Result::Err("x509: unsupported certificate version")
        }
        version = vnum + 1
        idx = idx + 1
    }
    if idx >= len(tbs_kids) {
        return Result::Err("x509: missing serialNumber")
    }
    let serial = der_integer_positive(der, tbs_kids[idx], "certificate serialNumber")?
    if len(serial) == 0 {
        return Result::Err("x509: zero certificate serialNumber")
    }
    idx = idx + 1
    if idx + 5 > len(tbs_kids) {
        return Result::Err("x509: TBSCertificate is missing required fields")
    }
    let inner_alg = parse_x509_sig_alg(der, tbs_kids[idx], 3)?
    idx = idx + 1
    let issuer_t = tbs_kids[idx]
    let issuer_der = x509_slice(der, issuer_t.start, issuer_t.end)?
    let issuer = parse_x509_name(der, issuer_t, 3)?
    idx = idx + 1
    let validity_t = tbs_kids[idx]
    der_require(validity_t, 0, true, 16, "Validity SEQUENCE")?
    let validity_kids = der_children(der, validity_t, 3)?
    if len(validity_kids) != 2 {
        return Result::Err("x509: malformed Validity SEQUENCE")
    }
    let nb = parse_x509_time(der, validity_kids[0], 4)?
    let na = parse_x509_time(der, validity_kids[1], 4)?
    if nb.unix > na.unix {
        return Result::Err("x509: notBefore is after notAfter")
    }
    idx = idx + 1
    let subject_t = tbs_kids[idx]
    let subject_der = x509_slice(der, subject_t.start, subject_t.end)?
    let subject = parse_x509_name(der, subject_t, 3)?
    idx = idx + 1
    let spki_t = tbs_kids[idx]
    let spki_der = x509_slice(der, spki_t.start, spki_t.end)?
    let spki = parse_spki(der, spki_t, 3)?
    idx = idx + 1
    var has_bc = false
    var is_ca = false
    var path_len = -1
    var has_ku = false
    var ku_bits = 0
    var has_eku = false
    var eku_server = false
    var has_san = false
    var dns_names: List<String> = []
    var ip_addresses: List<List<Int>> = []
    var has_ski = false
    var ski: List<Int> = []
    var has_aki = false
    var aki: List<Int> = []
    var saw_extensions = false
    var saw_unique = false
    while idx < len(tbs_kids) {
        let extra = tbs_kids[idx]
        if extra.cls != 2 {
            return Result::Err("x509: unexpected trailing field in TBSCertificate")
        }
        if extra.number == 1 || extra.number == 2 {
            if extra.constructed {
                return Result::Err("x509: malformed unique identifier")
            }
            let unique_id_bits = der_bit_string(der, extra_as_universal(extra), "unique identifier")?
            if version < 2 {
                return Result::Err("x509: unique identifier requires v2 or v3")
            }
            if saw_extensions {
                return Result::Err("x509: unique identifier appears after extensions")
            }
            saw_unique = true
        } else if extra.number == 3 {
            if saw_extensions {
                return Result::Err("x509: duplicate extensions field")
            }
            if version != 3 {
                return Result::Err("x509: extensions require v3")
            }
            if !extra.constructed {
                return Result::Err("x509: malformed extensions wrapper")
            }
            let wrap = der_children(der, extra, 4)?
            if len(wrap) != 1 {
                return Result::Err("x509: malformed extensions wrapper")
            }
            let exts = parse_extensions(der, wrap[0], 4)?
            has_bc = exts.has_basic_constraints
            is_ca = exts.is_ca
            path_len = exts.path_len
            has_ku = exts.has_key_usage
            ku_bits = exts.key_usage_bits
            has_eku = exts.has_ext_key_usage
            eku_server = exts.ext_key_usage_server_auth
            has_san = exts.has_san
            dns_names = exts.dns_names
            ip_addresses = exts.ip_addresses
            has_ski = exts.has_ski
            ski = exts.ski
            has_aki = exts.has_aki
            aki = exts.aki
            saw_extensions = true
        } else {
            return Result::Err("x509: unknown context field in TBSCertificate")
        }
        idx = idx + 1
    }
    return Result::Ok(
        X509Certificate {
            der: der,
            tbs: tbs,
            spki_der: spki_der,
            version: version,
            serial: serial,
            serial_hex: c::hex_encode(serial),
            sig_alg_oid: outer_alg.oid,
            sig_alg_name: outer_alg.name,
            inner_sig_alg_oid: inner_alg.oid,
            inner_sig_alg_name: inner_alg.name,
            issuer_der: issuer_der,
            issuer: issuer,
            subject_der: subject_der,
            subject: subject,
            not_before: nb.unix,
            not_after: na.unix,
            not_before_text: nb.text,
            not_after_text: na.text,
            spki_alg_oid: spki.alg_oid,
            spki_alg_name: spki.alg_name,
            key_kind: spki.key_kind,
            key_bytes: spki.key_bytes,
            rsa_modulus: spki.rsa_modulus,
            rsa_exponent: spki.rsa_exponent,
            is_ca: is_ca,
            has_basic_constraints: has_bc,
            path_len: path_len,
            has_key_usage: has_ku,
            key_usage_bits: ku_bits,
            has_ext_key_usage: has_eku,
            ext_key_usage_server_auth: eku_server,
            has_san: has_san,
            dns_names: dns_names,
            ip_addresses: ip_addresses,
            has_ski: has_ski,
            ski: ski,
            has_aki: has_aki,
            aki: aki,
            signature: signature,
        },
    )
}

fn extra_as_universal(t: DerTlv) -> DerTlv {
    return DerTlv {
        cls: 0,
        constructed: t.constructed,
        number: 3,
        start: t.start,
        value_start: t.value_start,
        end: t.end,
    }
}

fn parse_der_certificate_hex(hex_text: String) -> Result<X509Certificate, String> {
    let der = c::hex_decode(hex_text)?
    return parse_der_certificate(der)
}

// ---- Signature verification ----
fn verify_x509_sig(
    key_kind: String,
    key_bytes: List<Int>,
    rsa_modulus: List<Int>,
    rsa_exponent: List<Int>,
    alg_oid: String,
    message: List<Int>,
    signature: List<Int>,
) -> Result<Bool, String> {
    if alg_oid == "1.2.840.113549.1.1.11" || alg_oid == "1.2.840.113549.1.1.12" ||
        alg_oid == "1.2.840.113549.1.1.13" {
        if key_kind != "rsa" {
            return Result::Err("x509: signature algorithm requires an RSA public key")
        }
        if alg_oid == "1.2.840.113549.1.1.11" {
            return sig::rsa_pkcs1_verify_sha256(rsa_modulus, rsa_exponent, message, signature)
        }
        if alg_oid == "1.2.840.113549.1.1.12" {
            return sig::rsa_pkcs1_verify_sha384(rsa_modulus, rsa_exponent, message, signature)
        }
        return sig::rsa_pkcs1_verify_sha512(rsa_modulus, rsa_exponent, message, signature)
    }
    if alg_oid == "1.2.840.10045.4.3.2" {
        if key_kind != "p256" {
            return Result::Err("x509: signature algorithm requires a P-256 public key")
        }
        return sig::ecdsa_p256_verify_sha256(key_bytes, message, signature)
    }
    if alg_oid == "1.2.840.10045.4.3.3" {
        if key_kind == "p256" {
            return sig::ecdsa_p256_verify_digest(
                key_bytes,
                slice(c::sha384(message), 0, 32),
                signature,
            )
        }
        if key_kind == "p384" {
            return sig::ecdsa_p384_verify_digest(key_bytes, c::sha384(message), signature)
        }
        return Result::Err("x509: signature algorithm requires a P-256 or P-384 public key")
    }
    if alg_oid == "1.2.840.10045.4.3.4" {
        if key_kind == "p256" {
            return sig::ecdsa_p256_verify_digest(
                key_bytes,
                slice(c::sha512(message), 0, 32),
                signature,
            )
        }
        if key_kind == "p384" {
            return sig::ecdsa_p384_verify_digest(
                key_bytes,
                slice(c::sha512(message), 0, 48),
                signature,
            )
        }
        return Result::Err("x509: signature algorithm requires a P-256 or P-384 public key")
    }
    if alg_oid == "1.3.101.112" {
        if key_kind != "ed25519" {
            return Result::Err("x509: signature algorithm requires an Ed25519 public key")
        }
        return sig::ed25519_verify(key_bytes, message, signature)
    }
    return Result::Err("x509: unsupported signature algorithm " + alg_oid)
}

fn certificate_has_matching_algorithms(cert: X509Certificate) -> Result<Bool, String> {
    if cert.sig_alg_oid != cert.inner_sig_alg_oid {
        return Result::Err("x509: outer and TBS signature algorithms differ")
    }
    return Result::Ok(true)
}

/// Verify a self-signed certificate's signature with its own public key.
fn certificate_verify_signature(cert: X509Certificate) -> Result<Bool, String> {
    certificate_has_matching_algorithms(cert)?
    return verify_x509_sig(
        cert.key_kind,
        cert.key_bytes,
        cert.rsa_modulus,
        cert.rsa_exponent,
        cert.sig_alg_oid,
        cert.tbs,
        cert.signature,
    )
}

/// Verify that \`cert\` was signed by \`issuer\` using the signature algorithm in
/// the certificate, with the outer and inner algorithm identifiers matching.
fn certificate_verify_signature_by(
    issuer: X509Certificate,
    cert: X509Certificate,
) -> Result<Bool, String> {
    certificate_has_matching_algorithms(cert)?
    return verify_x509_sig(
        issuer.key_kind,
        issuer.key_bytes,
        issuer.rsa_modulus,
        issuer.rsa_exponent,
        cert.sig_alg_oid,
        cert.tbs,
        cert.signature,
    )
}

// ---- Validity ----
/// Check a certificate's validity window at caller-supplied Unix time with an
/// explicit clock-skew allowance in seconds. Returns Err for not-yet-valid or
/// expired certificates, and for negative skew.
fn certificate_valid_at(
    cert: X509Certificate,
    unix_time: Int,
    skew_seconds: Int,
) -> Result<Bool, String> {
    if skew_seconds < 0 {
        return Result::Err("x509: clock skew must not be negative")
    }
    if unix_time < cert.not_before - skew_seconds {
        return Result::Err("x509: certificate not yet valid")
    }
    if unix_time > cert.not_after + skew_seconds {
        return Result::Err("x509: certificate expired")
    }
    return Result::Ok(true)
}

// ---- Hostname and IP matching ----
fn ascii_lower(text: String) -> String {
    var out = ""
    var i = 0
    while i < len(text) {
        let b = byte_at(text, i)
        if b >= 65 && b <= 90 {
            out = out + from_codepoint(b + 32)
        } else {
            out = out + from_codepoint(b)
        }
        i = i + 1
    }
    return out
}

fn validate_ascii_host(text: String) -> Result<Bool, String> {
    if len(text) == 0 {
        return Result::Err("x509: hostname is empty")
    }
    var i = 0
    while i < len(text) {
        let b = byte_at(text, i)
        if b < 33 || b > 126 {
            return Result::Err("x509: hostname must be ASCII without spaces or controls")
        }
        if b == 42 {
            return Result::Err("x509: hostname must not contain a wildcard")
        }
        i = i + 1
    }
    return Result::Ok(true)
}

fn label_count(text: String) -> Int {
    var count = 1
    var i = 0
    while i < len(text) {
        if byte_at(text, i) == 46 {
            count = count + 1
        }
        i = i + 1
    }
    return count
}

fn valid_labels(text: String) -> Bool {
    if len(text) == 0 {
        return false
    }
    if byte_at(text, 0) == 46 || byte_at(text, len(text) - 1) == 46 {
        return false
    }
    var prev_dot = false
    var i = 0
    while i < len(text) {
        let is_dot = byte_at(text, i) == 46
        if is_dot && prev_dot {
            return false
        }
        prev_dot = is_dot
        i = i + 1
    }
    return true
}

fn hostname_pattern_valid(pattern: String) -> Bool {
    if len(pattern) == 0 || !valid_labels(pattern) {
        return false
    }
    var i = 0
    while i < len(pattern) {
        let b = byte_at(pattern, i)
        if b < 33 || b > 126 {
            return false
        }
        if b == 42 {
            // A wildcard is only allowed as the whole left-most label and the
            // suffix must have at least two labels (so "*.com" is refused).
            if i != 0 || len(pattern) < 3 || byte_at(pattern, 1) != 46 {
                return false
            }
            var j = 2
            while j < len(pattern) {
                if byte_at(pattern, j) == 42 {
                    return false
                }
                j = j + 1
            }
            let suffix = slice(pattern, 2, len(pattern))
            if label_count(suffix) < 2 {
                return false
            }
            return true
        }
        i = i + 1
    }
    return true
}

fn wildcard_match(pattern: String, host: String) -> Bool {
    if len(pattern) < 3 || byte_at(pattern, 0) != 42 || byte_at(pattern, 1) != 46 {
        return false
    }
    if label_count(pattern) != label_count(host) {
        return false
    }
    let suffix = slice(pattern, 2, len(pattern))
    let host_dot = index_of(host, ".")
    if host_dot < 0 {
        return false
    }
    let host_suffix = slice(host, host_dot + 1, len(host))
    if len(host_suffix) == 0 {
        return false
    }
    return ascii_lower(host_suffix) == ascii_lower(suffix)
}

/// RFC 6125-style DNS matching against the certificate's subjectAltName
/// dNSName entries. Policy: ASCII only (IDNA non-ASCII names are rejected;
/// A-labels such as xn--... are matched as raw ASCII), case-insensitive ASCII,
/// exact match or a single left-most whole-label wildcard, no partial-label,
/// multi-label or "*.*" wildcards, and no CN fallback at all: a certificate
/// without a dNSName SAN never matches.
fn match_hostname(cert: X509Certificate, hostname: String) -> Result<Bool, String> {
    validate_ascii_host(hostname)?
    if !valid_labels(hostname) {
        return Result::Err("x509: hostname has an empty label")
    }
    let host = ascii_lower(hostname)
    var i = 0
    while i < len(cert.dns_names) {
        let pattern = cert.dns_names[i]
        let lower_pattern = ascii_lower(pattern)
        if index_of(lower_pattern, "*") < 0 {
            if hostname_pattern_valid(lower_pattern) && lower_pattern == host {
                return Result::Ok(true)
            }
        } else {
            if hostname_pattern_valid(lower_pattern) && wildcard_match(lower_pattern, host) {
                return Result::Ok(true)
            }
        }
        i = i + 1
    }
    return Result::Ok(false)
}

fn parse_ipv4(text: String) -> Result<List<Int>, String> {
    let parts = split(text, ".")
    if len(parts) != 4 {
        return Result::Err("x509: IPv4 address must have four octets")
    }
    var out: List<Int> = []
    var i = 0
    while i < 4 {
        let part = parts[i]
        if len(part) == 0 || len(part) > 3 {
            return Result::Err("x509: invalid IPv4 octet")
        }
        if len(part) > 1 && byte_at(part, 0) == 48 {
            return Result::Err("x509: IPv4 octet has a leading zero")
        }
        var v = 0
        var j = 0
        while j < len(part) {
            let b = byte_at(part, j)
            if b < 48 || b > 57 {
                return Result::Err("x509: invalid IPv4 octet")
            }
            v = v * 10 + (b - 48)
            j = j + 1
        }
        if v > 255 {
            return Result::Err("x509: IPv4 octet out of range")
        }
        push(out, v)
        i = i + 1
    }
    return Result::Ok(out)
}

/// Match an IP address (4 bytes for IPv4 or 16 bytes for IPv6) against the
/// certificate's iPAddress subjectAltName entries.
fn match_ip_address(cert: X509Certificate, ip: List<Int>) -> Result<Bool, String> {
    if len(ip) != 4 && len(ip) != 16 {
        return Result::Err("x509: IP address must be 4 or 16 bytes")
    }
    var i = 0
    while i < len(cert.ip_addresses) {
        if x509_bytes_eq(cert.ip_addresses[i], ip) {
            return Result::Ok(true)
        }
        i = i + 1
    }
    return Result::Ok(false)
}

// ---- Trust store ----
struct X509TrustStore {
    certs: List<X509Certificate>,
}

fn split_pem_blocks(pem_text: String) -> Result<List<List<Int>>, String> {
    let normalized = replace(pem_text, "\\r\\n", "\\n")
    let lines = split(normalized, "\\n")
    var blocks: List<List<Int>> = []
    var in_block = false
    var body = ""
    var i = 0
    while i < len(lines) {
        let line = trim(lines[i])
        if line == "-----BEGIN CERTIFICATE-----" {
            if in_block {
                return Result::Err("x509: nested PEM CERTIFICATE block")
            }
            in_block = true
            body = ""
        } else if line == "-----END CERTIFICATE-----" {
            if !in_block {
                return Result::Err("x509: unmatched PEM END CERTIFICATE")
            }
            let der = c::base64_decode(body)?
            push(blocks, der)
            in_block = false
            body = ""
        } else if in_block {
            body = body + line
        } else {
            if contains(line, "-----BEGIN ") || contains(line, "-----END ") {
                return Result::Err("x509: unsupported or unmatched PEM block")
            }
        }
        i = i + 1
    }
    if in_block {
        return Result::Err("x509: unterminated PEM CERTIFICATE block")
    }
    if len(blocks) == 0 {
        return Result::Err("x509: no PEM CERTIFICATE blocks found")
    }
    return Result::Ok(blocks)
}

/// Load a PEM trust store bundle (one or more CERTIFICATE blocks). There are no
/// hardcoded roots: the caller supplies every trust anchor here.
fn load_trust_store_pem(pem_text: String) -> Result<X509TrustStore, String> {
    let blocks = split_pem_blocks(pem_text)?
    var certs: List<X509Certificate> = []
    var i = 0
    while i < len(blocks) {
        let parsed = parse_der_certificate(blocks[i])
        if parsed.is_ok() {
            let cert = match parsed {
                Result::Ok(value) => value,
                Result::Err(message) => Result::Err(message)?,
            }
            push(certs, cert)
        }
        i = i + 1
    }
    if len(certs) == 0 {
        return Result::Err("x509: no supported certificates in PEM trust store")
    }
    return Result::Ok(X509TrustStore { certs: certs })
}

/// Load a DER trust store: one DER certificate, or several concatenated DER
/// certificates. Rejects trailing garbage and accepts only complete certs.
fn load_trust_store_der(der_bytes: List<Int>) -> Result<X509TrustStore, String> {
    if len(der_bytes) == 0 {
        return Result::Err("x509: empty DER trust store")
    }
    var certs: List<X509Certificate> = []
    var offset = 0
    while offset < len(der_bytes) {
        let t = der_read_tlv(der_bytes, offset, 0)?
        der_require(t, 0, true, 16, "trust store certificate SEQUENCE")?
        let slice_bytes = x509_slice(der_bytes, offset, t.end)?
        let cert = parse_der_certificate(slice_bytes)?
        push(certs, cert)
        offset = t.end
    }
    if len(certs) == 0 {
        return Result::Err("x509: no certificates in DER trust store")
    }
    return Result::Ok(X509TrustStore { certs: certs })
}

// ---- Chain verification ----
fn store_contains_cert(store: X509TrustStore, cert: X509Certificate) -> Bool {
    var i = 0
    while i < len(store.certs) {
        if x509_bytes_eq(store.certs[i].der, cert.der) {
            return true
        }
        i = i + 1
    }
    return false
}

fn chain_contains_cert(chain: List<X509Certificate>, cert: X509Certificate) -> Bool {
    var i = 0
    while i < len(chain) {
        if x509_bytes_eq(chain[i].der, cert.der) {
            return true
        }
        i = i + 1
    }
    return false
}

fn issuer_already_used(chain: List<X509Certificate>, cert: X509Certificate) -> Bool {
    return chain_contains_cert(chain, cert)
}

fn aki_ski_matches(cert: X509Certificate, candidate: X509Certificate) -> Int {
    // 0 = both present and match; 1 = no AKI/SKI comparison possible;
    // -1 = both present and mismatch.
    if cert.has_aki && candidate.has_ski {
        if x509_bytes_eq(cert.aki, candidate.ski) {
            return 0
        }
        return -1
    }
    return 1
}

fn find_and_append_issuer(
    chain_in: List<X509Certificate>,
    store: X509TrustStore,
) -> Result<List<X509Certificate>, String> {
    var chain: List<X509Certificate> = []
    var ci = 0
    while ci < len(chain_in) {
        push(chain, chain_in[ci])
        ci = ci + 1
    }
    if len(chain) == 0 {
        return Result::Err("x509: empty certificate chain")
    }
    if len(chain) > 8 {
        return Result::Err("x509: certificate chain exceeds maximum depth of 8")
    }
    var guard = 0
    while guard < 8 + 1 {
        let last = chain[len(chain) - 1]
        if store_contains_cert(store, last) {
            return Result::Ok(chain)
        }
        if len(chain) >= 8 {
            return Result::Err("x509: certificate chain exceeds maximum depth of 8")
        }
        var saw_subject = false
        var saw_ca = false
        var chosen_index = -1
        var chosen_cert = last
        var candidates: List<X509Certificate> = []
        var i = 0
        while i < len(store.certs) {
            let candidate = store.certs[i]
            if x509_bytes_eq(candidate.subject_der, last.issuer_der) {
                saw_subject = true
                if candidate.is_ca {
                    saw_ca = true
                    if !issuer_already_used(chain, candidate) {
                        push(candidates, candidate)
                    }
                }
            }
            i = i + 1
        }
        if !saw_subject {
            return Result::Err("x509: no issuer certificate found in trust store")
        }
        if !saw_ca {
            return Result::Err("x509: issuer certificate is not a CA")
        }
        // Pass 1: prefer candidates whose SKI matches the certificate AKI.
        var pass = 0
        while pass < 2 && chosen_index < 0 {
            var j = 0
            while j < len(candidates) && chosen_index < 0 {
                let candidate = candidates[j]
                let relation = aki_ski_matches(last, candidate)
                var try_it = false
                if pass == 0 {
                    try_it = relation == 0
                } else {
                    try_it = relation == -1 || relation == 1
                }
                if try_it {
                    let verified = certificate_verify_signature_by(candidate, last)
                    let ok = match verified {
                        Result::Ok(v) => v,
                        Result::Err(reason) => false,
                    }
                    if ok {
                        chosen_cert = candidate
                        chosen_index = j
                    }
                }
                j = j + 1
            }
            pass = pass + 1
        }
        if chosen_index < 0 {
            return Result::Err("x509: no issuer certificate signature matched in trust store")
        }
        if chain_contains_cert(chain, chosen_cert) {
            return Result::Err("x509: certificate chain loop detected")
        }
        push(chain, chosen_cert)
        guard = guard + 1
    }
    return Result::Err("x509: certificate chain construction did not terminate")
}

fn validate_chain_links(
    chain: List<X509Certificate>,
    unix_time: Int,
    skew_seconds: Int,
) -> Result<Bool, String> {
    if len(chain) == 0 {
        return Result::Err("x509: empty certificate chain")
    }
    if len(chain) > 8 {
        return Result::Err("x509: certificate chain exceeds maximum depth of 8")
    }
    if chain[0].is_ca {
        return Result::Err("x509: leaf certificate must not be a CA")
    }
    var i = 0
    while i < len(chain) {
        certificate_valid_at(chain[i], unix_time, skew_seconds)?
        i = i + 1
    }
    var k = 1
    while k < len(chain) {
        let issuer = chain[k]
        let subject = chain[k - 1]
        if !issuer.is_ca {
            return Result::Err("x509: issuer certificate is not a CA")
        }
        if !x509_bytes_eq(subject.issuer_der, issuer.subject_der) {
            return Result::Err("x509: issuer/subject DER mismatch in chain")
        }
        let ok = certificate_verify_signature_by(issuer, subject)?
        if !ok {
            return Result::Err("x509: certificate signature verification failed")
        }
        if issuer.path_len >= 0 {
            let ca_below = k - 1
            if ca_below > issuer.path_len {
                return Result::Err("x509: pathLenConstraint exceeded")
            }
        }
        k = k + 1
    }
    // Check a self-issued trust anchor's own signature too.
    let root = chain[len(chain) - 1]
    if x509_bytes_eq(root.issuer_der, root.subject_der) {
        let self_ok = certificate_verify_signature(root)?
        if !self_ok {
            return Result::Err("x509: trusted root self-signature verification failed")
        }
    }
    return Result::Ok(true)
}

/// Build a path from the supplied chain (leaf first, then intermediates in
/// order) to a certificate in the caller's trust store, then validate every
/// link, CA flag, pathLenConstraint and validity window. The trust store is the
/// only source of trust. Returns the verified path from leaf to trusted anchor.
fn verify_certificate_chain(
    chain: List<X509Certificate>,
    trust_store: X509TrustStore,
    unix_time: Int,
    skew_seconds: Int,
) -> Result<List<X509Certificate>, String> {
    if len(chain) == 0 {
        return Result::Err("x509: empty certificate chain")
    }
    if len(chain) > 8 {
        return Result::Err("x509: certificate chain exceeds maximum depth of 8")
    }
    if len(trust_store.certs) == 0 {
        return Result::Err("x509: trust store is empty")
    }
    if chain[0].is_ca {
        return Result::Err("x509: leaf certificate must not be a CA")
    }
    var seen_der: List<X509Certificate> = []
    var i = 0
    while i < len(chain) {
        if chain_contains_cert(seen_der, chain[i]) {
            return Result::Err("x509: certificate chain loop detected")
        }
        push(seen_der, chain[i])
        i = i + 1
    }
    let full_res = find_and_append_issuer(chain, trust_store)
    if full_res.is_err() {
        let original = match full_res {
            Result::Ok(_) => "",
            Result::Err(message) => message,
        }
        // Servers often send an extra cross-signed root after the issuer that
        // is already in the trust store. Retry with trailing supplied certs
        // removed; every candidate path still goes through full trust and
        // signature validation.
        var trimmed = len(chain)
        while trimmed > 1 {
            trimmed = trimmed - 1
            var prefix: List<X509Certificate> = []
            var j = 0
            while j < trimmed {
                push(prefix, chain[j])
                j = j + 1
            }
            let attempt = find_and_append_issuer(prefix, trust_store)
            if attempt.is_ok() {
                let candidate = match attempt {
                    Result::Ok(value) => value,
                    Result::Err(_) => [],
                }
                let checked = validate_chain_links(candidate, unix_time, skew_seconds)
                if checked.is_ok() {
                    return Result::Ok(candidate)
                }
            }
        }
        return Result::Err(original)
    }
    let full = match full_res {
        Result::Ok(value) => value,
        Result::Err(message) => Result::Err(message)?,
    }
    validate_chain_links(full, unix_time, skew_seconds)?
    return Result::Ok(full)
}

/// Full server-certificate check: chain validation plus leaf keyUsage
/// digitalSignature, extendedKeyUsage serverAuth (when the extension is
/// present) and DNS hostname matching. Does not check revocation.
fn verify_server_certificate(
    chain: List<X509Certificate>,
    trust_store: X509TrustStore,
    hostname: String,
    unix_time: Int,
    skew_seconds: Int,
) -> Result<List<X509Certificate>, String> {
    let full = verify_certificate_chain(chain, trust_store, unix_time, skew_seconds)?
    let leaf = full[0]
    if leaf.has_key_usage {
        if x509_bit_from_mask(leaf.key_usage_bits, 0) != 1 {
            return Result::Err("x509: leaf keyUsage does not allow digitalSignature")
        }
    }
    if leaf.has_ext_key_usage && !leaf.ext_key_usage_server_auth {
        return Result::Err("x509: leaf extendedKeyUsage does not allow serverAuth")
    }
    let matched = match_hostname(leaf, hostname)?
    if !matched {
        return Result::Err("x509: hostname does not match certificate subjectAltName")
    }
    return Result::Ok(full)
}

fn x509_bit_from_mask(mask: Int, bit: Int) -> Int {
    return mask / x509_pow2(bit) % 2
}

fn key_usage_has(bits: Int, bit: Int) -> Bool {
    return x509_bit_from_mask(bits, bit) == 1
}
`};var nr=ys,tr=new Map(Object.entries(ut));function sr(u,e){return u.startsWith("stdlib/")&&u.endsWith(".vel")?ut[u.slice(7,-4)]??"":e.get(u)??""}function rr(u,e,t){if(u instanceof nn){let i=u.diag,a=Nt(i,sr(i.pos.file,t));return{ok:!1,diagnostics:[{code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,text:a}],code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,error:a}}let s=u instanceof Error?u.message:String(u),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:r}],code:"E0400",file:e,line:1,col:1,message:s,error:r}}function bs(u,e){let t=new Map;for(let r of u)t.set(r.name,r.source);let s=t.get(e);if(s===void 0){let r=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:e,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=gs(e,s,{files:t,stdlib:tr}),i=Yt(r),a=ps(i);return{ok:!0,wasm:is(a)}}catch(r){return rr(r,e,t)}}function ir(u){return bs([{name:"playground.vel",source:u}],"playground.vel")}return Fs(ar);})();
