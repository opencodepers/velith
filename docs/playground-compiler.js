"use strict";var VelithPlayground=(()=>{var Tt=Object.defineProperty;var ys=Object.getOwnPropertyDescriptor;var bs=Object.getOwnPropertyNames;var ks=Object.prototype.hasOwnProperty;var _s=(c,e,n)=>e in c?Tt(c,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):c[e]=n;var ws=(c,e)=>{for(var n in e)Tt(c,n,{get:e[n],enumerable:!0})},vs=(c,e,n,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of bs(e))!ks.call(c,r)&&r!==n&&Tt(c,r,{get:()=>e[r],enumerable:!(s=ys(e,r))||s.enumerable});return c};var Ts=c=>vs(Tt({},"__esModule",{value:!0}),c);var N=(c,e,n)=>_s(c,typeof e!="symbol"?e+"":e,n);var Gs={};ws(Gs,{PRESETS:()=>Ws,compile:()=>zs,compileProject:()=>ls});var Qe=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);N(this,"diag");this.name="CompileError",this.diag=n}};function f(c,e,n,s,r){return new Qe({code:c,message:e,pos:n,length:s,help:r})}function Sn(c,e){let s=e.split(`
`)[c.pos.line-1]??"",r=String(c.pos.line),i=" ".repeat(r.length),a=s.replace(/\t/g," "),p=Math.max(1,c.pos.col),t=Math.max(1,c.length??1),u="^".repeat(Math.max(1,Math.min(t,a.length-p+1||t))),h=[];return h.push(`error[${c.code}]: ${c.message}`),h.push(`${i}--> ${c.pos.file}:${c.pos.line}:${p}`),h.push(`${i} |`),h.push(`${r} | ${a}`),h.push(`${i} | ${" ".repeat(p-1)}${u}`),c.help&&h.push(`${i} = help: ${c.help}`),h.join(`
`)}var Ye="__std_tensor__";var Es=`${Ye}Tensor`;function Ln(c){return c===Es}var O={kind:"Int"},Y={kind:"Float"},q={kind:"Bool"},j={kind:"String"},ee={kind:"Unit"},Je={kind:"Node"},Et={kind:"Error"},$n=1;function D(){return{kind:"Var",id:$n++,instance:null}}function Vn(){$n=1}function Wt(c){return{kind:"Struct",name:c}}function oe(c,e=[]){return{kind:"Enum",name:c,args:e}}function le(c){return{kind:"List",elem:c}}function et(c,e){return{kind:"Map",key:c,value:e}}function tt(c){return{kind:"Set",elem:c}}function nt(c){return{kind:"Tuple",elems:c}}function dt(c,e){return{kind:"Param",name:c,index:e}}function S(c){if(c.kind==="Var"&&c.instance){let e=S(c.instance);return c.instance=e,e}return c}function ne(c){let e=S(c);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return e;case"Enum":return oe(e.name,e.args.map(ne));case"List":return le(ne(e.elem));case"Map":return et(ne(e.key),ne(e.value));case"Set":return tt(ne(e.elem));case"Tuple":return nt(e.elems.map(ne));case"Fn":return{kind:"Fn",params:e.params.map(ne),ret:ne(e.ret)}}}function Fn(c){switch(c){case"Int":return O;case"Float":return Y;case"Bool":return q;case"String":return j;case"Unit":return ee;case"Node":return Je}}function k(c){switch(c.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return c.name;case"Enum":return c.args.length===0?c.name:`${c.name}<${c.args.map(k).join(", ")}>`;case"Param":return c.name;case"List":return`List<${k(c.elem)}>`;case"Map":return`Map<${k(c.key)}, ${k(c.value)}>`;case"Set":return`Set<${k(c.elem)}>`;case"Tuple":return`(${c.elems.map(k).join(", ")})`;case"Fn":return`fn(${c.params.map(k).join(", ")}) -> ${k(c.ret)}`}}function Z(c,e){let n=S(c);switch(n.kind){case"Param":{let s=e.get(n.name);return s?ne(s):n}case"List":return le(Z(n.elem,e));case"Map":return et(Z(n.key,e),Z(n.value,e));case"Set":return tt(Z(n.elem,e));case"Tuple":return nt(n.elems.map(s=>Z(s,e)));case"Enum":return oe(n.name,n.args.map(s=>Z(s,e)));case"Fn":return{kind:"Fn",params:n.params.map(s=>Z(s,e)),ret:Z(n.ret,e)};default:return n}}var st={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},tr=Object.keys(st);function Nn(c){return`__io__${c}`}function Bn(c){if(!c.startsWith("__io__"))return null;let e=c.slice(6);return Object.prototype.hasOwnProperty.call(st,e)?e:null}function Pn(c){return c==="io"||c==="std::io"||c==="std/io"?"io":null}var Be={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"},event_key:{params:[],ret:"String"},event_shift:{params:[],ret:"Bool"},event_ctrl:{params:[],ret:"Bool"},event_alt:{params:[],ret:"Bool"},prevent_default:{params:[],ret:"Unit"},focus:{params:["Node"],ret:"Unit"},select:{params:["Node"],ret:"Unit"},copy_text:{params:["String"],ret:"Bool"},download:{params:["String","String"],ret:"Bool"},paste_text:{params:["String"],ret:"Unit"},event_x:{params:[],ret:"Int"},event_y:{params:[],ret:"Int"},capture:{params:["Node"],ret:"Unit"},element_at:{params:["Int","Int"],ret:"Node"}},Kt=["fetch","set_timeout","set_interval","clear_timeout","clear_interval","paste_text"],Rn=Object.keys(Be);function Cn(c){return`__web__${c}`}function rt(c){return`web_${c}`}function Mn(c){if(!c.startsWith("__web__"))return null;let e=c.slice(7);return Object.prototype.hasOwnProperty.call(Be,e)?e:null}var It={file:"<builtin>",line:0,col:0,offset:0},ft=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),On=new Set(["Int","Float","Bool","String"]),qt=new Set(["Int","Float","Bool","String","Unit"]);function jn(c,e={}){return new zt(c,e).run()}var zt=class{constructor(e,n={}){N(this,"program");N(this,"signatures",new Map);N(this,"structs",new Map);N(this,"enums",new Map);N(this,"typeNames",new Map);N(this,"exprTypes",new Map);N(this,"floatLits",new Set);N(this,"constraints",[]);N(this,"scopes",[]);N(this,"captureScopes",null);N(this,"fnScopes",[]);N(this,"blockFns",new WeakMap);N(this,"methods",new Map);N(this,"callTargets",new Map);N(this,"methodCalls",new Map);N(this,"fnRefs",new Map);N(this,"valueCalls",new Map);N(this,"exprOwners",new Map);N(this,"webCalls",new Map);N(this,"ioCalls",new Map);N(this,"tensorShapes",new Map);N(this,"tensorBinary",new Map);N(this,"lambdaSigs",new Map);N(this,"methodRefs",new Map);N(this,"genericRefs",new Map);N(this,"callTypeArgs",new Map);N(this,"boxedLocals",new Map);N(this,"builtinValues",new Map);N(this,"fieldCalls",new Map);N(this,"collectingSignatures",!0);N(this,"pendingKeyChecks",[]);N(this,"lambdaCount",0);N(this,"ctx",null);N(this,"allowNoMain");this.program=e,this.allowNoMain=n.allowNoMain===!0}run(){Vn(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[dt("T",0)],pos:It},{name:"Err",fields:[dt("E",1)],pos:It}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[dt("T",0)],pos:It},{name:"None",fields:[],pos:It}]});for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let n=e.name.name,s=e.kind;if(qt.has(n)||n==="List"||n==="Result"||n==="Option"||n==="Map"||n==="Set")throw f(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,e.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw f(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,e.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw f("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let n={name:e.name.name,fields:[]};for(let s of e.fields){if(n.fields.some(r=>r.name===s.name.name))throw f("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(e.kind==="enum"){if(e.variants.length===0)throw f("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let n={name:e.name.name,variants:[]};for(let s of e.variants){if(n.variants.some(r=>r.name===s.name.name))throw f("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e;if(n.receiver){let r=n.name.name,i=S(this.resolveTypeExpr(n.receiver.type,[]));if(i.kind!=="Struct")throw f("E0320",`method receiver must be a struct, found \`${k(i)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw f("E0323",`method \`${i.name}.${r}\` cannot declare type parameters`,n.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let a=`${i.name}$${r}`;if(this.signatures.has(a)||this.methods.get(i.name)?.has(r))throw f("E0311",`method \`${r}\` is declared more than once on struct \`${i.name}\``,n.name.pos,r.length,"method names must be unique on a struct");n.name.name=a;let p=this.registerSignature(n,a,n.receiver),t=this.methods.get(i.name);t||(t=new Map,this.methods.set(i.name,t)),t.set(r,p);continue}let s=n.name.name;if(this.signatures.has(s))throw f("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(ft.has(s))throw f("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);this.collectingSignatures=!1,this.checkPendingKeyTypes();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let n=S(e.returnType);n.kind==="Var"&&(n.instance=ee)}for(let e of this.constraints)this.checkConstraint(e);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary,lambdaSigs:this.lambdaSigs,methodRefs:this.methodRefs,genericRefs:this.genericRefs,callTypeArgs:this.callTypeArgs,boxedLocals:this.boxedLocals,builtinValues:this.builtinValues,fieldCalls:this.fieldCalls}}registerSignature(e,n,s){let r=[];for(let h of e.typeParams){if(r.includes(h.name))throw f("E0323",`type parameter \`${h.name}\` is declared more than once`,h.pos,h.name.length);if(qt.has(h.name)||h.name==="List"||h.name==="Map"||h.name==="Set"||this.typeNames.has(h.name))throw f("E0323",`type parameter \`${h.name}\` has the same name as a type`,h.pos,h.name.length,"use a name like `T`");r.push(h.name)}let i=[],a=[];if(s){let h=this.resolveTypeExpr(s.type,r);i.push(h),a.push(s.name.name)}for(let h of e.params){if(a.includes(h.name.name))throw f("E0315",`parameter \`${h.name.name}\` is declared more than once`,h.name.pos,h.name.name.length,"give each parameter a different name");let d=this.resolveTypeExpr(h.type,r);if(d.kind==="Unit")throw f("E0301",`parameter \`${h.name.name}\` cannot have type \`Unit\``,h.type.pos,4,'Unit means "no value"; remove the parameter');i.push(d),a.push(h.name.name)}let p=e.returnType!==null,t=e.returnType?this.resolveTypeExpr(e.returnType,r):D(),u={name:n,typeParams:r,params:i,paramNames:a,returnType:t,declaredReturn:p,decl:e,nested:!1,captures:[],localNames:new Set(a)};return this.signatures.set(n,u),u}collectNested(e,n){let s=new Map;for(let r of e.stmts){if(r.kind!=="nested_fn")continue;let i=r.decl;if(i.receiver)throw f("E0320","a method must be declared at the top level",i.receiver.pos,i.receiver.name.name.length,"move the method out of the block, next to the struct");let a=i.name.name;if(s.has(a))throw f("E0311",`function \`${a}\` is declared more than once in this block`,i.name.pos,a.length,"nested function names must be unique in a block");let p=`${n}$${a}`,t=2;for(;this.signatures.has(p);)p=`${n}$${a}$${t}`,t+=1;if(ft.has(a))throw f("E0316",`\`${a}\` is a built-in function and cannot be redefined`,i.name.pos,a.length,"choose another function name");i.name.name=p;let u=this.registerSignature(i,p,null);u.nested=!0,s.set(a,u)}this.blockFns.set(e,s);for(let r of e.stmts)this.collectNestedInStmt(r,n)}collectNestedInStmt(e,n){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,n),e.else&&("stmts"in e.else?this.collectNested(e.else,n):this.collectNestedInStmt(e.else,n))):e.kind==="while"?this.collectNested(e.body,n):e.kind==="for"&&this.collectNested(e.body,n)}resolveTypeExpr(e,n){let s=e.name;if(s==="fn"){if(!e.fnReturn)throw f("E0323","function type needs a return type",e.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:e.args.map(a=>this.resolveTypeExpr(a,n)),ret:this.resolveTypeExpr(e.fnReturn,n)}}if(s==="tuple"){if(e.args.length<2)throw f("E0329","a tuple type needs at least two element types",e.pos,1,"write `(Int, String)`");let a=e.args.map(p=>this.resolveTypeExpr(p,n));for(let p=0;p<a.length;p++)if(S(a[p]).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",e.args[p].pos,4,'Unit means "no value"; remove the element');return nt(a)}if(s==="__web__Node"){if(e.args.length>0)throw f("E0323","type `Node` does not take type arguments",e.pos,4);return Je}let r=n.indexOf(s);if(r>=0){if(e.args.length>0)throw f("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return dt(s,r)}if(qt.has(s)){if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return Fn(s)}if(s==="List"){if(e.args.length!==1)throw f("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return le(this.resolveTypeExpr(e.args[0],n))}if(s==="Result"||s==="Option"){let a=s==="Result"?2:1;if(e.args.length!==a)throw f("E0323",`\`${s}\` needs ${a} type argument${a===1?"":"s"}`,e.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return oe(s,e.args.map(p=>this.resolveTypeExpr(p,n)))}if(s==="Map"){if(e.args.length!==2)throw f("E0323","`Map` needs two type arguments",e.pos,3,"write `Map<String, Int>`");let a=this.resolveTypeExpr(e.args[0],n),p=this.resolveTypeExpr(e.args[1],n);return this.validateKeyType(a,e.args[0].pos,"Map"),et(a,p)}if(s==="Set"){if(e.args.length!==1)throw f("E0323","`Set` needs one type argument",e.pos,3,"write `Set<String>`");let a=this.resolveTypeExpr(e.args[0],n);return this.validateKeyType(a,e.args[0].pos,"Set"),tt(a)}if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let i=this.typeNames.get(s);if(i==="struct")return Wt(s);if(i==="enum")return oe(s);throw f("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(e,n,s){let r=S(e);if(!(r.kind==="Error"||r.kind==="Var"||r.kind==="IntLit"||r.kind==="Param")&&!(r.kind==="Int"||r.kind==="Float"||r.kind==="String")){if(r.kind==="Struct"){if(this.collectingSignatures){this.pendingKeyChecks.push({t:e,pos:n,owner:s});return}this.validateStructKey(r.name,n,s);return}throw f("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${k(r)}\``,n,s.length,"use a `String`, `Int` or `Float` key type")}}checkPendingKeyTypes(){let e=this.pendingKeyChecks;this.pendingKeyChecks=[];for(let n of e)this.validateKeyType(n.t,n.pos,n.owner)}validateStructKey(e,n,s){let r=this.methods.get(e),i=s==="Map"?"a Map key":"a Set element",a=`declare \`fn (k: ${e}) hash() -> Int\` and \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,p=`${s} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${e}\` (${i})`,t=r?.get("hash");if(!t)throw f("E0328",`${p}: missing method \`hash\``,n,e.length,a);if(t.params.length!==1||S(t.returnType).kind!=="Int")throw f("E0328",`${p}: method \`hash\` must have signature \`fn (k: ${e}) hash() -> Int\``,n,e.length,a);let u=r?.get("eq");if(!u)throw f("E0328",`${p}: missing method \`eq\``,n,e.length,a);let h=u.params.length===2?S(u.params[1]):null;if(u.params.length!==2||h?.kind!=="Struct"||h.name!==e||S(u.returnType).kind!=="Bool")throw f("E0328",`${p}: method \`eq\` must have signature \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,n,e.length,a)}checkTypeCycles(){let e=new Map,n=r=>{let i=this.structs.get(r);if(i)return i.fields.map(p=>({type:p.type,pos:p.pos}));let a=this.enums.get(r);if(a){let p=[];for(let t of a.variants)for(let u of t.fields)p.push({type:u,pos:t.pos});return p}return[]},s=(r,i)=>{e.set(r,1);for(let a of n(r)){let p=S(a.type);if(p.kind==="Struct"||p.kind==="Enum"){let t=p.name,u=e.get(t);if(u===1)throw f("E0320",`type \`${t}\` contains itself by value`,i??a.pos,t.length,`use \`List<${t}>\` to make a recursive type`);u===void 0&&s(t,i??a.pos)}}e.set(r,2)};for(let r of this.typeNames.keys())e.get(r)===void 0&&s(r)}lookupField(e,n){let s=this.structs.get(e);if(!s)return null;let r=s.fields.find(i=>i.name===n);return r?r.type:null}fieldNames(e){let n=this.structs.get(e);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let n=this.enums.get(e);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s)return s}return null}bind(e,n){this.ctx&&(n.owner=this.ctx.sig),this.scopes[this.scopes.length-1].set(e,n),this.ctx&&this.ctx.sig.localNames.add(e)}lookupCapture(e){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(e);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(i=>i.name===e)&&r.captures.push({name:e,type:s.type,binding:s}),s}}return null}propagateCaptures(){let e=!0;for(;e;){e=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of n){let i=this.exprOwners.get(s);if(!(!i||!i.nested||i===r))for(let a of r.captures){if(i.localNames.has(a.name))continue;let p=i.captures.find(t=>t.name===a.name);if(p){a.mutable&&!p.mutable&&(p.mutable=!0,p.binding=a.binding,e=!0);continue}i.captures.push({...a}),e=!0}}}for(e=!0;e;){e=!1;for(let n of this.signatures.values())for(let s of n.captures)if(s.binding?.boxed&&!s.boxed&&(s.boxed=!0,e=!0),s.binding?.boxed&&s.binding.owner){let r=this.boxedLocals.get(s.binding.owner);r||(r=new Set,this.boxedLocals.set(s.binding.owner,r)),r.has(s.name)||(r.add(s.name),e=!0)}}}unify(e,n,s,r,i){let a=S(e),p=S(n);if(a===p)return a;if(a.kind==="Error"||p.kind==="Error")return Et;if(a.kind==="Var")return a.instance=p,p;if(p.kind==="Var")return p.instance=a,a;if((a.kind==="Int"||a.kind==="IntLit")&&(p.kind==="Int"||p.kind==="IntLit"))return O;if(a.kind==="Float"&&p.kind==="IntLit")return this.floatLits.add(p.expr),Y;if(a.kind==="IntLit"&&p.kind==="Float")return this.floatLits.add(a.expr),Y;if(a.kind==="Struct"&&p.kind==="Struct"&&a.name===p.name)return a;if(a.kind==="Enum"&&p.kind==="Enum"&&a.name===p.name){if(a.args.length===0)return a;if(a.args.length!==p.args.length)throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(p)}\``,s,i,r);let t=a.args.map((u,h)=>this.unify(u,p.args[h],s,r,i));return oe(a.name,t)}if(a.kind==="Param"&&p.kind==="Param"&&a.name===p.name&&a.index===p.index)return a;if(a.kind==="List"&&p.kind==="List"){let t=this.unify(a.elem,p.elem,s,r,i);return le(t)}if(a.kind==="Map"&&p.kind==="Map"){let t=this.unify(a.key,p.key,s,r,i),u=this.unify(a.value,p.value,s,r,i);return et(t,u)}if(a.kind==="Set"&&p.kind==="Set"){let t=this.unify(a.elem,p.elem,s,r,i);return tt(t)}if(a.kind==="Tuple"&&p.kind==="Tuple"){if(a.elems.length!==p.elems.length)throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(p)}\``,s,i,r);let t=a.elems.map((u,h)=>this.unify(u,p.elems[h],s,r,i));return nt(t)}if(a.kind==="Fn"&&p.kind==="Fn"&&a.params.length===p.params.length){for(let t=0;t<a.params.length;t++)this.unify(a.params[t],p.params[t],s,r,i);return this.unify(a.ret,p.ret,s,r,i),a}throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(p)}\``,s,i,r)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let n of e.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(e,n){let s=this.lookupCapture(e);if(!s)return null;if(!s.mutable)throw f("E0318",`captured variable \`${e}\` is read-only inside a nested function`,n,e.length,`declare \`var ${e}\` in the outer function to change it from a closure`);let i=this.ctx.sig.captures.find(a=>a.name===e);if(i&&(i.mutable=!0,i.binding=s),s.boxed||(s.boxed=!0),s.owner){let a=this.boxedLocals.get(s.owner);a||(a=new Set,this.boxedLocals.set(s.owner,a)),a.add(e)}return s}checkNoBuiltinName(e,n,s){if(ft.has(e))throw f("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,n,e.length,"choose another name")}bindPattern(e,n,s,r,i="a variable name"){if(e.kind==="wildcard")return;if(e.kind==="name"){let p=e.name.name;if(this.checkNoBuiltinName(p,e.name.pos,i),r.has(p))throw f("E0315",`binding \`${p}\` is given more than once`,e.name.pos,p.length,"give each tuple slot a different name");r.add(p),this.bind(p,{type:n,mutable:s});return}let a=S(n);if(a.kind==="Error"){for(let p of e.elems)this.bindPattern(p,Et,s,r,i);return}if(a.kind==="Var")throw f("E0329","cannot destructure a value whose type is not known yet",e.pos,1,"add a type annotation, for example `let (a, b): (Int, String) = value`");if(a.kind==="Param")throw f("E0329",`cannot destructure the type parameter \`${a.name}\` with a tuple pattern`,e.pos,1,"a generic function body cannot destructure a type parameter");if(a.kind!=="Tuple")throw f("E0329",`cannot destructure \`${k(a)}\` with a tuple pattern`,e.pos,1,"a tuple pattern needs a tuple value; bind it with a plain name instead");if(a.elems.length!==e.elems.length)throw f("E0329",`tuple pattern has ${e.elems.length} slot${e.elems.length===1?"":"s"}, but \`${k(a)}\` has ${a.elems.length}`,e.pos,1,`write a pattern with ${a.elems.length} slot${a.elems.length===1?"":"s"}, using \`_\` to ignore a slot`);for(let p=0;p<e.elems.length;p++)this.bindPattern(e.elems[p],a.elems[p],s,r,i)}checkStmt(e){switch(e.kind){case"let":case"var":{let n=e.pattern,s=n.kind==="name"?n.name:null;s&&this.checkNoBuiltinName(s.name,s.pos,"a variable name");let r=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(r&&S(r).kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation'):f("E0301","a bound pattern cannot have type `Unit`",e.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(e.init,r??void 0),a;if(r)a=this.unify(r,i,e.init.pos,`the annotation says \`${k(r)}\`, but the value is \`${k(i)}\``);else{a=i;let p=S(a);if(n.kind!=="wildcard"&&p.kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,s.pos,s.name.length,'Unit means "no value"; remove the binding or use the expression directly'):f("E0301","this value cannot be bound: it has type `Unit`",e.init.pos,1,'Unit means "no value"; remove the binding or use the expression directly');p.kind==="IntLit"&&(a=O),s&&S(a).kind==="Var"&&this.constraints.push({kind:"varUnit",name:s.name,type:a,pos:s.pos})}n.kind==="name"?this.bind(n.name.name,{type:a,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)}):n.kind==="tuple"&&this.bindPattern(n,a,e.kind==="var",new Set);return}case"assign":{let n=e.target;if(n.kind==="field"){this.checkFieldAssign(n,e.value);return}if(n.kind!=="ident")throw f("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s&&(s=this.capturedWrite(n.name,n.pos),!s))throw f("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw f("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let r=this.checkExpr(e.value,s.type);this.unify(s.type,r,e.value.pos,`\`${n.name}\` has type \`${k(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(e.iterable),s=S(n);if(s.kind!=="List"){let r=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw f("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${k(n)}\``,e.iterable.pos,1,r)}this.scopes.push(new Map),this.bindPattern(e.pattern,s.elem,!1,new Set,"a loop variable name"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(e.value===null)this.unify(n,ee,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,n);this.unify(n,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw f("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw f("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(e.decl.name.name),s=this.ctx,r=this.scopes,i=this.captureScopes;this.captureScopes=i?[...i,...r]:[...r],this.scopes=[new Map];for(let a=0;a<e.decl.params.length;a++)this.scopes[0].set(n.paramNames[a],{type:n.params[a],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=i,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,n){if(e.base.kind!=="ident")throw f("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,e.base.pos),f("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,r.type),!r.mutable)throw f("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let i=S(r.type),a=e.field.name;if(i.kind==="Struct"){let p=this.lookupField(i.name,a);if(!p)throw f("E0320",`struct \`${i.name}\` has no field \`${a}\``,e.field.pos,a.length,`fields of \`${i.name}\`: ${this.fieldNames(i.name)}`);let t=this.checkExpr(n,p);this.unify(p,t,n.pos,`field \`${a}\` has type \`${k(p)}\``),this.exprTypes.set(e,p);return}if(i.kind==="Var"){let p=this.checkExpr(n),t=D();this.exprTypes.set(e,t),this.constraints.push({kind:"fieldAssign",base:r.type,field:a,result:t,value:p,pos:e.field.pos});return}throw f("E0320",`cannot assign to a field of \`${s}\`: \`${k(i)}\` is not a struct`,e.field.pos,a.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${k(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,n){let s=this.checkExpr(e,q);this.unify(q,s,e.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${k(s)}\``)}checkExpr(e,n){let s=this.checkExprInner(e,n);return this.exprTypes.set(e,s),s}checkExprInner(e,n){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return Y;case"bool":return q;case"string":return j;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;let r=this.lookupCapture(e.name);if(r)return r.staticShape&&this.tensorShapes.set(e,r.staticShape),r.type;let i=this.lookupFn(e.name)??this.signatures.get(e.name);if(i){if(i.typeParams.length>0){let a;if(e.typeArgs){if(e.typeArgs.length!==i.typeParams.length)throw f("E0323",`generic function \`${i.name}\` needs ${i.typeParams.length} type argument${i.typeParams.length===1?"":"s"}, but ${e.typeArgs.length} ${e.typeArgs.length===1?"was":"were"} given`,e.pos,e.name.length,`write \`${i.name}::<${i.typeParams.map(()=>"Int").join(", ")}>\``);let p=this.ctx?.sig.typeParams??[];a=e.typeArgs.map(t=>this.resolveTypeExpr(t,p))}else if(n){let p=S(n);if(p.kind==="Fn"&&p.params.length===i.params.length){let t=new Map;for(let d of i.typeParams)t.set(d,D());let u={kind:"Fn",params:i.params.map(d=>Z(d,t)),ret:Z(i.returnType,t)};this.unify(p,u,e.pos,`the expected function type is \`${k(p)}\``,e.name.length);let h=i.typeParams.map(d=>S(t.get(d)));h.every(d=>d.kind!=="Var"&&d.kind!=="Param")&&(a=h)}}return a||this.genericRefError(i,e.pos,e.name.length),this.genericRefs.set(e,{sig:i,typeArgs:a}),this.ctx&&this.exprOwners.set(e,this.ctx.sig),this.genericFnType(i,a)}return this.fnRefs.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig),{kind:"Fn",params:i.params.slice(),ret:i.returnType}}if(ft.has(e.name))return this.checkBuiltinValue(e,n);throw f("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(e,n);case"method_call":return this.checkMethodCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?n&&S(n).kind==="Float"?Y:void 0:q);if(e.op==="!")return this.unify(q,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${k(s)}\``),q;let r=S(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw f("E0307",`unary \`-\` is not defined for \`${k(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,n);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e,n);case"tuple":{let s=[];for(let i of e.elems){let a=this.checkExpr(i,(n&&S(n).kind==="Tuple",void 0));if(S(a).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",i.pos,1,'Unit means "no value"; remove the element');s.push(a)}let r=nt(s);if(n!==void 0){let i=S(n);if(i.kind==="Tuple"&&i.elems.length===e.elems.length){for(let a=0;a<e.elems.length;a++)this.unify(i.elems[a],s[a],e.elems[a].pos,`tuple element ${a+1} has type \`${k(i.elems[a])}\``);return i}}return r}case"fn_expr":return this.checkFnExpr(e);case"variant":return this.checkVariant(e,n);case"match":return this.checkMatch(e);case"try":return this.checkTry(e);case"list":return this.checkList(e,n);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,n),r=this.checkExpr(e.elseExpr,n??s);return this.unify(s,r,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${k(S(s))}\` and the else branch is \`${k(S(r))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),i=S(r);if(i.kind==="Param")throw f("E0324",`cannot put the type parameter \`${i.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(i.kind!=="Int"&&i.kind!=="IntLit"&&i.kind!=="Float"&&i.kind!=="Bool"&&i.kind!=="String"&&i.kind!=="Var"&&i.kind!=="Error"&&!(i.kind==="Tuple"&&this.isPrintableTuple(i)))throw f("E0324",`cannot put \`${k(i)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first")}return j}}}isPrintableTuple(e){return e.elems.every(n=>{let s=S(n);return s.kind==="Int"||s.kind==="IntLit"||s.kind==="Float"||s.kind==="Bool"||s.kind==="String"||s.kind==="Var"||s.kind==="Error"?!0:s.kind==="Tuple"?this.isPrintableTuple(s):!1})}checkFnExpr(e){if(this.ctx&&this.ctx.sig.typeParams.length>0)throw f("E0326","anonymous functions inside generic functions are not supported yet",e.pos,2,"move the anonymous function to a non-generic function, or use a named function");let n=`__vel_lambda_${this.lambdaCount++}`;for(;this.signatures.has(n);)n=`__vel_lambda_${this.lambdaCount++}`;if(e.returnType!==null&&e.body.stmts.length>0){let t=e.body.stmts[e.body.stmts.length-1];t.kind==="expr_stmt"&&(e.body.stmts[e.body.stmts.length-1]={kind:"return",value:t.expr,pos:t.pos})}let s={kind:"fn",name:{name:n,pos:e.pos,endCol:e.endCol},receiver:null,typeParams:[],params:e.params,returnType:e.returnType,body:e.body,pos:e.pos},r=this.registerSignature(s,n,null);r.nested=!0,this.lambdaSigs.set(e,r),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let i=this.ctx,a=this.scopes,p=this.captureScopes;this.captureScopes=p?[...p,...a]:[...a],this.scopes=[new Map];for(let t=0;t<r.params.length;t++)this.scopes[0].set(r.paramNames[t],{type:r.params[t],mutable:!1});return this.ctx={sig:r,loopDepth:0},this.checkBlock(e.body),this.ctx=i,this.scopes=a,this.captureScopes=p,this.constraints.push({kind:"returnPath",sig:r}),{kind:"Fn",params:r.params.slice(),ret:r.returnType}}checkBuiltinValue(e,n){let s=n?S(n):null;if(!s||s.kind!=="Fn")throw f("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\`, or pass it where a function type is expected`);let r=new Map,i=[];for(let t=0;t<s.params.length;t++){let u=`__vel_bp_${t}`;r.set(u,{type:s.params[t],mutable:!1}),i.push({kind:"ident",name:u,pos:e.pos,endCol:e.endCol})}let a={kind:"call",callee:e.name,args:i,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};this.scopes.push(r);let p;try{p=this.checkBuiltin(a,s.ret)}finally{this.scopes.pop()}return this.unify(s.ret,p,e.pos,`built-in \`${e.name}\` used as a value returns \`${k(p)}\`, but the expected function returns \`${k(s.ret)}\``),this.builtinValues.set(e,s),s}lookupFn(e){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(e);if(s)return s}return null}checkStructLit(e){let n=e.structName,s=this.typeNames.get(n);if(s===void 0)throw f("E0320",`cannot find struct \`${n}\``,e.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw f("E0320",`\`${n}\` is an enum, not a struct`,e.namePos,n.length,`create a value with \`${n}::Variant\``);let r=this.structs.get(n),i=new Set,a=new Map;for(let p of e.fields){let t=p.name.name;if(i.has(t))throw f("E0320",`field \`${t}\` is given more than once`,p.name.pos,t.length,"give each field one value");i.add(t);let u=this.lookupField(n,t);if(u===null)throw f("E0320",`struct \`${n}\` has no field \`${t}\``,p.name.pos,t.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let h=this.checkExpr(p.value,u);this.unify(u,h,p.value.pos,`field \`${t}\` has type \`${k(u)}\``),a.set(t,p.value)}for(let p of r.fields)if(!i.has(p.name))throw f("E0320",`struct literal for \`${n}\` is missing field \`${p.name}\``,e.namePos,n.length,`add \`${p.name}: ...\`, or check the field name`);return Wt(n)}checkField(e,n){let s=this.checkExpr(e.base),r=S(s),i=e.field.name;if(/^[0-9]+$/.test(i)){let a=Number(i);if(r.kind==="Tuple"){if(a>=r.elems.length)throw f("E0329",`tuple \`${k(r)}\` has ${r.elems.length} fields, so .${a} is out of range`,e.field.pos,i.length,`use .0 to .${r.elems.length-1}`);return r.elems[a]}if(r.kind==="Error")return Et;throw r.kind==="Var"?f("E0329",`cannot access .${a} because the type of the value is not known yet`,e.field.pos,i.length,"add a type annotation to the variable"):r.kind==="Param"?f("E0329",`cannot access .${a} on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use tuple fields of a type parameter"):f("E0320",`cannot access field .${a} on a value of type \`${k(r)}\``,e.field.pos,i.length,"numeric field access works on tuples only")}if(r.kind==="Struct"){let a=this.lookupField(r.name,i);if(a===null){let p=this.methods.get(r.name)?.get(i);if(p)return this.methodRefs.set(e,p),{kind:"Fn",params:p.params.slice(1),ret:p.returnType};throw f("E0320",`struct \`${r.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`)}return a}if(r.kind==="Var"){let a=D();return this.constraints.push({kind:"fieldRead",base:s,field:i,result:a,pos:e.field.pos}),a}throw r.kind==="Param"?f("E0320",`cannot access a field on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):f("E0320",`cannot access field \`${i}\` on a value of type \`${k(r)}\``,e.field.pos,i.length,"field access works on structs only")}checkVariant(e,n){let s=e.enumName;if(s==="Map"||s==="Set"){if(e.variant.name!=="new")throw f("E0321",`\`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(e.args.length!==0)throw f("E0321",`\`${s}::new\` takes no arguments`,e.pos,s.length,`write \`${s}::new()\``);let d=s==="Map"?et(D(),D()):tt(D());n!==void 0&&this.unify(n,d,e.pos,`the expected type is \`${k(S(n))}\``,s.length);let g=S(d);return g.kind==="Map"&&this.validateKeyType(g.key,e.pos,"Map"),g.kind==="Set"&&this.validateKeyType(g.elem,e.pos,"Set"),d}let r=this.typeNames.get(s);if(r===void 0)throw f("E0321",`cannot find enum \`${s}\``,e.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(r==="struct")throw f("E0321",`\`${s}\` is a struct, not an enum`,e.enumPos,s.length,`create a value with \`${s} { ... }\``);let i=this.enums.get(s),a=i.variants.find(d=>d.name===e.variant.name);if(!a)throw f("E0321",`enum \`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(e.args.length!==a.fields.length){let d=a.fields.length;throw f("E0321",`variant \`${s}::${a.name}\` takes ${d} ${d===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,d===0?`write \`${s}::${a.name}\` without parentheses`:void 0)}let p=i.typeParams??[],t=p.map(()=>D()),u=oe(s,t);n!==void 0&&this.unify(n,u,e.pos,`the expected type is \`${k(S(n))}\``,s.length);let h=new Map;p.forEach((d,g)=>h.set(d,t[g]));for(let d=0;d<e.args.length;d++){let g=e.args[d],x=Z(a.fields[d],h),b=this.checkExpr(g,x);this.unify(x,b,g.pos,`value ${d+1} of \`${s}::${a.name}\` has type \`${k(x)}\``)}return u}specializeEnum(e){let n=this.enums.get(e.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((r,i)=>s.set(r,e.args[i]??D())),{name:e.name,variants:n.variants.map(r=>({name:r.name,fields:r.fields.map(i=>Z(i,s)),pos:r.pos}))}}checkMatch(e){let n=this.checkExpr(e.scrutinee),s=S(n);if(s.kind==="Var")throw f("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw f("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw f("E0322",`\`match\` needs an enum value, found \`${k(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let r=this.specializeEnum(s);if(e.arms.length===0)throw f("E0322","`match` needs at least one arm",e.pos,5);let i=new Set,a=D();for(let t of e.arms)this.checkArm(t,s.name,r,i,a);let p=r.variants.filter(t=>!i.has(t.name));if(p.length>0){let t=k(s),u=p.map(h=>`\`${t}::${h.name}\``).join(", ");throw f("E0322",`\`match\` does not cover ${u}`,e.pos,5,`add ${p.length===1?"an arm":"arms"} for ${u}`)}return a}checkTry(e){let n=S(this.checkExpr(e.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw f("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",e.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,r=S(s.returnType),i=k(n),a=n.name==="Result"?`Result<..., ${k(n.args[1])}>`:"Option<...>";if(r.kind!=="Enum"||r.name!==n.name||r.args.length===0){let p=k(s.returnType),t;throw r.kind==="Var"&&!s.declaredReturn?t=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${a}\``:`declare the return type of \`${s.name}\` as \`-> ${a}\`, or handle the error with \`match\``:n.name==="Result"&&r.kind==="Enum"&&r.name==="Option"?t=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&r.kind==="Enum"&&r.name==="Result"?t=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${a}\``:t=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\``,f("E0327",`\`?\` on \`${i}\` cannot return from function \`${s.name}\`, which returns \`${p}\``,e.pos,1,t)}return n.name==="Result"&&this.unify(r.args[1],n.args[1],e.pos,`\`?\` returns the error from \`${i}\`; the error type must match the return type \`${k(r)}\``,1),S(n.args[0]??D())}checkArm(e,n,s,r,i){let a=e.pattern;if(a.enumName.name!==n)throw this.typeNames.get(a.enumName.name)===void 0?f("E0322",`cannot find enum \`${a.enumName.name}\``,a.enumName.pos,a.enumName.name.length):f("E0322",`pattern \`${a.enumName.name}::${a.variant.name}\` does not match an enum of type \`${n}\``,a.pos,a.enumName.name.length,`use \`${n}::...\` here`);let p=s.variants.find(u=>u.name===a.variant.name);if(!p)throw f("E0322",`enum \`${n}\` has no variant \`${a.variant.name}\``,a.variant.pos,a.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(r.has(p.name))throw f("E0322",`variant \`${n}::${p.name}\` is already covered by an earlier arm`,a.pos,n.length);if(r.add(p.name),a.bindings.length!==p.fields.length){let u=p.fields.length;throw f("E0322",`pattern \`${n}::${p.name}\` needs ${u} ${u===1?"binding":"bindings"}, but ${a.bindings.length} ${a.bindings.length===1?"was":"were"} given`,a.pos,n.length,u===0?`write \`${n}::${p.name}\` without parentheses`:`write \`${n}::${p.name}(${p.fields.map((h,d)=>`x${d+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let u=0;u<a.bindings.length;u++){let h=a.bindings[u];if(h.name!=="_"){if(this.checkNoBuiltinName(h.name,h.pos,"a binding name"),a.bindings.slice(0,u).some(d=>d.name===h.name))throw f("E0315",`binding \`${h.name}\` is given more than once`,h.pos,h.name.length,"give each binding a different name");this.bind(h.name,{type:p.fields[u],mutable:!1})}}let t=this.checkExpr(e.body,S(i).kind==="Var"?void 0:i);this.scopes.pop(),this.unify(i,t,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,n){let s=n?S(n):null;if(s&&s.kind==="List"){let a=s.elem,p=S(a);for(let t=0;t<e.elems.length;t++){let u=e.elems[t],h=this.checkExpr(u,p.kind==="Var"||p.kind==="IntLit"?a:p);p=this.unify(a,h,u.pos,"all list elements must have the same type")}return le(p)}if(e.elems.length===0)throw f("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=e.elems[0],i=this.checkExpr(r);for(let a=1;a<e.elems.length;a++){let p=e.elems[a],t=this.checkExpr(p);i=this.unify(i,t,p.pos,"all list elements must have the same type")}return le(i)}checkIndex(e){let n=this.checkExpr(e.base),s=this.checkExpr(e.index,O);this.unify(O,s,e.index.pos,`a list index must be \`Int\`, found \`${k(s)}\``);let r=S(n);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let i=D();return this.constraints.push({kind:"indexRead",base:n,result:i,pos:e.index.pos}),i}throw r.kind==="Param"?f("E0323",`cannot index into a value of the type parameter \`${r.name}\``,e.base.pos,1,"indexing works on `List` values only"):f("E0323",`only a \`List\` can be indexed, found \`${k(r)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,n){if(e.args.length!==n)throw f("E0303",e.args.length===0?`\`${e.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}methodNames(e){let n=this.methods.get(e);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}genericFnType(e,n){let s=new Map;return e.typeParams.forEach((r,i)=>s.set(r,n[i])),{kind:"Fn",params:e.params.map(r=>Z(r,s)),ret:Z(e.returnType,s)}}genericRefError(e,n,s){let r=e.typeParams.map(()=>"Int").join(", "),i=e.typeParams.map(a=>`${a} = Int`).join(", ");throw f("E0326",`generic function \`${e.name}\` needs explicit type arguments to be used as a value`,n,s,`add type arguments: write \`${e.name}::<${r}>\` (${i}), or give the value an expected function type and assign it with \`let f: fn(...) -> ... = ${e.name}\``)}checkMethodCall(e){let n=this.checkExpr(e.base),s=S(n),r=e.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let p=k(s),t=s.name==="Option",u=s.args[0]??D(),h=t?null:s.args[1]??D(),d=(g,x)=>{if(e.args.length!==g)throw f("E0303",`method \`${p}.${r}\` takes ${g} ${g===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,x)};if(r==="unwrap"||r==="expect"){if(d(r==="unwrap"?0:1,r==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message'),r==="expect"){let x=e.args[0],b=this.checkExpr(x,j);this.unify(j,b,x.pos,"the message of `expect` has type `String`")}return u}if(r==="unwrap_or"){d(1,`call \`${p}.unwrap_or(default)\``);let g=e.args[0],x=this.checkExpr(g,u);return this.unify(u,x,g.pos,`the fallback of \`${p}.unwrap_or\` has type \`${k(u)}\``),u}if(r==="is_some"||r==="is_none"){if(!t)throw f("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");return d(0,`call \`${p}.${r}()\` with no arguments`),q}if(r==="is_ok"||r==="is_err"){if(t)throw f("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,"use `is_some()`, `is_none()`, `unwrap_or(default)`, `map`, `and_then`, `ok_or` or `match` on Option values");return d(0,`call \`${p}.${r}()\` with no arguments`),q}if(r==="map"){d(1,`call \`${p}.map(function)\``);let g=D(),x={kind:"Fn",params:[u],ret:g},b=e.args[0],L=this.checkExpr(b,x);return this.unify(x,L,b.pos,`\`${p}.map\` needs a function from \`${k(u)}\` to a result type`),oe(t?"Option":"Result",t?[g]:[g,h])}if(r==="map_err"){if(t)throw f("E0320",`\`${p}\` has no method \`map_err\``,e.method.pos,r.length,"Option has no error value; use `map`, `and_then`, `ok_or`, `unwrap_or`, `is_some`, `is_none` or `match`");d(1,`call \`${p}.map_err(function)\``);let g=D(),x={kind:"Fn",params:[h],ret:g},b=e.args[0],L=this.checkExpr(b,x);return this.unify(x,L,b.pos,`\`${p}.map_err\` needs a function from \`${k(h)}\` to a new error type`),oe("Result",[u,g])}if(r==="and_then"){if(d(1,`call \`${p}.and_then(function)\``),t){let $=D(),F={kind:"Fn",params:[u],ret:oe("Option",[$])},C=e.args[0],E=this.checkExpr(C,F);return this.unify(F,E,C.pos,`\`${p}.and_then\` needs a function from \`${k(u)}\` to \`Option<...>\``),oe("Option",[$])}let g=D(),x={kind:"Fn",params:[u],ret:oe("Result",[g,h])},b=e.args[0],L=this.checkExpr(b,x);return this.unify(x,L,b.pos,`\`${p}.and_then\` needs a function from \`${k(u)}\` to \`Result<..., ${k(h)}>\``),oe("Result",[g,h])}if(r==="ok_or"){if(!t)throw f("E0320",`\`${p}\` has no method \`ok_or\``,e.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");d(1,`call \`${p}.ok_or(error)\``);let g=D(),x=e.args[0],b=this.checkExpr(x,g);this.unify(g,b,x.pos,"the error value of `ok_or` has one error type");let $=S(g).kind==="IntLit"?O:g;return oe("Result",[u,$])}throw f("E0320",`\`${p}\` has no method \`${r}\``,e.method.pos,r.length,t?"methods of Option: unwrap(), expect(message), unwrap_or(default), map(f), and_then(f), ok_or(error), is_some(), is_none()":"methods of Result: unwrap(), expect(message), unwrap_or(default), map(f), map_err(f), and_then(f), is_ok(), is_err()")}if(s.kind==="List"&&(r==="map"||r==="filter"||r==="fold"))return this.checkListMethod(e,s);if(s.kind==="Map")return this.checkMapMethod(e,s);if(s.kind==="Set")return this.checkSetMethod(e,s);if(s.kind==="Var")throw f("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,e.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw f("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,e.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw f("E0320",`cannot call method \`${r}\` on a value of type \`${k(n)}\``,e.method.pos,r.length,"methods work on structs only");let i=this.methods.get(s.name)?.get(r);if(!i){let p=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`,t=this.lookupField(s.name,r);if(t!==null){let u=S(t);if(u.kind==="Fn"){if(e.args.length!==u.params.length)throw f("E0303",`this function field takes ${u.params.length} argument${u.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the field type is \`${k(t)}\``);for(let h=0;h<e.args.length;h++){let d=e.args[h],g=this.checkExpr(d,u.params[h]);this.unify(u.params[h],g,d.pos,`argument ${h+1} of function field \`${r}\` has type \`${k(u.params[h])}\``)}return this.fieldCalls.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig),u.ret}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,`\`${r}\` is a field of type \`${k(t)}\`; call it with value.${r}() only when that type is a function`)}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,p)}this.methodCalls.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let a=i.params.length-1;if(e.args.length!==a)throw f("E0303",`method \`${s.name}.${r}\` takes ${a} ${a===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(${i.params.slice(1).map(k).join(", ")}) -> ${k(i.returnType)}\``);for(let p=0;p<e.args.length;p++){let t=e.args[p],u=i.params[p+1],h=this.checkExpr(t,u);this.unify(u,h,t.pos,`argument ${p+1} of method \`${r}\` has type \`${k(u)}\``)}return i.returnType}checkListMethod(e,n){let s=e.method.name,r=n.elem;if(s==="map"||s==="filter"){if(e.args.length!==1)throw f("E0303",`method \`List.${s}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,`call it as \`list.${s}(function)\``);let h=s==="map"?D():q,d={kind:"Fn",params:[r],ret:h},g=e.args[0],x=this.checkExpr(g,d);return this.unify(d,x,g.pos,s==="map"?`\`List.map\` needs a function from \`${k(r)}\` to a result type`:`\`List.filter\` needs a function \`fn(${k(r)}) -> Bool\``),s==="map"?le(h):le(r)}if(e.args.length!==2)throw f("E0303",`method \`List.fold\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,"call it as `list.fold(initial, function)`");let i=e.args[0],a=e.args[1],p=this.checkExpr(i),t={kind:"Fn",params:[p,r],ret:p},u=this.checkExpr(a,t);return this.unify(t,u,a.pos,`\`List.fold\` needs a function \`fn(${k(p)}, ${k(r)}) -> ${k(p)}\``),p}checkWebCallback(e,n,s,r){let i=this.checkExpr(e),a=S(i),p=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(a.kind!=="Fn")throw f("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${k(i)}\``,e.pos,void 0,"pass a named function or a nested function with that signature");let t=a.params.length===n.length;if(t){for(let h=0;h<n.length;h++)if(S(a.params[h]).kind!==n[h]){t=!1;break}}let u=S(a.ret).kind;if(t&&u==="Var"&&(S(a.ret).instance=ee),!(t&&(u==="Unit"||u==="Var")))throw f("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${k(i)}\``,e.pos,void 0,`the expected type is \`${p}\``)}checkMapMethod(e,n){let s=e.method.name,r=n.key,i=n.value,a=()=>oe("Option",[i]),t={insert:{args:[r,i],ret:()=>ee},get:{args:[r],ret:a},get_or:{args:[r,i],ret:()=>i},get_or_insert:{args:[r,i],ret:()=>i},update:{args:[r,i,{kind:"Fn",params:[i],ret:i}],ret:()=>i},remove:{args:[r],ret:a},contains:{args:[r],ret:()=>q},length:{args:[],ret:()=>O},is_empty:{args:[],ret:()=>q},clear:{args:[],ret:()=>ee},keys:{args:[],ret:()=>le(r)},values:{args:[],ret:()=>le(i)}}[s];if(!t)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Map: insert, get, get_or, get_or_insert, update, remove, contains, length, is_empty, clear, keys, values");if(e.args.length!==t.args.length){let u=t.args.length;throw f("E0303",`method \`Map.${s}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let u=0;u<e.args.length;u++){let h=e.args[u],d=t.args[u],g=this.checkExpr(h,d);this.unify(d,g,h.pos,`argument ${u+1} of \`Map.${s}\` has type \`${k(d)}\``)}return this.validateKeyType(r,e.method.pos,"Map"),t.ret()}checkSetMethod(e,n){let s=e.method.name,r=n.elem,a={add:{args:[r],ret:()=>ee},remove:{args:[r],ret:()=>q},contains:{args:[r],ret:()=>q},length:{args:[],ret:()=>O},clear:{args:[],ret:()=>ee},to_list:{args:[],ret:()=>le(r)}}[s];if(!a)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(e.args.length!==a.args.length){let p=a.args.length;throw f("E0303",`method \`Set.${s}\` takes ${p} ${p===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let p=0;p<e.args.length;p++){let t=e.args[p],u=a.args[p],h=this.checkExpr(t,u);this.unify(u,h,t.pos,`argument ${p+1} of \`Set.${s}\` has type \`${k(u)}\``)}return this.validateKeyType(r,e.method.pos,"Set"),a.ret()}checkCall(e,n){if(e.calleeExpr){let p=S(this.checkExpr(e.calleeExpr));if(p.kind!=="Fn")throw f("E0301",`this value of type \`${k(p)}\` is not a function and cannot be called`,e.calleeExpr.pos,void 0,"call a value whose type is `fn(...) -> T`");let t=p;if(e.args.length!==t.params.length)throw f("E0303",`this function takes ${t.params.length} argument${t.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,void 0,`the function type is \`${k(p)}\``);for(let u=0;u<e.args.length;u++){let h=this.checkExpr(e.args[u],t.params[u]);this.unify(t.params[u],h,e.args[u].pos,`argument ${u+1} of this function call has type \`${k(t.params[u])}\``)}return t.ret}if(ft.has(e.callee))return this.checkBuiltin(e,n);let s=Mn(e.callee);if(s==="on"){let p="web::on";if(e.args.length!==3)throw f("E0303",`\`${p}\` takes 3 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,p.length,"the signature is `web::on(node, event, handler)`");let t=e.args[0],u=e.args[1],h=e.args[2];this.unify(Je,this.checkExpr(t,Je),t.pos,"argument 1 of `web::on` has type `Node`"),this.unify(j,this.checkExpr(u,j),u.pos,"argument 2 of `web::on` has type `String`");let d=this.checkExpr(h),g=S(d);if(g.kind==="String")return this.webCalls.set(e,"on"),ee;if(g.kind==="Fn"){let x=g.params.length===0||g.params.length===1&&S(g.params[0]).kind==="Node",b=S(g.ret).kind;if(x&&b==="Var"&&(S(g.ret).instance=ee),x&&(b==="Unit"||b==="Var"))return this.webCalls.set(e,"on_closure"),ee;throw f("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${k(d)}\``,h.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(j,d,h.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(e,"on"),ee}if(s==="fetch"){let p="web::fetch";if(e.args.length<3||e.args.length>4)throw f("E0303",`\`${p}\` takes 3 or 4 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,p.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let t=e.args[0];if(this.unify(j,this.checkExpr(t,j),t.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(e.args[1],["String"],p,"on_done"),this.checkWebCallback(e.args[2],["String"],p,"on_error"),e.args.length===4){let u=e.args[3];this.unify(O,this.checkExpr(u,O),u.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(e,"fetch"),ee}if(s==="set_timeout"||s==="set_interval"){let p=`web::${s}`;if(e.args.length!==2)throw f("E0303",`\`${p}\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,p.length,`the signature is \`${p}(delay_ms, callback) -> Int\``);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,`argument 1 of \`${p}\` has type \`Int\``),this.checkWebCallback(e.args[1],[],p,"timer"),this.webCalls.set(e,s),O}if(s==="paste_text"){let p="web::paste_text";if(e.args.length!==1)throw f("E0303",`\`${p}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,p.length,"the signature is `web::paste_text(callback)` where callback is `fn(String) -> Unit`");return this.checkWebCallback(e.args[0],["String"],p,"paste"),this.webCalls.set(e,"paste_text"),ee}if(s==="clear_timeout"||s==="clear_interval"){let p=`web::${s}`;if(e.args.length!==1)throw f("E0303",`\`${p}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,p.length,`the signature is \`${p}(id) -> Unit\``);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,`argument 1 of \`${p}\` has type \`Int\``),this.webCalls.set(e,s),ee}if(s!==null){let p=Be[s],t=`web::${s}`;if(e.args.length!==p.params.length){let u=p.params.length;throw f("E0303",`\`${t}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,t.length,`the signature is \`${t}(${p.params.join(", ")}) -> ${p.ret}\``)}for(let u=0;u<e.args.length;u++){let h=e.args[u],d=p.params[u],g=d==="Node"?Je:d==="String"?j:d==="Int"?O:d==="Bool"?q:ee,x=this.checkExpr(h,g);this.unify(g,x,h.pos,`argument ${u+1} of \`${t}\` has type \`${d}\``)}return this.webCalls.set(e,s),p.ret==="Node"?Je:p.ret==="String"?j:p.ret==="Int"?O:p.ret==="Bool"?q:ee}let r=Bn(e.callee);if(r!==null){let p=st[r],t=`io::${r}`;if(e.args.length!==p.params.length){let h=p.params.length;throw f("E0303",`\`${t}\` takes ${h} ${h===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,t.length,`the signature is \`${t}(${p.params.join(", ")}) -> ${p.ret}\``)}let u=h=>h==="String"?j:h==="Int"?O:h==="Bool"?q:h==="Unit"?ee:h==="Result<String, String>"?oe("Result",[j,j]):h==="Result<Bool, String>"?oe("Result",[q,j]):le(j);for(let h=0;h<e.args.length;h++){let d=e.args[h],g=p.params[h],x=u(g),b=this.checkExpr(d,x);this.unify(x,b,d.pos,`argument ${h+1} of \`${t}\` has type \`${g}\``)}return this.ioCalls.set(e,r),u(p.ret)}let i=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!i){let p=this.lookup(e.callee)??this.lookupCapture(e.callee);if(p){let t=S(p.type);if(t.kind!=="Fn")throw f("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`\`${e.callee}\` is a variable of type \`${k(p.type)}\``);if(e.args.length!==t.params.length){let u=t.params.length;throw f("E0303",`function value \`${e.callee}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the type is \`${k(t)}\``)}this.valueCalls.set(e,p.type),this.ctx&&this.exprOwners.set(e,this.ctx.sig);for(let u=0;u<e.args.length;u++){let h=e.args[u],d=t.params[u],g=this.checkExpr(h,d);this.unify(d,g,h.pos,`argument ${u+1} of \`${e.callee}\` has type \`${k(d)}\``)}return t.ret}throw f("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}this.callTargets.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let a;if(e.typeArgs){if(i.typeParams.length===0)throw f("E0323",`function \`${i.name}\` does not take type arguments`,e.pos,e.callee.length);if(e.typeArgs.length!==i.typeParams.length)throw f("E0323",`generic function \`${i.name}\` needs ${i.typeParams.length} type argument${i.typeParams.length===1?"":"s"}, but ${e.typeArgs.length} ${e.typeArgs.length===1?"was":"were"} given`,e.pos,e.callee.length,`write \`${i.name}::<${i.typeParams.map(()=>"Int").join(", ")}>\``);let p=this.ctx?.sig.typeParams??[];a=e.typeArgs.map(t=>this.resolveTypeExpr(t,p)),this.callTypeArgs.set(e,a)}if(e.args.length!==i.params.length){let p=i.params.length,t=`${i.name}${i.typeParams.length?`<${i.typeParams.join(", ")}>`:""}(${i.params.map(k).join(", ")})`;throw f("E0303",`function \`${i.name}\` takes ${p} ${p===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${t}\``)}if(i.typeParams.length>0){let p=new Map;if(a)i.typeParams.forEach((u,h)=>p.set(u,a[h]));else for(let u of i.typeParams)p.set(u,D());for(let u=0;u<e.args.length;u++){let h=e.args[u],d=Z(i.params[u],p),g=this.checkExpr(h,d);this.unify(d,g,h.pos,`argument ${u+1} of \`${i.name}\` has type \`${k(d)}\``)}if(n&&!a){let u=S(n);u.kind!=="Var"&&u.kind!=="Error"&&i.typeParams.some(h=>S(p.get(h)).kind==="Var")&&this.unify(Z(i.returnType,p),n,e.pos,`the expected type is \`${k(u)}\``,e.callee.length)}for(let u of i.typeParams){let h=p.get(u);if(S(h).kind==="Var")throw f("E0323",`cannot infer type parameter \`${u}\` of \`${i.name}\``,e.calleePos,e.callee.length,`use \`${u}\` in a parameter type so it can be inferred from the arguments, or write \`${i.name}::<...>\` with explicit type arguments`)}a||this.callTypeArgs.set(e,i.typeParams.map(u=>p.get(u)));let t=D();return this.constraints.push({kind:"callReturn",result:t,sig:i,map:p,pos:e.pos}),t}for(let p=0;p<e.args.length;p++){let t=e.args[p],u=i.params[p],h=this.checkExpr(t,u);this.unify(u,h,t.pos,`argument ${p+1} of \`${i.name}\` has type \`${k(u)}\``)}return this.inferTensorCall(e,i.returnType),i.returnType}checkBuiltin(e,n){let s=e.callee;if(s==="panic"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t,j);return this.unify(j,u,t.pos,"the message of `panic` needs a `String`"),n??D()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1];this.unify(j,this.checkExpr(t,j),t.pos,`\`${s}\` needs a \`String\` as its first argument`);let h=s==="parse_int_or"?O:Y;return this.unify(h,this.checkExpr(u,h),u.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),h}if(s==="print"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t);return this.constraints.push({kind:"print",arg:u,pos:t.pos}),ee}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t),h=s==="to_string"?"str":s;return this.constraints.push({kind:h,arg:u,pos:t.pos}),s==="len"||s==="int"?O:s==="float"?Y:j}if(s==="assert"){if(e.args.length<1||e.args.length>2)throw f("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let t=e.args[0],u=this.checkExpr(t,q);if(this.unify(q,u,t.pos,`\`assert\` needs a \`Bool\`, found \`${k(u)}\``),e.args.length===2){let h=e.args[1],d=this.checkExpr(h,j);this.unify(j,d,h.pos,`the \`assert\` message needs a \`String\`, found \`${k(d)}\``)}return ee}if(s==="map"||s==="filter"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h);if(d.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(h)}\``,t.pos,1,`call it as \`${s}(list, function)\``);let g=s==="map"?D():q,x={kind:"Fn",params:[d.elem],ret:g},b=this.checkExpr(u,x);return this.unify(x,b,u.pos,s==="map"?`\`map\` needs a function from \`${k(d.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${k(d.elem)}) -> Bool\``),s==="map"?le(g):le(d.elem)}if(s==="fold"){this.expectArgs(e,3);let t=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(t),g=S(d);if(g.kind!=="List")throw f("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${k(d)}\``,t.pos,1,"call it as `fold(list, initial, function)`");let x=this.checkExpr(u),b={kind:"Fn",params:[x,g.elem],ret:x},L=this.checkExpr(h,b);return this.unify(b,L,h.pos,`\`fold\` needs a function \`fn(${k(x)}, ${k(g.elem)}) -> ${k(x)}\``),x}if(s==="split"||s==="replace"){this.expectArgs(e,s==="split"?2:3);for(let t of e.args)this.unify(j,this.checkExpr(t,j),t.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?le(j):j}if(s==="join"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1];return this.unify(le(j),this.checkExpr(t,le(j)),t.pos,"`join` needs a `List<String>` as its first argument"),this.unify(j,this.checkExpr(u,j),u.pos,"the separator of `join` has type `String`"),j}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(e,1);let t=e.args[0];return this.unify(j,this.checkExpr(t,j),t.pos,`\`${s}\` needs a \`String\``),j}if(s==="starts_with"||s==="ends_with"){this.expectArgs(e,2);for(let t of e.args)this.unify(j,this.checkExpr(t,j),t.pos,`\`${s}\` needs \`String\` arguments`);return q}if(s==="parse_int"||s==="parse_float"){this.expectArgs(e,1);let t=e.args[0];return this.unify(j,this.checkExpr(t,j),t.pos,`\`${s}\` needs a \`String\``),oe("Result",[s==="parse_int"?O:Y,j])}if(s==="from_int"||s==="from_float"){this.expectArgs(e,1);let t=e.args[0],u=s==="from_int"?O:Y;return this.unify(u,this.checkExpr(t,u),t.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),j}if(s==="from_codepoint"){this.expectArgs(e,1);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,"`from_codepoint` needs an `Int` code point"),j}if(s==="char_at"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1];return this.unify(j,this.checkExpr(t,j),t.pos,"`char_at` needs a `String` as its first argument"),this.unify(O,this.checkExpr(u,O),u.pos,"the index of `char_at` has type `Int`"),j}if(s==="byte_at"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1];return this.unify(j,this.checkExpr(t,j),t.pos,"`byte_at` needs a `String` as its first argument"),this.unify(O,this.checkExpr(u,O),u.pos,"the index of `byte_at` has type `Int`"),O}if(s==="contains"||s==="index_of"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h);if(d.kind==="String")return this.unify(j,this.checkExpr(u,j),u.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?q:O;if(d.kind==="List"){let g=this.checkExpr(u,d.elem);this.unify(d.elem,g,u.pos,`the list contains \`${k(d.elem)}\``);let x=S(d.elem);if(x.kind!=="Var"&&x.kind!=="IntLit"&&!On.has(x.kind))throw f("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${k(x)}\``,t.pos,1,"use `find` with a predicate for other element types");return s==="contains"?q:O}throw f("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${k(h)}\``,t.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(e,3);let t=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(t),g=S(d);if(g.kind==="String")return this.unify(O,this.checkExpr(u,O),u.pos,"the start of `slice` has type `Int`"),this.unify(O,this.checkExpr(h,O),h.pos,"the end of `slice` has type `Int`"),j;if(g.kind==="List")return this.unify(O,this.checkExpr(u,O),u.pos,"the start of `slice` has type `Int`"),this.unify(O,this.checkExpr(h,O),h.pos,"the end of `slice` has type `Int`"),d;throw f("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${k(d)}\``,t.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t),h=S(u);if(h.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(u)}\``,t.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return h.elem;if(s==="sort"){let d=S(h.elem);if(d.kind!=="Var"&&d.kind!=="IntLit"&&!On.has(d.kind))throw f("E0324",`\`sort\` supports Int, Float and String elements, found \`${k(d)}\``,t.pos,1,"use `sort_by` with a comparator for other element types")}return u}if(s==="insert"){this.expectArgs(e,3);let t=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(t),g=S(d);if(g.kind!=="List")throw f("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${k(d)}\``,t.pos,1,"call it as `insert(list, index, value)`");this.unify(O,this.checkExpr(u,O),u.pos,"the index of `insert` has type `Int`");let x=this.checkExpr(h,g.elem);return this.unify(g.elem,x,h.pos,`the list contains \`${k(g.elem)}\``),ee}if(s==="remove_at"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h);if(d.kind!=="List")throw f("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${k(h)}\``,t.pos,1,"call it as `remove_at(list, index)`");return this.unify(O,this.checkExpr(u,O),u.pos,"the index of `remove_at` has type `Int`"),d.elem}if(s==="find"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h);if(d.kind!=="List")throw f("E0324",`\`find\` needs a \`List\` as its first argument, found \`${k(h)}\``,t.pos,1,"call it as `find(list, predicate)`");let g={kind:"Fn",params:[d.elem],ret:q},x=this.checkExpr(u,g);return this.unify(g,x,u.pos,`\`find\` needs a function \`fn(${k(d.elem)}) -> Bool\``),O}if(s==="sort_by"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h);if(d.kind!=="List")throw f("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${k(h)}\``,t.pos,1,"call it as `sort_by(list, less)`");let g={kind:"Fn",params:[d.elem,d.elem],ret:q},x=this.checkExpr(u,g);return this.unify(g,x,u.pos,`\`sort_by\` needs a comparator \`fn(${k(d.elem)}, ${k(d.elem)}) -> Bool\``),h}if(s==="abs"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t),h=S(u);if(h.kind==="Int"||h.kind==="IntLit")return O;if(h.kind==="Float")return Y;throw f("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${k(u)}\``,t.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(e,1);let t=e.args[0];return this.unify(Y,this.checkExpr(t,Y),t.pos,`\`${s}\` needs a \`Float\``),Y}if(s==="min"||s==="max"){this.expectArgs(e,2);let t=e.args[0],u=e.args[1],h=this.checkExpr(t),d=S(h),g=d.kind==="Float"?Y:d.kind==="Int"||d.kind==="IntLit"?void 0:null;if(g===null)throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(h)}\``,t.pos,1,"pass two numbers of the same type");let x=this.checkExpr(u,g??void 0),b=this.unify(h,x,u.pos,`\`${s}\` needs both arguments to have the same numeric type`),L=S(b);if(L.kind==="Float")return Y;if(L.kind==="Int"||L.kind==="IntLit")return O;throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(b)}\``,u.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(e,s==="pow"?2:1);for(let t of e.args)this.unify(Y,this.checkExpr(t,Y),t.pos,`\`${s}\` needs \`Float\` arguments`);return Y}if(s==="random"){this.expectArgs(e,1);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,"`random` needs an `Int` seed"),Y}if(s==="hash"){this.expectArgs(e,1);let t=e.args[0],u=this.checkExpr(t),h=S(u);if(h.kind==="Var"||h.kind==="Error")return O;if(h.kind==="Int"||h.kind==="IntLit"||h.kind==="Float"||h.kind==="Bool"||h.kind==="String"||h.kind==="List"||h.kind==="Map"||h.kind==="Set"||h.kind==="Tuple")return O;if(h.kind==="Struct"){if(this.methods.get(h.name)?.has("hash"))return O;throw f("E0324",`\`hash\` needs a hashable value; struct \`${h.name}\` has no \`hash\` method`,t.pos,1,`declare \`fn (k: ${h.name}) hash() -> Int\` and \`fn (k: ${h.name}) eq(other: ${h.name}) -> Bool\``)}throw h.kind==="Param"?f("E0324",`\`hash\` cannot hash the type parameter \`${h.name}\``,t.pos,1,"a generic function body cannot hash a type parameter"):f("E0324",`\`hash\` needs a hashable value, found \`${k(h)}\``,t.pos,1,"hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method")}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(e,2);let r=e.args[0],i=e.args[1],a=this.checkExpr(r),p=S(a);if(p.kind==="List"){let t=this.checkExpr(i,p.elem);return this.unify(p.elem,t,i.pos,`the list contains \`${k(p.elem)}\``),ee}if(p.kind==="Var"){let t=this.checkExpr(i);return this.constraints.push({kind:"push",list:a,value:t,pos:r.pos}),ee}throw p.kind==="Param"?f("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${p.name}\``,r.pos,1,"a generic function body can only push to a value typed `List<T>`"):f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(p)}\``,r.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let n=[];for(let s of e.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(e.kind==="ident"){let n=this.lookup(e.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(e,n,s){for(let r of e)if(r<=0)throw f("E0325",`tensor \`${n}\` shape mismatch: ${he(e)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,n){let s=e.callee;if(!s.startsWith(Ye))return;let r=s.slice(Ye.length),i=e.args;if((r==="zeros"||r==="ones"||r==="filled")&&i.length===1){let a=this.staticShapeList(i[0]);a&&(this.validateStaticShape(a,r,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="variable"&&i.length===3){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="from_list"&&i.length===2){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p&&!Un(a,p))throw f("E0325",`tensor \`${r}\` shape mismatch: ${he(a)} and ${he(p)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");a?this.tensorShapes.set(e,a):p&&this.tensorShapes.set(e,p);return}if(r==="scale"&&i.length===2){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="matmul"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p){if(a.length!==2||p.length!==2)throw f("E0325",`tensor \`matmul\` shape mismatch: ${he(a)} and ${he(p)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(a[1]!==p[0])throw f("E0325",`tensor \`matmul\` shape mismatch: ${he(a)} and ${he(p)} (inner dimensions ${a[1]} and ${p[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[a[0],p[1]])}return}if(r==="transpose"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`transpose\` shape mismatch: ${he(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[a[1],a[0]])}return}if(r==="reshape"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeList(i[1]);if(p&&this.validateStaticShape(p,r,i[1].pos),a&&p){let t=Dt(a),u=Dt(p);if(t!==u)throw f("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${he(a)} (${t} elements) to ${he(p)} (${u} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}p&&this.tensorShapes.set(e,p);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&i.length===1){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="augment"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`augment\` shape mismatch: ${he(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[a[0],a[1]+1])}return}if((r==="sum"||r==="mean")&&i.length===1){this.staticShapeOf(i[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,n,s,r){if(n.kind!=="list")return;let i=Dt(s);if(n.elems.length!==i)throw f("E0325",`tensor \`${e}\` shape mismatch: list has ${n.elems.length} elements and shape ${he(s)} needs ${i}`,r,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,n){let s=e.op,r=n!==void 0&&S(n).kind==="Float";if(s==="&&"||s==="||"){let t=this.checkExpr(e.left,q);this.unify(q,t,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(t)}\` on the left`);let u=this.checkExpr(e.right,q);return this.unify(q,u,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(u)}\` on the right`),q}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let t=this.checkExpr(e.left,r?Y:void 0),u=this.checkExpr(e.right,r?Y:void 0),h=An(t),d=An(u);if(h||d){if(s==="%")throw f("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(h&&d){let $=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",F=this.staticShapeOf(e.left),C=this.staticShapeOf(e.right);if(F&&C&&!Un(F,C))throw f("E0325",`tensor \`${$}\` shape mismatch: ${he(F)} and ${he(C)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let E=this.unify(t,u,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,$),F?this.tensorShapes.set(e,F):C&&this.tensorShapes.set(e,C),E}if(s==="*"){if(h){let F=S(u);if(F.kind==="Float"||F.kind==="IntLit"){F.kind==="IntLit"&&this.unify(Y,u,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let C=this.staticShapeOf(e.left);return C&&this.tensorShapes.set(e,C),t}throw f("E0307",`\`*\` between a Tensor and \`${k(u)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let $=S(t);if($.kind==="Float"||$.kind==="IntLit"){$.kind==="IntLit"&&this.unify(Y,t,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let F=this.staticShapeOf(e.right);return F&&this.tensorShapes.set(e,F),u}throw f("E0307",`\`*\` between \`${k(t)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let b=h?"left":"right";throw f("E0307",`\`${s}\` is not defined between a Tensor and \`${k(h?u:t)}\` on the ${b}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(Y,t,e.left.pos),this.unify(Y,u,e.right.pos));let g=this.unify(t,u,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(t)}\` and the right side is \`${k(u)}\``),x=S(g);if(x.kind==="Param")throw f("E0307",`\`${s}\` is not available for the type parameter \`${x.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:g,pos:e.opPos}),s==="%"?O:g}let i=this.checkExpr(e.left),a=this.checkExpr(e.right,i),p=this.unify(i,a,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(i)}\` and the right side is \`${k(a)}\``);return this.constraints.push({kind:"binary",op:s,operand:p,pos:e.opPos}),q}checkConstraint(e){switch(e.kind){case"binary":{let n=S(e.operand);if(n.kind==="Error")return;let s=k(n),r=e.op;if(n.kind==="Param")throw f("E0307",`\`${r}\` is not available for the type parameter \`${n.name}\``,e.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||r==="+"&&n.kind==="String")return;let i=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw f("E0307",`\`${r}\` is not defined for \`${s}\``,e.pos,r.length,i)}if(r==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw f("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw f("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="List"||n.kind==="Map"||n.kind==="Set"||n.kind==="Tuple")return;throw f("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${s}\``,e.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=S(e.operand);if(n.kind==="Param")throw f("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw f("E0307",`unary \`-\` is not defined for \`${k(n)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let n=S(e.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${k(n)}\``;throw f("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool, String and printable tuples")}case"len":{let n=S(e.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):f("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${k(n)}\``,e.pos,3)}case"str":{let n=S(e.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;throw n.kind==="Param"?f("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):f("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${k(n)}\``,e.pos,3)}case"int":{let n=S(e.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):f("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${k(n)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=S(e.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):f("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${k(n)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=S(e.list);if(n.kind==="List"){this.unify(n.elem,e.value,e.pos,`the list contains \`${k(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(n)}\``,e.pos,1)}case"varUnit":{if(S(e.type).kind==="Unit")throw f("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=S(e.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!St(e.sig.decl.body))throw f("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${k(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot access field \`${e.field}\` on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot access field \`${e.field}\` on a value of type \`${k(n)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot assign to a field: \`${k(n)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${k(s)}\``);return}case"indexRead":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0323",`cannot index into a value of the type parameter \`${n.name}\``,e.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw f("E0323",`only a \`List\` can be indexed, found \`${k(n)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,n.elem,e.pos);return}case"callReturn":{let n=Z(e.sig.returnType,e.map);this.unify(e.result,n,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let r=this.program.items[0];throw f("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw f("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw f("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let n=S(e.returnType);n.kind==="Var"&&(n.instance=ee);let s=S(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw f("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${k(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function St(c){for(let e of c.stmts)if(Jn(e))return!0;return!1}function Jn(c){return c.kind==="return"?!0:c.kind==="if"&&c.else?"stmts"in c.else?St(c.then)&&St(c.else):St(c.then)&&Jn(c.else):!1}function An(c){let e=S(c);return e.kind==="Struct"&&Ln(e.name)}function Un(c,e){if(c.length!==e.length)return!1;for(let n=0;n<c.length;n++)if(c[n]!==e[n])return!1;return!0}function he(c){return"["+c.join(", ")+"]"}function Dt(c){let e=1;for(let n of c)e*=n;return e}function Hn(c){return c.startsWith("List<")}function te(c){return!c.startsWith("List<")||!c.endsWith(">")?null:c.slice(5,-1)}function Is(c){let e=[],n=0,s=0;for(let r=0;r<c.length;r++){let i=c[r];i==="<"||i==="("?n++:i===">"||i===")"?n--:i===","&&n===0&&(e.push(c.slice(s,r)),s=r+1)}return e.push(c.slice(s)),e}function fe(c){return c.startsWith("Map<")&&c.endsWith(">")}function _e(c){return c.startsWith("Set<")&&c.endsWith(">")}function Pe(c){if(!fe(c))return null;let e=Is(c.slice(4,-1));return e.length!==2?null:{key:e[0],value:e[1]}}function it(c){return _e(c)?c.slice(4,-1):null}function Wn(c){return c==="Int"?0:c==="Float"?1:c==="String"?2:3}function Te(c){return c.startsWith("fn(")}function He(c){if(!Te(c))throw new Error(`internal error: ${c} is not a function type`);let e=(p,t)=>{let u=[],h=0,d=0;for(let g=0;g<p.length;g++){let x=p[g];x==="("||x==="<"?h++:x===")"||x===">"?h--:h===0&&p.startsWith(t,g)&&(u.push(p.slice(d,g)),g+=t.length-1,d=g+1)}return u.push(p.slice(d)),u},n=0,s=-1;for(let p=3;p<c.length;p++){let t=c[p];if(t==="("||t==="<")n++;else if(t===")"||t===">"){if(t===">"&&c[p-1]==="-")continue;if(t===")"&&n===0){s=p;break}n>0&&n--}}if(s<0||!c.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${c}`);let r=c.slice(3,s),i=r===""?[]:e(r,",").map(p=>p.trim()),a=c.slice(s+3).trim();return{params:i,ret:a}}function B(c){switch(c.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return c.type;case"call":return c.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return c.type;case"push":case"list_set":return"Unit"}}var m=127,_=126,ge=124,pe=16,z=8,We=16,Re=512,Ss={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",byte_at:"str_byte_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},Gt={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[_]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,_],results:[m]},str_byte_at:{params:[m,_],results:[_]},from_codepoint:{params:[_],results:[m]},str_slice:{params:[m,_,_],results:[m]},list_index_of:{params:[m,_,m],results:[_]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[ge,ge],results:[ge]},round_f64:{params:[ge],results:[ge]},random_f64:{params:[_],results:[ge]},web_on_closure:{params:[_,m,m,m],results:[]},web_fetch:{params:[m,_,m,m],results:[]},web_set_timeout:{params:[_,m],results:[_]},web_set_interval:{params:[_,m],results:[_]},web_clear_timeout:{params:[_],results:[]},web_clear_interval:{params:[_],results:[]},web_paste_text:{params:[m],results:[]},io_args:{params:[],results:[m]}},Ls={Int:{name:"print_i64",params:[_],results:[]},Float:{name:"print_f64",params:[ge],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},re=class{constructor(){N(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}f64(e){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,e,!0);let s=new Uint8Array(n);for(let r of s)this.byte(r)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let n=new TextEncoder().encode(e);this.uleb(n.length);for(let s of n)this.byte(s)}vec(e){this.uleb(e.length);for(let n of e)this.raw(n)}},H=class{constructor(){N(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},Lt=["alloc","free_raw","retain","drop_string","str_hash","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function A(c,e){let n=[],s=0;for(;s<c.length;){let a=c[s],p=1;for(;s+p<c.length&&c[s+p]===a;)p++;let t=new re;t.uleb(p),t.byte(a),n.push(t.bytes),s+=p}let r=new re;r.vec(n),r.raw(e.b),r.byte(11);let i=new re;return i.uleb(r.bytes.length),i.raw(r.bytes),i.bytes}function $s(c,e,n,s,r,i,a=!1){let p=[];{let t=new H;t.lget(0),t.i32(pe+7),t.op(106),t.i32(-8),t.op(113),t.lset(1),t.gget(2),t.lget(1),t.op(106),t.gset(2),a&&(t.gget(4),t.i64(1n),t.op(124),t.gset(4),t.gget(5),t.lget(1),t.op(173),t.op(124),t.gset(5)),t.lget(1),t.i32(3),t.op(118),t.lset(2),t.lget(2),t.i32(Re-1),t.op(75),t.ifVoid(),t.i32(Re-1),t.lset(2),t.end(),t.lget(2),t.lset(7),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(7),t.i32(Re),t.op(79),t.brIf(1),t.i32(We),t.lget(7),t.i32(2),t.op(116),t.op(106),t.load32(0),t.lset(8),t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(8),t.op(69),t.brIf(1),t.lget(8),t.load32(4),t.lget(1),t.op(79),t.ifVoid(),t.lget(8),t.lset(4),t.lget(3),t.op(69),t.ifVoid(),t.i32(We),t.lget(7),t.i32(2),t.op(116),t.op(106),t.lget(8),t.load32(12),t.store32(0),t.elseOp(),t.lget(3),t.lget(8),t.load32(12),t.store32(12),t.end(),t.br(4),t.end(),t.lget(8),t.lset(3),t.lget(8),t.load32(12),t.lset(8),t.br(0),t.end(),t.end(),t.lget(7),t.i32(1),t.op(106),t.lset(7),t.br(0),t.end(),t.end(),t.lget(4),t.op(69),t.ifVoid(),t.gget(0),t.lset(4),t.lget(4),t.lget(1),t.op(106),t.gset(0),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(75),t.ifVoid(),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(107),t.i32(65535),t.op(106),t.i32(16),t.op(118),t.op(64,0),t.op(26),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(0),t.store32(12),t.lget(4),t.i32(pe),t.op(106),t.op(15),t.end(),t.lget(4),t.load32(4),t.lget(1),t.op(107),t.lset(5),t.lget(5),t.i32(32),t.op(79),t.ifVoid(),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.lget(1),t.op(106),t.lset(6),t.lget(6),t.lget(5),t.store32(4),t.lget(6),t.i32(-1),t.store32(8),t.lget(5),t.i32(3),t.op(118),t.lset(7),t.lget(7),t.i32(Re-1),t.op(75),t.ifVoid(),t.i32(Re-1),t.lset(7),t.end(),t.lget(6),t.i32(We),t.lget(7),t.i32(2),t.op(116),t.op(106),t.load32(0),t.store32(12),t.i32(We),t.lget(7),t.i32(2),t.op(116),t.op(106),t.lget(6),t.store32(0),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(0),t.store32(12),t.lget(4),t.i32(pe),t.op(106),p.push(A([m,m,m,m,m,m,m,m],t))}{let t=new H;t.lget(0),t.i32(pe),t.op(107),t.lset(1),t.lget(1),t.i32(-1),t.store32(8),t.lget(1),t.load32(4),t.i32(3),t.op(118),t.lset(2),t.lget(2),t.i32(Re-1),t.op(75),t.ifVoid(),t.i32(Re-1),t.lset(2),t.end(),t.lget(1),t.i32(We),t.lget(2),t.i32(2),t.op(116),t.op(106),t.load32(0),t.store32(12),t.i32(We),t.lget(2),t.i32(2),t.op(116),t.op(106),t.lget(1),t.store32(0),p.push(A([m,m],t))}{let t=new H;t.lget(0),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.i32(pe),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.lget(0),t.op(15),t.end(),t.lget(0),t.i32(pe),t.op(107),t.lget(1),t.i32(1),t.op(106),t.store32(0),t.lget(0),p.push(A([m],t))}{let t=new H;t.lget(0),t.op(69),t.ifVoid(),t.op(15),t.end(),t.lget(0),t.i32(pe),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.op(15),t.end(),t.lget(1),t.i32(1),t.op(107),t.lset(1),t.lget(0),t.i32(pe),t.op(107),t.lget(1),t.store32(0),t.lget(1),t.op(69),t.ifVoid(),t.lget(0),t.call(c.free_raw),t.end(),p.push(A([m,m],t))}{let t=new H;t.lget(0),t.load32(0),t.op(173),t.lset(2),t.i64(0x14650fb0739d0383n),t.lset(3),t.i64(0n),t.lset(1),t.blockVoid(),t.loopVoid(),t.lget(1),t.lget(2),t.op(89),t.brIf(1),t.lget(3),t.lget(0),t.i32(4),t.op(106),t.lget(1),t.op(167),t.op(106),t.load8u(0),t.op(173),t.op(133),t.i64(0x100000001b3n),t.op(126),t.lset(3),t.lget(1),t.i64(1n),t.op(124),t.lset(1),t.br(0),t.end(),t.end(),t.lget(3),p.push(A([_,_,_],t))}{let t=new H;t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(3),t.op(106),t.lget(1),t.lget(3),t.op(106),t.load8u(0),t.store8(0),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),p.push(A([m],t))}{let t=new H;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(106),t.lset(5),a&&(t.gget(7),t.lget(5),t.op(173),t.op(124),t.gset(7)),t.lget(5),t.i32(5),t.op(106),t.call(c.alloc),t.lset(4),t.lget(4),t.i32(-8),t.op(106),t.i32(1),t.store32(0),t.lget(4),t.lget(5),t.store32(0),t.lget(4),t.i32(4),t.op(106),t.lget(0),t.i32(4),t.op(106),t.lget(2),t.call(c.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(2),t.op(106),t.lget(1),t.i32(4),t.op(106),t.lget(3),t.call(c.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),p.push(A([m,m,m,m],t))}{let t=new H;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(4),t.op(106),t.load8u(4),t.lget(1),t.lget(4),t.op(106),t.load8u(4),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(4),t.i32(1),t.op(106),t.lset(4),t.br(0),t.end(),t.end(),t.i32(1),p.push(A([m,m,m],t))}{let t=new H;t.lget(0),t.i64(0n),t.op(83),t.lset(1),t.lget(1),t.ifResult(_),t.i64(0n),t.lget(0),t.op(125),t.op(5),t.lget(0),t.end(),t.lset(2),t.i32(1),t.lset(3),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(7),t.i64(10n),t.op(90),t.op(69),t.brIf(1),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),t.lget(3),t.lget(1),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(c.alloc),t.lset(4),t.lget(4),t.i32(-8),t.op(106),t.i32(1),t.store32(0),t.lget(4),t.lget(5),t.store32(0),t.lget(5),t.i32(3),t.op(106),t.lset(6),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(6),t.op(106),t.lget(7),t.i64(10n),t.op(130),t.op(167),t.i32(48),t.op(106),t.store8(0),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(6),t.i32(1),t.op(107),t.lset(6),t.lget(7),t.op(80),t.op(69),t.brIf(0),t.end(),t.end(),t.lget(1),t.ifVoid(),t.lget(4),t.i32(4),t.op(106),t.i32(45),t.store8(0),t.end(),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),p.push(A([m,_,m,m,m,m,_],t))}{let t=new H;t.lget(0),t.ifResult(m),t.i32(e),t.op(5),t.i32(n),t.end(),p.push(A([],t))}{let t=new H;t.i32(24),t.call(c.alloc),t.lset(1),t.lget(1),t.i32(-8),t.op(106),t.lget(0),t.store32(0),t.lget(1),t.i64(0n),t.store64(0),t.lget(1),t.i64(0n),t.store64(8),t.lget(1),t.i32(0),t.store32(16),t.lget(1),p.push(A([m],t))}{let t=new H;t.lget(0),t.load64(0),t.lset(2),t.lget(0),t.load64(8),t.lset(3),t.lget(2),t.lget(3),t.op(81),t.ifVoid(),t.lget(3),t.i64(0n),t.op(81),t.ifResult(_),t.i64(4n),t.elseOp(),t.lget(3),t.i64(2n),t.op(126),t.end(),t.lset(4),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.call(c.alloc),t.lset(5),t.lget(2),t.i64(0n),t.op(85),t.ifVoid(),t.lget(5),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.call(c.memcpy),t.end(),t.lget(0),t.load32(16),t.op(69),t.op(69),t.ifVoid(),t.lget(0),t.load32(16),t.call(c.free_raw),t.end(),t.lget(0),t.lget(5),t.store32(16),t.lget(0),t.lget(4),t.store64(8),t.end(),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.lget(2),t.i64(1n),t.op(124),t.store64(0),p.push(A([_,_,_,m],t))}{let t=new H;t.lget(0),t.load64(0),p.push(A([],t))}{let t=new H;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(1),t.lget(0),t.load64(0),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),p.push(A([],t))}{let t=new H;t.lget(0),t.load64(0),t.op(80),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load32(16),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),p.push(A([],t))}{let t=new H;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(85),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.i64(0n),t.call(c.list_push),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(1),t.lget(4),t.op(83),t.op(69),t.brIf(1),t.lget(0),t.load32(16),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(5),t.i32(8),t.op(107),t.load64(0),t.store64(0),t.lget(4),t.i64(1n),t.op(125),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(2),t.store64(0),p.push(A([_,_,m],t))}{let t=new H;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(4),t.lget(4),t.load64(0),t.lset(2),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.i32(0),t.op(75),t.ifVoid(),t.lget(4),t.lget(4),t.i32(8),t.op(106),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.call(c.memcpy),t.end(),t.lget(0),t.lget(3),t.i64(1n),t.op(125),t.store64(0),t.lget(2),p.push(A([_,_,m],t))}{let t=new H;Dn(t),t.lget(0),t.lget(0),t.load32(z),t.op(17),t.uleb(s),t.uleb(0),t.lget(0),t.call(c.free_raw),p.push(A([m],t))}{let t=new H;t.i32(96),t.call(c.alloc),t.lset(4);for(let u of[0,8,16,24,32,40,48,56,64,72,80,88])t.lget(4),t.i64(0n),t.store64(u);t.lget(4),t.i32(-8),t.op(106),t.lget(3),t.store32(0),t.lget(4),t.lget(0),t.store64(48),t.lget(4),t.lget(1),t.store32(80),t.lget(4),t.lget(2),t.store32(84),t.lget(4),p.push(A([m],t))}{let t=new H;t.lget(0),t.load64(48),t.i64(3n),t.op(81),t.ifVoid(),t.lget(1),t.op(167),t.lget(0),t.load32(80),t.op(17),t.uleb(r),t.uleb(0),t.op(15),t.end(),t.lget(0),t.load64(48),t.i64(2n),t.op(81),t.ifVoid(),t.lget(1),t.op(167),t.load32(0),t.op(173),t.lset(5),t.i64(0x14650fb0739d0383n),t.lset(2),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),a&&(t.gget(9),t.i64(1n),t.op(124),t.gset(9)),t.lget(4),t.lget(5),t.op(89),t.brIf(1),t.lget(2),t.lget(1),t.op(167),t.i32(4),t.op(106),t.lget(4),t.op(167),t.op(106),t.load8u(0),t.op(173),t.op(133),t.i64(0x100000001b3n),t.op(126),t.lset(2),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(2),t.op(15),t.end(),t.lget(1),t.lset(2),t.lget(0),t.load64(48),t.i64(1n),t.op(81),t.ifVoid(),t.lget(2),t.i64(-9223372036854775808n),t.op(81),t.ifVoid(),t.i64(0n),t.lset(2),t.end(),t.end(),t.lget(2),t.lget(2),t.i64(30n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0xbf58476d1ce4e5b9n),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(27n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0x94d049bb133111ebn),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(31n),t.op(136),t.op(133),t.lset(2),t.lget(2),p.push(A([_,_,_,_],t))}{let t=new H;a&&(t.gget(10),t.i64(1n),t.op(124),t.gset(10));let u=(h,d)=>{t.lget(0),t.load64(16),t.op(167),t.lget(h),d&&(t.i64(1n),t.op(125)),t.i64(8n),t.op(126),t.op(167),t.op(106)};t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(2),t.lget(0),t.lget(1),t.call(c.map_hash),t.lget(2),t.op(131),t.lset(3),t.blockVoid(),t.loopVoid(),a&&(t.gget(8),t.i64(1n),t.op(124),t.gset(8)),t.lget(0),t.load64(32),t.op(167),t.lget(3),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(173),t.lset(4),t.lget(4),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(48),t.i64(3n),t.op(81),t.ifResult(m),u(4,!0),t.load64(0),t.op(167),t.lget(1),t.op(167),t.lget(0),t.load32(84),t.op(17),t.uleb(i),t.uleb(0),t.elseOp(),t.lget(0),t.load64(48),t.i64(2n),t.op(81),t.ifResult(m),u(4,!0),t.load64(0),t.op(167),t.lget(1),t.op(167),t.call(c.eq),t.elseOp(),t.lget(0),t.load64(48),t.i64(1n),t.op(81),t.ifResult(m),u(4,!0),t.loadF64(0),t.lget(1),t.op(191),t.op(97),t.elseOp(),u(4,!0),t.load64(0),t.lget(1),t.op(81),t.end(),t.end(),t.end(),t.ifVoid(),t.lget(4),t.op(167),t.op(15),t.end(),t.lget(3),t.i64(1n),t.op(124),t.lget(2),t.op(131),t.lset(3),t.br(0),t.end(),t.end(),t.i32(0),p.push(A([_,_,_],t))}{let t=new H;t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.lget(0),t.load64(0),t.i64(1n),t.op(124),t.lget(0),t.load64(40),t.i64(3n),t.op(126),t.i64(4n),t.op(127),t.op(85),t.op(114),t.ifVoid(),t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifResult(_),t.i64(8n),t.elseOp(),t.lget(0),t.load64(40),t.i64(2n),t.op(126),t.end(),t.lset(1),t.lget(1),t.i64(4n),t.op(126),t.op(167),t.call(c.alloc),t.lset(2),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(1),t.op(89),t.brIf(1),t.lget(2),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(1),t.i64(1n),t.op(125),t.lset(9),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(c.map_hash),t.lget(9),t.op(131),t.lset(8),t.blockVoid(),t.loopVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(8),t.i64(1n),t.op(124),t.lget(9),t.op(131),t.lset(8),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load64(32),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(3),t.call(c.free_raw),t.end(),t.lget(0),t.lget(2),t.op(173),t.store64(32),t.lget(0),t.lget(1),t.store64(40),a&&(t.lget(1),t.gget(11),t.op(85),t.ifVoid(),t.lget(1),t.gset(11),t.end()),t.end(),t.lget(0),t.load64(0),t.lget(0),t.load64(8),t.op(81),t.ifVoid(),t.lget(0),t.load64(8),t.i64(0n),t.op(81),t.ifResult(_),t.i64(4n),t.elseOp(),t.lget(0),t.load64(8),t.i64(2n),t.op(126),t.end(),t.lset(5),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(c.alloc),t.lset(6),t.lget(0),t.load64(16),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(6),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(c.memcpy),t.lget(3),t.call(c.free_raw),t.end(),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(c.alloc),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(7),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(c.memcpy),t.lget(3),t.call(c.free_raw),t.end(),t.lget(0),t.lget(6),t.op(173),t.store64(16),t.lget(0),t.lget(7),t.op(173),t.store64(24),t.lget(0),t.lget(5),t.store64(8),t.end(),p.push(A([_,m,m,_,_,m,m,_,_],t))}{let t=new H;t.lget(0),t.call(c.map_grow),t.lget(0),t.lget(1),t.call(c.map_find),t.lset(4),t.lget(4),t.ifVoid(),t.lget(4),t.op(173),t.i64(1n),t.op(125),t.lset(5),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(8),t.lget(0),t.lget(8),t.store64(64),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.i32(1),t.op(15),t.elseOp(),t.lget(0),t.load64(0),t.lset(5),t.lget(0),t.load64(16),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.lget(0),t.lget(5),t.i64(1n),t.op(124),t.store64(0),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(7),t.lget(0),t.lget(1),t.call(c.map_hash),t.lget(7),t.op(131),t.lset(6),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(5),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(6),t.i64(1n),t.op(124),t.lget(7),t.op(131),t.lset(6),t.br(1),t.end(),t.end(),t.end(),t.i32(0),t.op(15),t.end(),t.i32(0),p.push(A([_,m,_,_,_,_],t))}{let t=new H;t.lget(0),t.lget(1),t.call(c.map_find),t.lset(2),t.lget(2),t.ifVoid(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(4),t.lget(0),t.lget(4),t.store64(72),t.i32(1),t.op(15),t.end(),t.i32(0),p.push(A([m,_,_],t))}{let t=new H;t.lget(0),t.lget(1),t.call(c.map_find),t.lset(2),t.lget(2),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(16),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(56),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(64),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.i64(1n),t.op(124),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load64(40),t.lset(8),t.lget(8),t.i64(0n),t.op(85),t.ifVoid(),t.lget(8),t.i64(1n),t.op(125),t.lset(6),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(8),t.op(89),t.brIf(1),t.lget(0),t.load64(32),t.op(167),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(c.map_hash),t.lget(6),t.op(131),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(5),t.i64(1n),t.op(124),t.lget(6),t.op(131),t.lset(5),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.end(),t.i32(1),p.push(A([m,_,_,_,_,_,_],t))}{let t=new H;t.lget(0),t.load64(0),p.push(A([],t))}{let t=new H;t.i32(0),t.call(c.list_new),t.lset(3),t.lget(0),t.load64(0),t.lset(4),t.i64(0n),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(5),t.lget(4),t.op(89),t.brIf(1),t.lget(1),t.ifResult(_),t.lget(0),t.load64(24),t.elseOp(),t.lget(0),t.load64(16),t.end(),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(6),t.lget(2),t.ifVoid(),t.lget(6),t.i64(0n),t.op(82),t.ifVoid(),t.lget(6),t.op(167),t.call(c.retain),t.op(173),t.lset(6),t.end(),t.end(),t.lget(3),t.lget(6),t.call(c.list_push),t.lget(5),t.i64(1n),t.op(124),t.lset(5),t.br(0),t.end(),t.end(),t.lget(3),p.push(A([m,_,_,_],t))}return p}function me(c,e){return e.structs.some(n=>n.name===c)}function we(c,e){return e.enums.some(n=>n.name===c)}function ue(c,e){return c==="String"||c.startsWith("List<")||fe(c)||_e(c)||me(c,e)||we(c,e)||Te(c)}function at(c,e){switch(c){case"Int":return _;case"Float":return ge;case"Bool":return m;case"String":return m;case"Unit":return null;default:return ue(c,e)?m:null}}function Ie(c,e){return c.structs.find(n=>n.name===e)??null}function Ke(c,e){return c.enums.find(n=>n.name===e)??null}function qn(c,e){let n=Ie(c,e);if(!n)throw new Error(`internal error: unknown struct ${e}`);return Math.max(z,n.fields.length*z)}function mt(c,e,n){let s=Ie(c,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.findIndex(i=>i.name===n);if(r<0)throw new Error(`internal error: unknown field ${e}.${n}`);return r*z}function Vs(c,e,n){let s=Ie(c,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.find(i=>i.name===n);if(!r)throw new Error(`internal error: unknown field ${e}.${n}`);return r.type}function $t(c,e){let n=Ke(c,e);if(!n)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...n.variants.map(r=>r.fields.length));return z*(1+s)}function gt(c,e){if(c==="Int"||c==="Float"||c==="Bool"||c==="Unit"||c==="String")return null;if(c.startsWith("List<")){let n=te(c);return n===null?`the Wasm back end does not support the type \`${c}\``:gt(n,e)}if(fe(c)){let n=Pe(c);return n?gt(n.key,e)??gt(n.value,e):`the Wasm back end does not support the type \`${c}\``}if(_e(c)){let n=it(c);return n===null?`the Wasm back end does not support the type \`${c}\``:gt(n,e)}return me(c,e)||we(c,e)||Te(c)?null:`the Wasm back end does not support \`${c}\``}function Fs(c){let e=(i,a)=>{throw f("E0401",a,i,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(i,a)=>{let p=gt(i,c);p&&e(a,p)},s=i=>{switch(i.kind){case"string":case"int":case"float":case"bool":return;case"var":n(i.type,i.pos);return;case"call":n(i.type,i.pos);for(let a of i.args)s(a);return;case"closure":n(i.fnType,i.pos),n(i.type,i.pos);for(let a of i.captures)n(a.type,i.pos),s(a.value);return;case"call_fn":n(i.fnType,i.pos),n(i.type,i.pos),s(i.callee);for(let a of i.args)s(a);return;case"map":case"filter":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),i.kind==="map"&&n(i.outType,i.pos),s(i.list),s(i.fn);return;case"fold":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.accType,i.pos),n(i.type,i.pos),s(i.list),s(i.init),s(i.fn);return;case"print":n(i.argType,i.pos),s(i.arg);return;case"unary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.operand);return;case"binary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.left),s(i.right);return;case"builtin":n(i.type,i.pos);for(let a of i.argTypes)n(a,i.pos);for(let a of i.args)s(a);return;case"struct_lit":n(i.type,i.pos);for(let a of i.fields)n(a.type,i.pos),s(a.value);return;case"field":n(i.type,i.pos),s(i.base);return;case"variant":n(i.type,i.pos);for(let a of i.args)s(a);return;case"try":n(i.enumName,i.pos),n(i.type,i.pos),s(i.expr);return;case"match":n(i.scrutineeType,i.pos),n(i.type,i.pos),s(i.scrutinee);for(let a of i.arms){for(let p of a.bindings)n(p.type,i.pos);s(a.body)}return;case"list":n(i.type,i.pos),n(i.elemType,i.pos);for(let a of i.elems)s(a);return;case"index":n(i.baseType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),s(i.base),s(i.index);return;case"list_set":n(B(i.list),i.pos),n(i.elemType,i.pos),s(i.list),s(i.index),s(i.value);return;case"if_expr":n(i.type,i.pos),s(i.cond),s(i.thenExpr),s(i.elseExpr);return;case"push":n(B(i.list),i.pos),n(i.elemType,i.pos),s(i.list),s(i.value);return;case"collection":n(i.type,i.pos),n(i.keyType,i.pos),n(i.valueType,i.pos),i.base&&s(i.base);for(let a of i.args)s(a);return;case"web":n(i.type,i.pos);for(let a of i.args)s(a);return;case"io":if(i.op==="args"){n(i.type,i.pos);for(let a of i.args)s(a);return}throw f("E0401","the `io` module works only in native builds",i.pos,1,"build or run this program with the default native target (std/io reads files, stdin and environment variables; the Wasm backend supports only io::args)")}},r=i=>{for(let a of i.stmts)switch(a.kind){case"let":n(a.type,a.pos),s(a.init);break;case"assign":n(a.type,a.pos),s(a.value);break;case"field_assign":n(a.fieldType,a.pos),s(a.target),s(a.value);break;case"if":s(a.cond),r(a.then),a.else&&r(a.else);break;case"while":s(a.cond),r(a.body);break;case"for":n(B(a.iterable),a.pos),s(a.iterable),r(a.body);break;case"return":n(a.valueType,a.pos),a.value&&s(a.value);break;case"expr":s(a.expr);break;default:break}};for(let i of c.functions){n(i.returnType,i.pos);for(let a of i.params)n(a.type,i.pos);r(i.body)}}var Xt=class{constructor(e,n){N(this,"fn");N(this,"w",new re);N(this,"locals",[]);N(this,"paramCount");N(this,"scopes",[]);N(this,"scopeVars",[]);N(this,"labels",[]);N(this,"ctx");N(this,"mod");this.fn=e;let r=(e.captures?.length??0)>0?1:0;this.paramCount=r+e.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let i=0;i<e.params.length;i++)this.scopes[0].set(e.params[i].name,r+i);if(e.captures)for(let i=0;i<e.captures.length;i++){let a=e.captures[i],p=this.declareTemp(a.type);this.getLocal(0);let t=z*(2+i);a.type==="Int"?this.w.load64(t):a.type==="Float"?this.w.loadF64(t):this.w.load32(t),this.setLocal(p),this.scopes[0].set(a.name,p)}}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let n=at(e,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(e,n){let s=at(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,r),r}bindVar(e,n){let s=this.bind(e,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}i32(e){this.op(65),this.w.sleb(BigInt(e),32)}i64(e){this.op(66),this.w.sleb(e,64)}brIf(e){this.op(13),this.w.uleb(e)}br(e){this.op(12),this.w.uleb(e)}ifResult(e){this.op(4,e)}elseOp(){this.op(5)}isHeap(e){return ue(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(me(e,this.mod)||we(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let n=e.length-1;n>=0;n--){let s=e[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let n=this.scopeVars.length-1;n>=e;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let n of e.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=B(e.base);this.w.load32(mt(this.mod,n,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}stampKind(e,n){n&&(this.getLocal(e),this.op(65),this.w.sleb(-8n,32),this.op(106),this.op(65),this.w.sleb(BigInt(n),32),this.w.store32(0))}gcMaybe(){this.op(16),this.w.uleb(this.ctx.gcMaybeIndex())}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let n=B(e.base),s=mt(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=B(e.base),s=mt(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,n,s=!0){s&&(this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end()),this.getLocal(e),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let n=this.bindVar(e.name,e.type);this.setLocal(n);return}case"assign":{let n=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.type),this.getLocal(s),this.setLocal(n)}else this.expr(e.value),this.setLocal(n);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let n=this.declareTemp(e.fieldType);this.setLocal(n),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.gcMaybe(),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,B(e.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.gcMaybe(),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let i=e.varType;this.isHeap(i)?(this.w.load32(0),this.cloneTop(i)):this.emitLoadAt(i);let a=this.bindVar(e.varName,e.varType);this.setLocal(a);for(let p of e.body.stmts)this.stmt(p);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let n=this.declareTemp(e.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(e.expr),B(e.expr)!=="Unit"&&(this.isHeap(B(e.expr))?this.dropTop(B(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let n=e.op;if(n==="&&"){this.expr(e.left),this.op(4,m),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(e.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(e.right);let i=this.declareTemp("String");if(this.setLocal(i),this.getLocal(r),this.getLocal(i),n==="+"){this.callHelper("concat");let a=this.declareTemp("String");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let a=this.declareTemp("Bool");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[n]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[n]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(e){this.expr(e.scrutinee);let n=this.declareTemp(e.scrutineeType);this.setLocal(n);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let r of e.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let a=0;a<r.bindings.length;a++){let p=r.bindings[a];if(p.name==="_")continue;this.getLocal(n);let t=z*(1+a);this.isHeap(p.type)?(this.w.load32(t),this.cloneTop(p.type)):(t!==0&&(this.op(65),this.w.sleb(BigInt(t),32),this.op(106)),this.emitLoadAt(p.type));let u=this.bindVar(p.name,p.type);this.setLocal(u)}let i=B(r.body);this.expr(r.body),s===null?(i!=="Unit"&&(this.isHeap(i)?this.dropTop(i):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(e){let n=e.name,s=e.args,r=e.argTypes,i=h=>{this.expr(s[h]);let d=this.declareTemp("String");return this.setLocal(d),d},a=h=>{this.expr(s[h]);let d=this.declareTemp("Int");return this.setLocal(d),d},p=h=>{this.expr(s[h]);let d=this.declareTemp("Float");return this.setLocal(d),d},t=h=>{this.getLocal(h),this.dropTop("String")},u=(h,d)=>{let g=[];for(let b=0;b<d;b++)g.push(i(b));for(let b of g)this.getLocal(b);this.callImport(h);let x=this.declareTemp(e.type);this.setLocal(x);for(let b=g.length-1;b>=0;b--)t(g[b]);this.getLocal(x)};if(n==="split")return u("str_split",2),!0;if(n==="join"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=i(1);this.getLocal(h),this.getLocal(d),this.callImport("str_join");let g=this.declareTemp("String");return this.setLocal(g),t(d),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="trim"||n==="upper"||n==="lower")return u(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return u("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let h=i(0),d=i(1);this.getLocal(h),this.getLocal(d),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let g=this.declareTemp("Bool");return this.setLocal(g),t(d),t(h),this.getLocal(g),!0}if(n==="parse_int"||n==="parse_float"){let h=n==="parse_int",d=i(0);this.getLocal(d),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g);let x=e.type;this.op(65),this.w.sleb(BigInt($t(this.mod,x)),32),this.callHelper("alloc");let b=this.declareTemp(x);return this.setLocal(b),this.stampKind(b,this.ctx.typeKind(x)),this.getLocal(b),this.getLocal(g),this.op(69),this.w.store32(0),this.getLocal(g),this.ifVoid(),this.getLocal(b),this.i32(z),this.op(106),this.getLocal(d),this.callImport(h?"parse_i64":"parse_f64"),h?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(b),this.i32(z),this.op(106),this.i32(this.ctx.literalPtr(h?"invalid integer":"invalid float")),this.w.store32(0),this.end(),t(d),this.getLocal(b),!0}if(n==="parse_int_or"||n==="parse_float_or"){let h=n==="parse_int_or",d=i(0);this.getLocal(d),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g),this.getLocal(g),this.ifResult(h?_:ge),this.getLocal(d),this.callImport(h?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let x=this.declareTemp(h?"Int":"Float");return this.setLocal(x),t(d),this.getLocal(x),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let h=i(0),d=a(1);this.getLocal(h),this.getLocal(d),this.callImport("str_char_at");let g=this.declareTemp("String");return this.setLocal(g),t(h),this.getLocal(g),!0}if(n==="byte_at"){let h=i(0),d=a(1);this.getLocal(h),this.getLocal(d),this.callImport("str_byte_at");let g=this.declareTemp("Int");return this.setLocal(g),t(h),this.getLocal(g),!0}if(n==="contains"||n==="index_of"){if(r[0]==="String"){let L=i(0),$=i(1);this.getLocal(L),this.getLocal($),this.callImport(n==="contains"?"str_contains":"str_index_of");let F=n==="contains"?"Bool":"Int",C=this.declareTemp(F);return this.setLocal(C),t($),t(L),this.getLocal(C),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]);this.expr(s[1]);let g=this.declareTemp(d);this.setLocal(g),this.getLocal(h),this.getLocal(g),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173);let x=d==="Int"||d==="IntLit"?0:d==="Float"?1:d==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(x),32),this.callImport("list_index_of");let b=this.declareTemp("Int");return this.setLocal(b),this.isHeap(d)&&(this.getLocal(g),this.dropTop(d)),this.getLocal(h),this.dropTop(r[0]),n==="index_of"?(this.getLocal(b),!0):(this.getLocal(b),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(r[0]==="String"){let F=i(0),C=a(1),E=a(2);this.getLocal(F),this.getLocal(C),this.getLocal(E),this.callImport("str_slice");let w=this.declareTemp("String");return this.setLocal(w),t(F),this.getLocal(w),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]),g=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.expr(s[1]),this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.expr(s[2]),this.setLocal(x),this.getLocal(g),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(g),this.end(),this.getLocal(x),this.getLocal(h),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(h),this.callHelper("list_len"),this.setLocal(x),this.end(),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let b=this.declareTemp(r[0]);this.setLocal(b);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(g),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(x),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,L,d);return this.emitPushListElem(b,$,d),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(b),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]);if(n==="pop")this.getLocal(h),this.callHelper("list_pop");else{let x=a(1);if(n==="remove_at")this.getLocal(h),this.getLocal(x),this.callHelper("list_remove");else{this.expr(s[2]);let b=this.declareTemp(d);return this.setLocal(b),this.getLocal(h),this.getLocal(x),this.getLocal(b),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173),this.callHelper("list_insert"),this.getLocal(h),this.dropTop(r[0]),!0}}d==="Float"?this.op(191):(d==="Bool"||this.isHeap(d))&&this.op(167);let g=this.declareTemp(d);return this.setLocal(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="reverse"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let g=this.declareTemp(r[0]);this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(h),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(x),this.blockVoid(),this.loopVoid(),this.getLocal(x),this.i64(0n),this.op(83),this.brIf(1);let b=this.emitLoadListElem(h,x,d);return this.emitPushListElem(g,b,d),this.getLocal(x),this.i64(1n),this.op(125),this.setLocal(x),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="sort"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]),g=d==="Int"||d==="IntLit"?0:d==="Float"?1:2;this.getLocal(h),this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_sort");let x=this.declareTemp(r[0]);return this.setLocal(x),this.getLocal(h),this.dropTop(r[0]),this.getLocal(x),!0}if(n==="find"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]);this.expr(s[1]);let g=r[1],x=this.declareTemp(g);this.setLocal(x);let b=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(-1n),this.setLocal(b);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(0n),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,L,d);this.callClosure(x,g,[{idx:$,type:d}]);let F=this.declareTemp("Bool");return this.setLocal(F),this.isHeap(d)&&(this.getLocal($),this.dropTop(d)),this.getLocal(F),this.ifVoid(),this.getLocal(L),this.setLocal(b),this.br(2),this.end(),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(b),!0}if(n==="sort_by"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=te(r[0]);this.expr(s[1]);let g=r[1],x=this.declareTemp(g);this.setLocal(x),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let b=this.declareTemp(r[0]);this.setLocal(b);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(0n),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,L,d);this.emitPushListElem(b,$,d),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end();let F=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(b),this.callHelper("list_len"),this.setLocal(F);let C=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let E=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let w=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let v=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let M=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let V=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let G=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let W=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let J=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let R=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let Q=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let Ce=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let ve=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let se=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let kt=this.declareTemp("Bool"),Se=ve,Le=se;d==="Float"?(Se=this.declareTemp("Float"),Le=this.declareTemp("Float")):(d==="Bool"||this.isHeap(d))&&(Se=this.declareTemp(d),Le=this.declareTemp(d));let Me=(X,ce,_t)=>{this.getLocal(_t),this.getLocal(ce),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(Ce),this.getLocal(Ce),this.getLocal(X),this.w.load64(0),this.w.store64(0)},Oe=(X,ce)=>{this.getLocal(C),this.getLocal(X),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(ce)};return this.getLocal(F),this.i64(1n),this.op(85),this.ifVoid(),this.getLocal(b),this.w.load32(16),this.setLocal(C),this.getLocal(F),this.i64(8n),this.op(126),this.op(167),this.callHelper("alloc"),this.setLocal(E),this.i64(1n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(F),this.op(89),this.brIf(1),this.i64(0n),this.setLocal(v),this.blockVoid(),this.loopVoid(),this.getLocal(v),this.getLocal(F),this.op(89),this.brIf(1),this.getLocal(v),this.getLocal(w),this.op(124),this.setLocal(M),this.getLocal(M),this.getLocal(F),this.op(85),this.ifVoid(),this.getLocal(F),this.setLocal(M),this.end(),this.getLocal(v),this.getLocal(w),this.getLocal(w),this.op(124),this.op(124),this.setLocal(V),this.getLocal(V),this.getLocal(F),this.op(85),this.ifVoid(),this.getLocal(F),this.setLocal(V),this.end(),this.getLocal(v),this.setLocal(G),this.getLocal(M),this.setLocal(W),this.getLocal(v),this.setLocal(J),this.blockVoid(),this.loopVoid(),this.getLocal(G),this.getLocal(M),this.op(89),this.brIf(1),this.getLocal(W),this.getLocal(V),this.op(89),this.brIf(1),Oe(G,R),Oe(W,Q),this.getLocal(R),this.w.load64(0),this.setLocal(ve),this.getLocal(Q),this.w.load64(0),this.setLocal(se),d==="Float"?(this.getLocal(ve),this.op(191),this.setLocal(Se),this.getLocal(se),this.op(191),this.setLocal(Le)):d==="Bool"||this.isHeap(d)?(this.getLocal(ve),this.op(167),this.setLocal(Se),this.getLocal(se),this.op(167),this.setLocal(Le)):(this.getLocal(ve),this.setLocal(Se),this.getLocal(se),this.setLocal(Le)),this.callClosure(x,g,[{idx:Le,type:d},{idx:Se,type:d}]),this.setLocal(kt),this.getLocal(kt),this.ifVoid(),Me(Q,J,E),this.getLocal(W),this.i64(1n),this.op(124),this.setLocal(W),this.elseOp(),Me(R,J,E),this.getLocal(G),this.i64(1n),this.op(124),this.setLocal(G),this.end(),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(G),this.getLocal(M),this.op(89),this.brIf(1),Oe(G,R),Me(R,J,E),this.getLocal(G),this.i64(1n),this.op(124),this.setLocal(G),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(W),this.getLocal(V),this.op(89),this.brIf(1),Oe(W,Q),Me(Q,J,E),this.getLocal(W),this.i64(1n),this.op(124),this.setLocal(W),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.getLocal(v),this.getLocal(w),this.getLocal(w),this.op(124),this.op(124),this.setLocal(v),this.br(0),this.end(),this.end(),this.getLocal(C),this.getLocal(E),this.getLocal(F),this.i64(8n),this.op(126),this.op(167),this.callHelper("memcpy"),this.getLocal(w),this.i64(2n),this.op(126),this.setLocal(w),this.br(0),this.end(),this.end(),this.getLocal(E),this.callHelper("free_raw"),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(b),!0}if(n==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let h=this.declareTemp("Int");this.setLocal(h),this.getLocal(h),this.i64(0n),this.op(83),this.ifResult(_),this.i64(0n),this.getLocal(h),this.op(125),this.elseOp(),this.getLocal(h),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let h=r[0]==="Float"?"Float":"Int",d=h==="Float"?p(0):a(0),g=h==="Float"?p(1):a(1);return this.getLocal(d),this.getLocal(g),this.getLocal(d),this.getLocal(g),h==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let h=p(0),d=p(1);return this.getLocal(h),this.getLocal(d),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(e){if(e.name==="panic"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(e.name==="eq"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),this.expr(e.args[1]);let i=this.declareTemp(s);this.setLocal(i),this.getLocal(r),this.getLocal(i),s==="Int"?this.op(81):s==="Float"?this.op(97):s==="Bool"?this.op(70):s==="String"?this.callHelper("eq"):s==="Unit"?this.i32(1):(this.op(16),this.w.uleb(this.ctx.eqIndex(s)));let a=this.declareTemp("Bool");this.setLocal(a),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s),this.getLocal(i),this.dropTop(s)),this.getLocal(a);return}if(e.name==="hash"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),s==="Int"?this.getLocal(r):s==="Float"?(this.getLocal(r),this.op(189)):s==="Bool"?(this.getLocal(r),this.op(173)):s==="String"?(this.getLocal(r),this.callHelper("str_hash")):s==="Unit"?this.i64(0n):(this.getLocal(r),this.op(16),this.w.uleb(this.ctx.hashIndex(s)));let i=this.declareTemp("Int");this.setLocal(i),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s)),this.getLocal(i);return}if(this.extendedBuiltin(e))return;let n=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){let s=this.isBorrowableBase(e.args[0]);s?this.emitBorrowedHeapPtr(e.args[0]):this.expr(e.args[0]);let r=this.declareTemp(n);this.setLocal(r),this.getLocal(r),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),s||(this.getLocal(r),this.dropTop(n)),this.getLocal(i);return}if(e.name==="str"){if(n==="String"){this.expr(e.args[0]);return}if(n==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(e.name==="float"){if(n==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(n==="String"){this.expr(e.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}callClosure(e,n,s){this.getLocal(e);for(let r of s)this.getLocal(r.idx);this.getLocal(e),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}inlineNamedClosure(e){return e.kind!=="closure"||e.captures.length>0||(this.mod.functions.find(s=>s.name===e.fnName)?.captures?.length??0)>0||this.ctx.closureDirect(e.fnName)===null?null:e}callNamedClosure(e,n){let s=this.ctx.closureDirect(e);if(s===null)throw new Error(`internal error: no direct closure wrapper for ${e}`);this.op(65),this.w.sleb(0n,32);for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(s)}emitLoadListElem(e,n,s){this.getLocal(e),this.getLocal(n),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(r);let i=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(i),i}emitPushListElem(e,n,s){this.getLocal(e),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(e){this.expr(e.list);let n=this.declareTemp(B(e.list));this.setLocal(n);let s=-1;e.kind==="fold"&&(s=this.declareTemp(e.accType),this.expr(e.init),this.setLocal(s)),this.expr(e.fn);let r=this.declareTemp(e.fnType);if(this.setLocal(r),e.kind==="map"||e.kind==="filter"){this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let t=this.declareTemp(e.type);this.setLocal(t);let u=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(u),this.blockVoid(),this.loopVoid(),this.getLocal(u),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let h=this.emitLoadListElem(n,u,e.elemType);if(this.callClosure(r,e.fnType,[{idx:h,type:e.elemType}]),e.kind==="map"){let d=this.declareTemp(e.outType);this.setLocal(d),this.isHeap(e.elemType)&&(this.getLocal(h),this.dropTop(e.elemType)),this.emitPushListElem(t,d,e.outType)}else{let d=this.declareTemp("Bool");this.setLocal(d),this.getLocal(d),this.ifVoid(),this.emitPushListElem(t,h,e.elemType),this.isHeap(e.elemType)&&(this.op(5),this.getLocal(h),this.dropTop(e.elemType)),this.end()}this.getLocal(u),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(u),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(B(e.list)),this.getLocal(t);return}let i=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(i),this.blockVoid(),this.loopVoid(),this.getLocal(i),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let a=this.emitLoadListElem(n,i,e.elemType);this.callClosure(r,e.fnType,[{idx:s,type:e.accType},{idx:a,type:e.elemType}]);let p=this.declareTemp(e.accType);this.setLocal(p),this.isHeap(e.accType)&&(this.getLocal(s),this.dropTop(e.accType)),this.getLocal(p),this.setLocal(s),this.isHeap(e.elemType)&&(this.getLocal(a),this.dropTop(e.elemType)),this.getLocal(i),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(i),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(B(e.list)),this.getLocal(s)}collection(e){let n=e.keyType,s=e.valueType,r=this.isHeap(n),i=this.isHeap(s);if(e.op==="new"){let E=Wn(n);if(this.i64(BigInt(E)),E===3){let w=this.ctx.keyTablePos(n);if(!w)throw new Error(`internal error: missing key table entry for ${n}`);this.op(65),this.w.sleb(BigInt(w.hashTablePos),32),this.op(65),this.w.sleb(BigInt(w.eqTablePos),32)}else this.op(65),this.w.sleb(0n,32),this.op(65),this.w.sleb(0n,32);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("map_new");return}let a=B(e.base);this.expr(e.base);let p=this.declareTemp(a);this.setLocal(p);let t=(E,w)=>{this.expr(E);let v=this.declareTemp(w==="Unit"?"Int":w);return w==="Unit"&&this.i64(0n),this.setLocal(v),v},u=(E,w)=>{w==="Unit"?this.i64(0n):w==="Int"?this.getLocal(E):w==="Float"?(this.getLocal(E),this.op(189)):w==="Bool"||w==="String"||this.isHeap(w)?(w==="Bool"||w==="String"||this.isHeap(w))&&(w==="Bool"?(this.getLocal(E),this.op(173)):(w==="String"||this.isHeap(w))&&(this.getLocal(E),this.op(173))):this.i64(0n)},h=(E,w)=>{let v=t(E,w),M=this.declareTemp("Int");return u(v,w),this.setLocal(M),{typed:v,bits:M}},d=(E,w)=>{w!=="Unit"&&this.isHeap(w)&&(this.getLocal(E),this.dropTop(w))},g=(E,w,v)=>{if(w==="Unit"){let V=this.declareTemp("Int");return this.i64(0n),this.setLocal(V),V}let M=this.declareTemp(w);return this.getLocal(p),this.w.load64(E),w==="Int"||(w==="Float"?this.op(191):(w==="Bool"||this.isHeap(w))&&(this.op(167),v&&this.isHeap(w)&&this.cloneTop(w))),this.setLocal(M),M},x=()=>{if(r){let E=this.declareTemp(n);this.getLocal(p),this.w.load64(56),this.op(167),this.setLocal(E),this.getLocal(E),this.dropTop(n)}},b=(E,w,v)=>{let M=this.declareTemp(e.type);this.i32($t(this.mod,e.type)),this.callHelper("alloc"),this.setLocal(M),this.stampKind(M,this.ctx.typeKind(e.type)),this.getLocal(E),this.ifVoid(),this.getLocal(M),this.i32(0),this.w.store32(0);let V=w();return this.getLocal(M),this.i32(z),this.op(106),v==="Unit"?this.i64(0n):this.getLocal(V),v==="Unit"?this.w.store64(0):this.emitStoreAt(v),this.elseOp(),this.getLocal(M),this.i32(1),this.w.store32(0),this.getLocal(M),this.i32(z),this.op(106),this.i64(0n),this.w.store64(0),this.end(),M},L=()=>{this.getLocal(p),this.dropTop(a)};if(e.op==="insert"||e.op==="add"){let E=h(e.args[0],n),w=0,v=0;if(e.op==="insert"){let V=h(e.args[1],s);w=V.bits,v=V.typed}else w=this.declareTemp("Int"),this.i64(1n),this.setLocal(w);this.getLocal(p),this.getLocal(E.bits),this.getLocal(w),this.callHelper("map_insert");let M=this.declareTemp("Bool");if(this.setLocal(M),this.getLocal(M),this.ifVoid(),d(E.typed,n),e.op==="insert"&&i){let V=g(64,s,!1);d(V,s)}this.end(),e.op,L();return}if(e.op==="get"){let E=h(e.args[0],n);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_get");let w=this.declareTemp("Bool");this.setLocal(w),d(E.typed,n);let v=b(w,()=>g(72,s,!0),s);L(),this.getLocal(v);return}if(e.op==="get_or"){let E=h(e.args[0],n),w=t(e.args[1],s);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_get");let v=this.declareTemp("Bool");this.setLocal(v);let M=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(v),this.ifVoid();let V=g(72,s,!0);this.getLocal(V),this.setLocal(M),d(w,s),this.elseOp(),this.getLocal(w),this.setLocal(M),this.end(),d(E.typed,n),L(),this.getLocal(M);return}let $=(E,w,v)=>{w==="Unit"?this.i64(0n):w==="Int"?this.getLocal(E):w==="Float"?(this.getLocal(E),this.op(189)):w==="Bool"?(this.getLocal(E),this.op(173)):this.isHeap(w)?(this.getLocal(E),v&&this.cloneTop(w),this.op(173)):this.i64(0n)},F=(E,w,v)=>{let M=this.declareTemp(w==="Unit"?"Int":w);return w==="Unit"?this.i64(0n):w==="Int"?(this.getLocal(E),this.w.load64(0)):w==="Float"?(this.getLocal(E),this.w.load64(0),this.op(191)):w==="Bool"?(this.getLocal(E),this.w.load32(0)):(this.getLocal(E),this.w.load32(0),v&&this.isHeap(w)&&this.cloneTop(w)),this.setLocal(M),M},C=E=>{let w=this.declareTemp("Int");return this.locals[this.locals.length-1]=m,this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(E),this.i32(1),this.op(107),this.i32(3),this.op(116),this.op(106),this.setLocal(w),w};if(e.op==="get_or_insert"){let E=h(e.args[0],n),w=t(e.args[1],s);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_find");let v=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(v);let M=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(v),this.ifVoid();let V=C(v),G=F(V,s,!0);this.getLocal(G),this.setLocal(M),d(w,s),d(E.typed,n),this.elseOp(),this.getLocal(p),this.getLocal(E.bits),$(w,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(w),this.setLocal(M),this.end(),L(),this.getLocal(M);return}if(e.op==="update"){let E=h(e.args[0],n),w=t(e.args[1],s),v=B(e.args[2]),M=this.inlineNamedClosure(e.args[2]),V=M?-1:t(e.args[2],v);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_find");let G=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(G);let W=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(G),this.ifVoid();let J=C(G),R=F(J,s,!0);if(M?this.callNamedClosure(M.fnName,[{idx:R,type:s}]):this.callClosure(V,v,[{idx:R,type:s}]),s==="Unit")d(R,s),this.i64(0n),this.setLocal(W),d(E.typed,n),d(w,s);else{let Q=this.declareTemp(s);this.setLocal(Q),d(R,s),i&&(this.getLocal(J),this.w.load32(0),this.dropTop(s)),this.getLocal(J),$(Q,s,i),this.w.store64(0),this.getLocal(Q),this.setLocal(W),d(E.typed,n),d(w,s)}if(this.elseOp(),M?this.callNamedClosure(M.fnName,[{idx:w,type:s}]):this.callClosure(V,v,[{idx:w,type:s}]),s==="Unit")d(w,s),this.getLocal(p),this.getLocal(E.bits),this.i64(0n),this.callHelper("map_insert"),this.op(26),this.i64(0n),this.setLocal(W);else{let Q=this.declareTemp(s);this.setLocal(Q),d(w,s),this.getLocal(p),this.getLocal(E.bits),$(Q,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(Q),this.setLocal(W)}this.end(),M||d(V,v),L(),this.getLocal(W);return}if(e.op==="remove"){let E=h(e.args[0],n);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_remove");let w=this.declareTemp("Bool");if(this.setLocal(w),d(E.typed,n),e.container==="map"){let v=b(w,()=>(x(),g(64,s,!1)),s);L(),this.getLocal(v)}else this.getLocal(w),this.ifVoid(),x(),this.end(),L(),this.getLocal(w);return}if(e.op==="contains"){let E=h(e.args[0],n);this.getLocal(p),this.getLocal(E.bits),this.callHelper("map_find"),this.op(69),this.op(69);let w=this.declareTemp("Bool");this.setLocal(w),d(E.typed,n),L(),this.getLocal(w);return}if(e.op==="length"){this.getLocal(p),this.callHelper("map_len");let E=this.declareTemp("Int");this.setLocal(E),L(),this.getLocal(E);return}if(e.op==="is_empty"){this.getLocal(p),this.callHelper("map_len"),this.i64(0n),this.op(81);let E=this.declareTemp("Bool");this.setLocal(E),L(),this.getLocal(E);return}if(e.op==="clear"){let E=this.declareTemp("Int"),w=this.declareTemp("Int");this.getLocal(p),this.w.load64(0),this.setLocal(E),r&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(E),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(16),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(n),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end()),e.container==="map"&&i&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(E),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end());for(let v of[16,24,32]){let M=this.declareTemp("Bool");this.getLocal(p),this.w.load64(v),this.op(167),this.setLocal(M),this.getLocal(M),this.ifVoid(),this.getLocal(M),this.callHelper("free_raw"),this.end()}for(let v of[0,8,16,24,32,40])this.getLocal(p),this.i64(0n),this.w.store64(v);L();return}if(e.op==="keys"||e.op==="values"||e.op==="to_list"){let E=e.op==="values"?1:0,w=e.op==="values"?s:n;this.getLocal(p),this.i32(E),this.i32(this.isHeap(w)?1:0),this.callHelper("map_collect");let v=this.declareTemp(e.type);this.setLocal(v),this.stampKind(v,this.ctx.typeKind(e.type)),L(),this.getLocal(v);return}throw new Error(`internal error: unknown collection op ${e.op}`)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(e.name);this.getLocal(n),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let n=[];for(let r of e.args){let i=B(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(e.argType);if(!n)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"collection":this.collection(e);return;case"struct_lit":{let n=[];for(let i of e.fields){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({ft:i.type,vt:a})}let s=qn(this.mod,e.name);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type));for(let i=0;i<e.fields.length;i++){let a=e.fields[i],p=a.type,t=n[i].vt;this.getLocal(r);let u=mt(this.mod,e.name,a.name);u!==0&&(this.op(65),this.w.sleb(BigInt(u),32),this.op(106)),this.getLocal(t),this.emitStoreAt(p)}this.getLocal(r);return}case"field":{let n=B(e.base),s=Vs(this.mod,n,e.field),r=mt(this.mod,n,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let i=this.declareTemp(n);this.setLocal(i),this.isHeap(s)?(this.getLocal(i),this.w.load32(r),this.cloneTop(s)):(this.getLocal(i),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let a=this.declareTemp(s);this.setLocal(a),this.getLocal(i),this.dropTop(n),this.getLocal(a);return}case"variant":{let n=[];for(let i of e.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),n.push({at:a,vt:p})}let s=$t(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type)),this.getLocal(r),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let i=0;i<n.length;i++){let a=n[i].at,p=n[i].vt;this.getLocal(r);let t=z*(1+i);this.op(65),this.w.sleb(BigInt(t),32),this.op(106),this.getLocal(p),this.emitStoreAt(a)}this.getLocal(r);return}case"match":this.match(e);return;case"try":{this.expr(e.expr);let n=this.declareTemp(e.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(e.type)?(this.getLocal(n),this.w.load32(z),this.cloneTop(e.type)):e.type==="Int"?(this.getLocal(n),this.w.load64(z)):e.type==="Float"?(this.getLocal(n),this.w.loadF64(z)):(this.getLocal(n),this.w.load32(z));let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.enumName),this.getLocal(s);return}case"if_expr":{this.expr(e.cond);let n=e.type==="Int"?_:e.type==="Float"?ge:e.type==="Unit"?64:m;this.op(4,n),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);for(let s of e.elems){let r=e.elemType;this.expr(s);let i=this.declareTemp(r);this.setLocal(i),this.getLocal(n),this.getLocal(i),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(e.base);n?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.setLocal(r),this.emitIndexAddress(s,r,e.unchecked!==!0);let i=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(i),this.isHeap(e.elemType)){this.getLocal(i),this.w.load32(0),this.cloneTop(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}else{this.getLocal(i),this.emitLoadAt(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}return}case"list_set":{let n=B(e.list);this.expr(e.list);let s=this.declareTemp(n);this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.setLocal(r),this.expr(e.value);let i=this.declareTemp(e.elemType);this.setLocal(i),this.isHeap(e.elemType)&&(this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.w.load32(0),this.op(16),this.w.uleb(this.ctx.dropIndex(e.elemType))),this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.getLocal(i),e.elemType==="Float"?this.op(189):(e.elemType==="Bool"||this.isHeap(e.elemType))&&this.op(173),this.w.store64(0),this.getLocal(s),this.dropTop(n);return}case"io":if(e.op==="args"){this.callImport("io_args");return}throw new Error("internal error: io call reached the Wasm back end");case"web":{if(e.op==="fetch"){let r=[];for(let i of e.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),r.length===4?this.getLocal(r[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(r[1].idx),this.getLocal(r[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(r[0].idx),this.dropTop("String");return}if(e.op==="paste_text"){let r=[];for(let i of e.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_paste_text"));return}if(e.op==="set_timeout"||e.op==="set_interval"){let r=[];for(let a of e.args){let p=B(a);this.expr(a);let t=this.declareTemp(p);this.setLocal(t),r.push({idx:t,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(rt(e.op)));let i=this.declareTemp(e.type);this.setLocal(i),this.getLocal(i);return}if(e.op==="on_closure"){let r=[];for(let a of e.args){let p=B(a);this.expr(a);let t=this.declareTemp(p);this.setLocal(t),r.push({idx:t,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.getLocal(r[2].idx);let i=He(r[2].type).params.length;this.op(65),this.w.sleb(BigInt(i),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(r[1].idx),this.dropTop("String");return}let n=[];for(let r of e.args){let i=B(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(rt(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let i of e.captures){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({idx:a,type:i.type})}this.op(65),this.w.sleb(BigInt(z*(2+e.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.stampKind(s,this.ctx.closureKind(e.fnName));let r=this.ctx.closureInfo(e.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(z);for(let i=0;i<n.length;i++){let a=e.captures[i];this.getLocal(s);let p=z*(2+i);p!==0&&(this.op(65),this.w.sleb(BigInt(p),32),this.op(106)),this.getLocal(n[i].idx),this.emitStoreAt(a.type)}this.getLocal(s);return}case"call_fn":{this.expr(e.callee);let n=this.declareTemp(e.fnType);this.setLocal(n);let s=[];for(let i of e.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),s.push({idx:p,type:a})}this.callClosure(n,e.fnType,s);let r=null;e.type!=="Unit"&&(r=this.declareTemp(e.type),this.setLocal(r));for(let i=s.length-1;i>=0;i--){let a=s[i];this.isHeap(a.type)&&(this.getLocal(a.idx),this.dropTop(a.type))}this.getLocal(n),this.dropTop(e.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(e);return;case"push":{let n=B(e.list);this.expr(e.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(e.value);let r=this.declareTemp(e.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let e=[],n=0;for(;n<this.locals.length;){let i=this.locals[n],a=1;for(;n+a<this.locals.length&&this.locals[n+a]===i;)a++;let p=new re;p.uleb(a),p.byte(i),e.push(p.bytes),n+=a}let s=new re;s.vec(e),s.raw(this.w.bytes),s.byte(11);let r=new re;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function Dn(c){c.lget(0),c.op(69),c.ifVoid(),c.op(15),c.end(),c.lget(0),c.i32(pe),c.op(107),c.load32(0),c.lset(1),c.lget(1),c.i32(0),c.op(72),c.ifVoid(),c.op(15),c.end(),c.lget(1),c.i32(1),c.op(107),c.lset(1),c.lget(0),c.i32(pe),c.op(107),c.lget(1),c.store32(0),c.lget(1),c.ifVoid(),c.op(15),c.end()}function Kn(c,e,n,s,r,i,a,p){n==="Int"||n==="Float"?(c.lget(r),c.lget(s),c.load64(i),c.store64(i)):n==="Bool"?(c.lget(r),c.lget(s),c.load32(i),c.store32(i)):me(n,e)||we(n,e)?(c.lget(r),c.lget(s),c.load32(i),c.call(a(n)),c.store32(i)):(n==="String"||n.startsWith("List<")||Te(n)||fe(n)||_e(n))&&(c.lget(r),c.lget(s),c.load32(i),c.call(p),c.store32(i))}function zn(c,e={}){let n=e.profile===!0;Fs(c);let s=new Set,r=!1,i=!1,a=!1,p=!1,t=!1,u=!1,h=!1,d=new Set,g=new Set,x=new Map,b=[],L=We+Re*4,$=o=>{let l=x.get(o);if(l!==void 0)return l;let I=new TextEncoder().encode(o),y=4+I.length+1,T=L,P=T+pe,U=[];U.push(255,255,255,255),U.push(y&255,y>>>8&255,y>>>16&255,y>>>24&255),U.push(0,0,0,0,0,0,0,0);let K=I.length;U.push(K&255,K>>>8&255,K>>>16&255,K>>>24&255);for(let ae of I)U.push(ae);return U.push(0),x.set(o,P),b.push({ptr:T,bytes:U}),L=T+U.length+7&-8,P},F=$("true"),C=$("false"),E=new Set,w=new Set,v=o=>{if(w.has(o))return;w.add(o),ue(o,c)&&E.add(o);let l=te(o);if(l!==null&&v(l),fe(o)){let P=Pe(o);P&&(v(P.key),v(P.value))}let I=it(o);if(I!==null&&v(I),Te(o)){let P=He(o);for(let U of P.params)v(U);v(P.ret)}let y=Ie(c,o);if(y)for(let P of y.fields)v(P.type);let T=Ke(c,o);if(T)for(let P of T.variants)for(let U of P.fields)v(U)},M=new Map,V=o=>{switch(o.kind){case"closure":{let l=c.functions.find(I=>I.name===o.fnName);if(!l)throw new Error(`internal error: closure target ${o.fnName} not found`);M.set(o.fnName,l),v(o.fnType),v(o.type);for(let I of o.captures)v(I.type),V(I.value);return}case"call_fn":v(o.fnType),v(o.type),V(o.callee);for(let l of o.args)V(l);return;case"map":case"filter":v(o.type),v(o.fnType),v(o.elemType),o.kind==="map"&&v(o.outType),V(o.list),V(o.fn);return;case"fold":v(o.type),v(o.fnType),v(o.elemType),v(o.accType),V(o.list),V(o.init),V(o.fn);return;case"string":$(o.value),v("String");return;case"int":v("Int");return;case"float":v("Float");return;case"bool":v("Bool");return;case"var":v(o.type);return;case"print":s.add(o.argType),v(o.argType),V(o.arg);return;case"call":v(o.type),o.args.forEach(V);return;case"unary":v(o.type),v(o.operandType),V(o.operand);return;case"binary":v(o.type),v(o.operandType),V(o.left),V(o.right);return;case"builtin":{o.name==="str"&&o.argTypes[0]==="Float"&&(r=!0),o.name==="int"&&o.argTypes[0]==="String"&&(i=!0),o.name==="float"&&o.argTypes[0]==="String"&&(a=!0),(o.name==="parse_int"||o.name==="parse_int_or")&&(i=!0,p=!0,$("invalid integer")),(o.name==="parse_float"||o.name==="parse_float_or")&&(a=!0,t=!0,$("invalid float")),o.name==="panic"&&(u=!0),o.name==="from_float"&&(r=!0),o.name==="assert"&&(h=!0);let l=Ss[o.name];l&&d.add(l),o.name==="slice"&&o.argTypes[0]==="String"&&d.add("str_slice"),(o.name==="contains"||o.name==="index_of")&&(o.argTypes[0]==="String"?d.add(o.name==="contains"?"str_contains":"str_index_of"):d.add("list_index_of")),v(o.type);for(let I of o.argTypes)v(I);o.args.forEach(V);return}case"web":g.add(o.op),v(o.type);for(let l of o.args)V(l);return;case"io":o.op==="args"&&d.add("io_args"),v(o.type);for(let l of o.args)V(l);return;case"struct_lit":v(o.type);for(let l of o.fields)v(l.type),V(l.value);return;case"field":v(o.type),V(o.base);return;case"variant":v(o.type);for(let l of o.args)V(l);return;case"try":v(o.enumName),v(o.type),V(o.expr);return;case"match":v(o.scrutineeType),v(o.type),V(o.scrutinee);for(let l of o.arms){for(let I of l.bindings)v(I.type);V(l.body)}return;case"list":v(o.type),v(o.elemType);for(let l of o.elems)V(l);return;case"index":v(o.baseType),v(o.elemType),v(o.type),V(o.base),V(o.index);return;case"list_set":v(B(o.list)),v(o.elemType),V(o.list),V(o.index),V(o.value);return;case"if_expr":v(o.type),V(o.cond),V(o.thenExpr),V(o.elseExpr);return;case"push":v(B(o.list)),v(o.elemType),V(o.list),V(o.value);return;case"collection":v(o.type),v(o.keyType),v(o.valueType),o.base&&V(o.base);for(let l of o.args)V(l);return}},G=o=>{for(let l of o.stmts)switch(l.kind){case"let":v(l.type),V(l.init);break;case"assign":v(l.type),V(l.value);break;case"field_assign":v(l.fieldType),V(l.target),V(l.value);break;case"if":V(l.cond),G(l.then),l.else&&G(l.else);break;case"while":V(l.cond),G(l.body);break;case"for":v(B(l.iterable)),v(l.varType),V(l.iterable),G(l.body);break;case"return":v(l.valueType),l.value&&V(l.value);break;case"expr":V(l.expr);break;default:break}};for(let o of c.structs)for(let l of o.fields)v(l.type);for(let o of c.enums)for(let l of o.variants)for(let I of l.fields)v(I);for(let o of c.functions){v(o.returnType);for(let l of o.params)v(l.type);if(o.captures)for(let l of o.captures)v(l.type);G(o.body)}let W=[],J=new Map,R=(o,l)=>{let I=`${o.join(",")}=>${l.join(",")}`,y=J.get(I);if(y!==void 0)return y;let T=W.length;return W.push({params:o,results:l}),J.set(I,T),T},Q=[],Ce=new Map,ve=new Map,se=(o,l,I)=>{let y=R(l,I);ve.set(o,Q.length),Q.push({mod:"env",name:o,typeIdx:y})};for(let o of["Int","Float","Bool","String"]){if(!s.has(o))continue;let l=Ls[o];se(l.name,l.params,l.results),Ce.set(o,l.name)}r&&se("str_f64",[ge],[m]),i&&se("parse_i64",[m],[_]),a&&se("parse_f64",[m],[ge]),p&&se("parse_i64_ok",[m],[m]),t&&se("parse_f64_ok",[m],[m]),u&&se("panic",[m],[]),h&&se("assert_fail",[m,_],[]);for(let o of d){let l=Gt[o];se(o,l.params,l.results)}let kt=new Set(Kt);for(let o of Rn){if(!g.has(o)||kt.has(o))continue;let l=Be[o],I=P=>P==="String"||P==="Bool"?m:P==="Node"||P==="Int"?_:0,y=l.params.map(I),T=l.ret==="Unit"?[]:[I(l.ret)];se(rt(o),y,T)}if(g.has("on_closure")){let o=Gt.web_on_closure;se("web_on_closure",o.params,o.results)}for(let o of Kt){if(!g.has(o))continue;let l=Gt[rt(o)];se(rt(o),l.params,l.results)}n&&(se("profile_gc_start",[],[]),se("profile_gc_end",[],[]));let Se=n?ve.get("profile_gc_start"):-1,Le=n?ve.get("profile_gc_end"):-1,Me=Q.length,Oe={alloc:R([m],[m]),free_raw:R([m],[]),retain:R([m],[m]),drop_string:R([m],[]),str_hash:R([m],[_]),memcpy:R([m,m,m],[]),concat:R([m,m],[m]),eq:R([m,m],[m]),from_i64:R([_],[m]),from_bool:R([m],[m]),list_new:R([m],[m]),list_push:R([m,_],[]),list_len:R([m],[_]),list_at:R([m,_],[m]),list_pop:R([m],[_]),list_insert:R([m,_,_],[]),list_remove:R([m,_],[_]),drop_closure:R([m],[]),map_new:R([_,m,m,m],[m]),map_hash:R([m,_],[_]),map_find:R([m,_],[m]),map_grow:R([m],[]),map_insert:R([m,_,_],[m]),map_get:R([m,_],[m]),map_remove:R([m,_],[m]),map_len:R([m],[_]),map_collect:R([m,m,m],[m])},X={};Lt.forEach((o,l)=>{X[o]=Me+l});let ce=[...E].filter(o=>o!=="String"&&!Te(o)).sort(),_t=Me+Lt.length,Rt=new Map;Rt.set("String",X.drop_string),ce.forEach((o,l)=>Rt.set(o,_t+l));let qe=o=>{if(Te(o))return X.drop_closure;let l=Rt.get(o);if(l===void 0)throw new Error(`internal error: no drop function for ${o}`);return l},ct=[...c.structs.map(o=>o.name),...c.enums.map(o=>o.name)],sn=_t+ce.length,rn=new Map;ct.forEach((o,l)=>rn.set(o,sn+l));let Ct=o=>{let l=rn.get(o);if(l===void 0)throw new Error(`internal error: no clone function for ${o}`);return l},$e=[...E].filter(o=>o!=="String").sort(),an=sn+ct.length,on=an+$e.length,Mt=new Map,Ot=new Map;$e.forEach((o,l)=>{Mt.set(o,an+l),Ot.set(o,on+l)});let ps=R([m,m],[m]),cs=R([m],[_]),wt=on+$e.length,ht=wt+1,ln=ht+1,pn=ln+1,cn=pn+1,hn=R([m,m],[]),hs=R([m],[]),un=R([],[]),us=ce.length+ct.length+$e.length*2+5,dn=cn+1,fn=new Map,Ee=new Map;for(let o=0;o<c.functions.length;o++){let l=c.functions[o],I=[];(l.captures?.length??0)>0&&I.push(m);for(let T of l.params){let P=at(T.type,c);if(P===null)throw new Error(`internal error: bad parameter type in ${l.name}`);I.push(P)}let y=at(l.returnType,c);fn.set(l.name,R(I,y===null?[]:[y])),Ee.set(l.name,dn+o)}let Ae=[],mn=new Map,gn=new Map,xn=new Map,de=[],Ve=dn+c.functions.length,ds=R([m],[]);for(let o of M.values()){let l=`fn(${o.params.map(ke=>ke.type).join(",")})->${o.returnType}`,I=[m];for(let ke of o.params){let Ze=at(ke.type,c);if(Ze===null)throw new Error(`internal error: bad closure parameter type in ${o.name}`);I.push(Ze)}let y=at(o.returnType,c);xn.set(l,R(I,y===null?[]:[y]));let T=null,P=null;(o.captures?.length??0)===0&&(T=Ve++,P=R(I,y===null?[]:[y]));let U=Ve++,K=(o.captures?.length??0)>0?Ee.get(o.name):T;T!==null&&gn.set(o.name,T);let ae=de.length;de.push(K);let be=de.length;de.push(U),mn.set(o.name,{call:ae,drop:be}),Ae.push({target:o,wrapperIdx:T,dropIdx:U,wrapperTypeIdx:P,fnType:l})}let fs=g.has("on_closure"),Fe=g.has("fetch"),yn=g.has("paste_text"),De=Fe||yn,ze=fs||Fe||yn||g.has("set_timeout")||g.has("set_interval"),At=-1,Ut=-1,bn=null,kn=null;ze&&(At=R([m],[]),Ut=R([m,_],[]),bn=Ve++,kn=Ve++);let jt=-1,Jt=-1,_n=null,wn=null;Fe&&(jt=R([m,_,m],[]),_n=Ve++),De&&(Jt=R([m,m],[]),wn=Ve++);let vn=R([m],[_]),Tn=R([m,m],[m]),Ue=[];for(let o of E){let l=Pe(o),I=l?l.key:it(o);I!=null&&me(I,c)&&!Ue.includes(I)&&Ue.push(I)}Ue.sort();let En=new Map;for(let o of Ue){let l=Ve++,I=Ve++,y=de.length;de.push(l);let T=de.length;de.push(I),En.set(o,{hashTablePos:y,eqTablePos:T,hashIdx:l,eqIdx:I})}let je=new Map;je.set("String",1),ce.forEach((o,l)=>je.set(o,2+l));let In=new Map;Ae.forEach((o,l)=>In.set(o.target.name,2+ce.length+l));let ms=o=>je.get(o)??0,Ht=L+7&-8,gs=Math.max(1,Math.ceil((Ht+4096)/65536)),ye=[];{let o=new re;o.uleb(W.length);for(let l of W){o.byte(96),o.uleb(l.params.length);for(let I of l.params)o.byte(I);o.uleb(l.results.length);for(let I of l.results)o.byte(I)}ye.push({id:1,data:o.bytes})}if(Q.length>0){let o=new re;o.uleb(Q.length);for(let l of Q)o.str(l.mod),o.str(l.name),o.byte(0),o.uleb(l.typeIdx);ye.push({id:2,data:o.bytes})}{let o=new re,l=Ae.reduce((T,P)=>T+(P.wrapperIdx!==null?1:0)+1,0);o.uleb(Lt.length+us+c.functions.length+l+(ze?2:0)+(Fe?1:0)+(De?1:0)+Ue.length*2);for(let T of Lt)o.uleb(Oe[T]);let I=R([m],[]);for(let T=0;T<ce.length;T++)o.uleb(I);let y=R([m],[m]);for(let T=0;T<ct.length;T++)o.uleb(y);for(let T=0;T<$e.length;T++)o.uleb(ps);for(let T=0;T<$e.length;T++)o.uleb(cs);o.uleb(hn),o.uleb(hn),o.uleb(hs),o.uleb(un),o.uleb(un);for(let T of c.functions)o.uleb(fn.get(T.name));for(let T of Ae)T.wrapperIdx!==null&&o.uleb(T.wrapperTypeIdx),o.uleb(I);ze&&(o.uleb(At),o.uleb(Ut)),Fe&&o.uleb(jt),De&&o.uleb(Jt);for(let T=0;T<Ue.length;T++)o.uleb(vn),o.uleb(Tn);ye.push({id:3,data:o.bytes})}{let o=new re;o.uleb(1),o.byte(112),o.byte(0),o.uleb(de.length),ye.push({id:4,data:o.bytes})}{let o=new re;o.uleb(1),o.byte(0),o.uleb(gs),ye.push({id:5,data:o.bytes})}{let o=new re;o.uleb(n?12:4),o.byte(m),o.byte(1),o.byte(65),o.sleb(BigInt(Ht),32),o.byte(11);for(let l=1;l<=2;l++)o.byte(m),o.byte(1),o.byte(65),o.sleb(0n,32),o.byte(11);if(o.byte(m),o.byte(1),o.byte(65),o.sleb(65536n,32),o.byte(11),n)for(let l=4;l<=11;l++)o.byte(_),o.byte(1),o.byte(66),o.sleb(0n,64),o.byte(11);ye.push({id:6,data:o.bytes})}{let o=c.functions.filter(I=>!I.name.includes("$")&&!I.name.startsWith("__mod")),l=new re;l.uleb(o.length+2+(ze?3:0)+(Fe?1:0)+(De?1:0)+(n?8:0));for(let I of o)l.str(I.name),l.byte(0),l.uleb(Ee.get(I.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(X.alloc),n&&["__vel_profile_alloc_count","__vel_profile_alloc_bytes","__vel_profile_gc_runs","__vel_profile_str_copy_bytes","__vel_profile_map_probes","__vel_profile_map_hash_bytes","__vel_profile_map_finds","__vel_profile_max_bucket_cap"].forEach((y,T)=>{l.str(y),l.byte(3),l.uleb(4+T)}),ze&&(l.str("__vel_drop_closure"),l.byte(0),l.uleb(X.drop_closure),l.str("__vel_call_closure0"),l.byte(0),l.uleb(bn),l.str("__vel_call_closure1"),l.byte(0),l.uleb(kn)),Fe&&(l.str("__vel_call_closure2is"),l.byte(0),l.uleb(_n)),De&&(l.str("__vel_call_closure1s"),l.byte(0),l.uleb(wn)),ye.push({id:7,data:l.bytes})}if(de.length>0){let o=new re;o.uleb(1),o.uleb(0),o.byte(65),o.sleb(0n,32),o.byte(11),o.uleb(de.length);for(let l of de)o.uleb(l);ye.push({id:9,data:o.bytes})}let ie=[];for(let o of ce){let l=new H;if(Dn(l),me(o,c))Ie(c,o).fields.forEach((K,ae)=>{ue(K.type,c)&&(l.lget(0),l.load32(ae*z),l.call(qe(K.type)))}),l.lget(0),l.call(X.free_raw);else if(we(o,c)){let U=Ke(c,o);l.lget(0),l.load32(0),l.lset(2),U.variants.forEach((K,ae)=>{K.fields.length!==0&&(l.lget(2),l.i32(ae),l.op(70),l.ifVoid(),K.fields.forEach((be,ke)=>{ue(be,c)&&(l.lget(0),l.load32(z*(1+ke)),l.call(qe(be)))}),l.end())}),l.lget(0),l.call(X.free_raw)}else if(fe(o)||_e(o)){let U=Pe(o),K=U?U.key:it(o),ae=U?U.value:null,be=(ke,Ze)=>{ue(Ze,c)&&(l.i64(0n),l.lset(2),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(0),l.load64(0),l.op(89),l.brIf(1),l.lget(0),l.load64(ke),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.op(167),l.call(qe(Ze)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end())};be(16,K),ae!==null&&be(24,ae);for(let ke of[16,24,32])l.lget(0),l.load64(ke),l.op(167),l.lset(3),l.lget(3),l.ifVoid(),l.lget(3),l.call(X.free_raw),l.end();l.lget(0),l.call(X.free_raw)}else{let U=te(o);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),ue(U,c)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(qe(U)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(X.free_raw),l.end(),l.lget(0),l.call(X.free_raw)}let I=we(o,c),y=fe(o)||_e(o),T=!me(o,c)&&!we(o,c)&&!y,P=[m];I&&P.push(m),y&&P.push(_,m),T&&P.push(_,m,_),ie.push(A(P,l))}for(let o of ct){let l=new H;if(me(o,c)){let I=Ie(c,o);l.i32(qn(c,o)),l.call(X.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(je.get(o)),l.store32(0),I.fields.forEach((y,T)=>{Kn(l,c,y.type,0,1,T*z,Ct,X.retain)}),l.lget(1),ie.push(A([m],l))}else{let I=Ke(c,o);l.i32($t(c,o)),l.call(X.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(je.get(o)),l.store32(0),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),I.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(2),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{Kn(l,c,P,0,1,z*(1+U),Ct,X.retain)}),l.end())}),l.lget(1),ie.push(A([m,m],l))}}let Ge=(o,l,I,y)=>{o.lget(I),l==="Int"?o.load64(y):l==="Float"?o.loadF64(y):o.load32(y)},xs=(o,l,I,y)=>{I(),y(),l==="Int"?o.op(81):l==="Float"?o.op(97):l==="Bool"?o.op(70):l==="String"?o.call(X.eq):o.call(Mt.get(l))},Ne=(o,l,I,y)=>{xs(o,l,I,y),o.op(69),o.ifVoid(),o.i32(0),o.op(15),o.end()},vt=(o,l,I,y)=>{o.lget(I),l==="Int"?o.load64(y):l==="Float"?(o.loadF64(y),o.op(189)):l==="Bool"?(o.load32(y),o.op(173)):l==="String"?(o.load32(y),o.call(X.str_hash)):l==="Unit"?(o.op(26),o.i64(0n)):(o.load32(y),o.call(Ot.get(l)))},ut=(o,l)=>{o.lget(1),l(),o.op(133),o.i64(0x100000001b3n),o.op(126),o.lset(1)};for(let o of $e){let l=new H;if(me(o,c)){let I=Ie(c,o),y=Ee.get(`${o}$eq`);y!==void 0?(l.lget(0),l.lget(1),l.call(y)):(I.fields.forEach((T,P)=>{let U=P*z;Ne(l,T.type,()=>Ge(l,T.type,0,U),()=>Ge(l,T.type,1,U))}),l.i32(1)),ie.push(A([],l))}else if(we(o,c)){let I=Ke(c,o);l.lget(0),l.load32(0),l.lget(1),l.load32(0),l.op(70),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),I.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{let K=z*(1+U);Ne(l,P,()=>Ge(l,P,0,K),()=>Ge(l,P,1,K))}),l.end())}),l.i32(1),ie.push(A([],l))}else if(fe(o)||_e(o)){let I=Pe(o),y=I?I.value:"Bool";l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(1),l.lget(4),l.call(X.map_find),l.lset(5),l.lget(5),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),l.lget(1),l.load64(24),l.op(167),l.lget(5),l.i32(1),l.op(107),l.op(173),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(7),y==="Int"?Ne(l,"Int",()=>{l.lget(6),l.load64(0)},()=>{l.lget(7),l.load64(0)}):y==="Float"?Ne(l,"Float",()=>{l.lget(6),l.loadF64(0)},()=>{l.lget(7),l.loadF64(0)}):y==="Bool"?Ne(l,"Bool",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):y==="String"?Ne(l,"String",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):Ne(l,y,()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),ie.push(A([_,_,_,m,m,m],l))}else if(Te(o))l.lget(0),l.lget(1),l.op(70),ie.push(A([],l));else{let I=te(o);l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.lget(1),l.load32(16),l.lset(5),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),Ne(l,I,()=>Ge(l,I,4,0),()=>Ge(l,I,5,0)),l.lget(4),l.i32(8),l.op(106),l.lset(4),l.lget(5),l.i32(8),l.op(106),l.lset(5),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),ie.push(A([_,_,m,m],l))}}for(let o of $e){let l=new H;if(me(o,c)){let I=Ie(c,o),y=Ee.get(`${o}$hash`);y!==void 0?(l.lget(0),l.call(y)):(l.i64(0x14650fb0739d0383n),l.lset(1),I.fields.forEach((T,P)=>{ut(l,()=>vt(l,T.type,0,P*z))}),l.lget(1)),ie.push(A([_],l))}else if(we(o,c)){let I=Ke(c,o);l.i64(0x14650fb0739d0383n),l.lset(1),ut(l,()=>{l.lget(0),l.load32(0),l.op(173)}),I.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{ut(l,()=>vt(l,P,0,z*(1+U)))}),l.end())}),l.lget(1),ie.push(A([_],l))}else if(fe(o)||_e(o)){let I=Pe(o),y=I?I.value:"Bool";l.i64(0n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),vt(l,y,6,0),l.lset(5),l.lget(1),l.lget(0),l.lget(4),l.call(X.map_hash),l.lget(5),l.i64(0x9e3779b97f4a7c15n),l.op(126),l.op(133),l.op(124),l.lset(1),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.lget(1),l.lget(3),l.op(133),ie.push(A([_,_,_,_,_,m],l))}else if(Te(o))l.lget(0),l.op(173),ie.push(A([],l));else{let I=te(o);l.i64(0x14650fb0739d0383n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(4),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(5),ut(l,()=>vt(l,I,5,0)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),ut(l,()=>l.lget(3)),l.lget(1),ie.push(A([_,_,_,m,m],l))}}{{let o=new H;o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(-pe),o.op(106),o.lset(2),o.lget(2),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(2),o.load32(8),o.lset(4),o.lget(4),o.i32(0),o.op(76),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(0),o.op(70),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(1),o.op(107),o.store32(12),o.end(),o.lget(1),o.i32(1),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(1),o.call(ht),o.end(),o.end(),o.lget(1),o.i32(2),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.ifVoid(),o.lget(2),o.lget(2),o.load32(0),o.i32(1),o.op(107),o.store32(0),o.end(),o.end(),ie.push(A([m,m,m],o))}{let o=new H,l=(y,T)=>{o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.i32(y),o.op(70),o.ifVoid(),T(),o.op(15),o.end()},I=(y,T,P=!1)=>{o.lget(y),T&&(o.i32(T),o.op(106)),P?(o.load64(0),o.op(167)):o.load32(0),o.lget(1),o.call(wt)};l(1,()=>{});for(let y of ce){let T=je.get(y);if(me(y,c)){let P=Ie(c,y);l(T,()=>{P.fields.forEach((U,K)=>{ue(U.type,c)&&I(0,K*z)})})}else if(we(y,c)){let P=Ke(c,y);l(T,()=>{o.lget(0),o.load32(0),o.lset(2),P.variants.forEach((U,K)=>{U.fields.every(ae=>!ue(ae,c))||(o.lget(2),o.i32(K),o.op(70),o.ifVoid(),U.fields.forEach((ae,be)=>{ue(ae,c)&&I(0,z*(1+be))}),o.end())})})}else if(fe(y)||_e(y)){let P=Pe(y),U=P?P.key:it(y),K=P?P.value:null;l(T,()=>{o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(0),o.load64(0),o.op(89),o.brIf(1);let ae=(be,ke)=>{ue(ke,c)&&(o.lget(0),o.load64(be),o.op(167),o.lset(4),o.lget(4),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(wt))};ae(16,U),K!==null&&ae(24,K),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end()})}else{let P=te(y);l(T,()=>{o.lget(0),o.load64(0),o.lset(5),o.lget(0),o.load32(16),o.lset(6),ue(P,c)&&(o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(5),o.op(89),o.brIf(1),o.lget(6),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(wt),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end())})}}Ae.forEach((y,T)=>{let P=2+ce.length+T;l(P,()=>{(y.target.captures??[]).forEach((K,ae)=>{ue(K.type,c)&&I(0,z*(2+ae))})})}),ie.push(A([m,_,m,_,m],o))}{let o=new H;o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.lset(1);let l=y=>{o.lget(y),o.call(X.free_raw)},I=(y,T)=>{o.lget(1),o.i32(y),o.op(70),o.ifVoid(),T(),o.op(15),o.end()};I(1,()=>l(0));for(let y of ce){let T=je.get(y);me(y,c)||we(y,c)?I(T,()=>l(0)):fe(y)||_e(y)?I(T,()=>{for(let P of[16,24,32])o.lget(0),o.load64(P),o.op(167),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end();l(0)}):I(T,()=>{o.lget(0),o.load32(16),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end(),l(0)})}Ae.forEach((y,T)=>{I(2+ce.length+T,()=>l(0))}),l(0),ie.push(A([m,m],o))}{let o=new H;n&&(o.gget(6),o.i64(1n),o.op(124),o.gset(6),o.call(Se)),o.i32(0),o.lset(4);let l=I=>{o.i32(Ht),o.lset(0),o.blockVoid(),o.loopVoid(),o.lget(0),o.gget(0),o.op(79),o.brIf(1),o.lget(0),o.lset(1),o.lget(1),o.load32(4),o.lset(1),o.lget(1),o.op(69),o.brIf(1),o.lget(0),o.load32(8),o.lset(2),o.lget(2),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(78),o.ifVoid(),I(),o.end(),o.end(),o.lget(0),o.lget(1),o.op(106),o.lset(0),o.br(0),o.end(),o.end()};l(()=>{o.lget(0),o.lget(3),o.store32(12)}),l(()=>{o.lget(0),o.i32(pe),o.op(106),o.i32(0),o.call(ht)}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.lget(3),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(pe),o.op(106),o.i32(1),o.call(ht),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(pe),o.op(106),o.i32(2),o.call(ht),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(pe),o.op(106),o.call(ln),o.elseOp(),o.lget(4),o.lget(1),o.op(106),o.lset(4),o.end()}),o.lget(4),o.i32(1),o.op(116),o.gset(3),o.gget(3),o.i32(65536),o.op(73),o.ifVoid(),o.i32(65536),o.gset(3),o.end(),o.i32(0),o.gset(2),n&&o.call(Le),ie.push(A([m,m,m,m,m],o))}{let o=new H;o.gget(2),o.gget(3),o.op(78),o.ifVoid(),o.call(pn),o.end(),ie.push(A([],o))}}{let o=new re,l=[];l.push(...$s(X,F,C,Oe.free_raw,vn,Tn,n)),l.push(...ie);let I={mod:c,fnIndex:y=>{let T=Ee.get(y);if(T===void 0)throw new Error(`internal error: unknown function ${y}`);return T},importIndex:y=>{let T=ve.get(y);if(T===void 0)throw new Error(`internal error: missing import ${y}`);return T},helperIndex:y=>X[y],dropIndex:qe,cloneIndex:Ct,literalPtr:y=>{let T=x.get(y);if(T===void 0)throw new Error("internal error: missing string literal");return T},importNames:Ce,fnTypeIndex:y=>{let T=xn.get(y);if(T===void 0)throw new Error(`internal error: no closure type for ${y}`);return T},closureInfo:y=>{let T=mn.get(y);if(!T)throw new Error(`internal error: no closure entry for ${y}`);return T},closureDirect:y=>gn.get(y)??null,eqIndex:y=>{let T=Mt.get(y);if(T===void 0)throw new Error(`internal error: no eq helper for ${y}`);return T},hashIndex:y=>{let T=Ot.get(y);if(T===void 0)throw new Error(`internal error: no hash helper for ${y}`);return T},keyTablePos:y=>{let T=En.get(y);return T?{hashTablePos:T.hashTablePos,eqTablePos:T.eqTablePos}:null},typeKind:ms,closureKind:y=>In.get(y)??0,gcMaybeIndex:()=>cn};for(let y of c.functions){let T=new Xt(y,I);T.gcMaybe(),T.block(y.body),l.push(T.finish())}for(let y of Ae){if(y.wrapperIdx!==null){let U=new H;for(let K=0;K<y.target.params.length;K++)U.lget(1+K);U.call(Ee.get(y.target.name)),l.push(A([],U))}let T=new H,P=y.target.captures??[];for(let U=0;U<P.length;U++){let K=P[U];ue(K.type,c)&&(T.lget(0),T.load32(z*(2+U)),T.call(qe(K.type)))}l.push(A([],T))}if(ze){let y=new H;y.lget(0),y.lget(0),y.load32(0),y.op(17),y.uleb(At),y.uleb(0),l.push(A([],y));let T=new H;T.lget(0),T.lget(1),T.lget(0),T.load32(0),T.op(17),T.uleb(Ut),T.uleb(0),l.push(A([],T))}if(Fe){let y=new H;y.lget(0),y.lget(1),y.lget(2),y.lget(0),y.load32(0),y.op(17),y.uleb(jt),y.uleb(0),y.lget(2),y.call(X.drop_string),l.push(A([],y))}if(De){let y=new H;y.lget(0),y.lget(1),y.lget(0),y.load32(0),y.op(17),y.uleb(Jt),y.uleb(0),y.lget(1),y.call(X.drop_string),l.push(A([],y))}for(let y of Ue){let T=new H;T.lget(0),T.call(Ee.get(`${y}$hash`)),l.push(A([],T));let P=new H;P.lget(0),P.lget(1),P.call(Ee.get(`${y}$eq`)),l.push(A([],P))}o.vec(l),ye.push({id:10,data:o.bytes})}{let o=new re;o.uleb(b.length);for(let l of b)o.byte(0),o.byte(65),o.sleb(BigInt(l.ptr),32),o.byte(11),o.vec(l.bytes.map(I=>[I]));ye.push({id:11,data:o.bytes})}let Xe=new re;Xe.raw([0,97,115,109]),Xe.raw([1,0,0,0]);for(let o of ye)Xe.byte(o.id),Xe.uleb(o.data.length),Xe.raw(o.data);return new Uint8Array(Xe.bytes)}function Ns(c){return c.kind==="int"&&c.value===0n}function Gn(c){return c.kind==="int"&&c.value===1n}function Zt(c,e){return c.kind==="var"&&c.name===e}function Qt(c){if(c.kind==="binary"&&c.op==="&&"){let e=Qt(c.left),n=Qt(c.right);return!e||!n||e.indexName!==n.indexName?null:{indexName:e.indexName,lists:new Set([...e.lists,...n.lists])}}return c.kind!=="binary"||c.op!=="<"||c.left.kind!=="var"||c.right.kind!=="builtin"||c.right.name!=="len"||c.right.args.length!==1||c.right.args[0].kind!=="var"?null:{indexName:c.left.name,lists:new Set([c.right.args[0].name])}}function Bs(c,e){return c.kind!=="binary"||c.op!=="+"?!1:!!(Zt(c.left,e)&&Gn(c.right)||Zt(c.right,e)&&Gn(c.left))}function Xn(c,e){switch(c.kind){case"int":case"float":case"bool":case"string":case"var":return;case"call":case"variant":case"builtin":case"web":case"io":for(let n of c.args)e(n);return;case"print":e(c.arg);return;case"unary":e(c.operand);return;case"binary":e(c.left),e(c.right);return;case"struct_lit":for(let n of c.fields)e(n.value);return;case"field":e(c.base);return;case"match":e(c.scrutinee);for(let n of c.arms)e(n.body);return;case"list":for(let n of c.elems)e(n);return;case"index":e(c.base),e(c.index);return;case"if_expr":e(c.cond),e(c.thenExpr),e(c.elseExpr);return;case"push":e(c.list),e(c.value);return;case"closure":for(let n of c.captures)e(n.value);return;case"call_fn":e(c.callee);for(let n of c.args)e(n);return;case"map":case"filter":e(c.list),e(c.fn);return;case"fold":e(c.list),e(c.init),e(c.fn);return;case"try":e(c.expr);return;case"collection":c.base&&e(c.base);for(let n of c.args)e(n);return}}function Ft(c,e){switch(c.kind){case"let":return c.name===e;case"for":return c.varName===e||Vt(c.body,e);case"assign":return c.name===e;case"field_assign":return!1;case"if":return Vt(c.then,e)||c.else!==null&&Vt(c.else,e);case"while":return Vt(c.body,e);case"return":case"break":case"continue":case"expr":return!1}}function Vt(c,e){return c.stmts.some(n=>Ft(n,e))}function Ps(c,e){let n=s=>{if(s.kind==="index"&&s.base.kind==="var"&&e.has(s.base.name))return n(s.index);if(s.kind==="builtin"&&s.name==="len"&&s.args.length===1){let i=s.args[0];if(i.kind==="var"&&e.has(i.name))return!0}if(s.kind==="var"&&e.has(s.name))return!1;let r=!0;return Xn(s,i=>{r&&!n(i)&&(r=!1)}),r};switch(c.kind){case"let":return!e.has(c.name)&&n(c.init);case"for":return!e.has(c.varName)&&n(c.iterable)&&xt(c.body,e);case"assign":return e.has(c.name)?!1:n(c.value);case"field_assign":return c.target.kind==="var"&&e.has(c.target.name)?!1:n(c.target)&&n(c.value);case"if":return n(c.cond)&&xt(c.then,e)&&(c.else===null||xt(c.else,e));case"while":return n(c.cond)&&xt(c.body,e);case"return":return c.value===null||n(c.value);case"break":case"continue":return!0;case"expr":return n(c.expr)}}function xt(c,e){return c.stmts.every(n=>Ps(n,e))}function yt(c,e){let n=s=>{switch(s.kind){case"let":return e.has(s.name);case"for":return e.has(s.varName)||yt(s.body,e);case"if":return yt(s.then,e)||s.else!==null&&yt(s.else,e);case"while":return yt(s.body,e);default:return!1}};return c.stmts.some(n)}function bt(c,e,n){let s=i=>{i.kind==="index"&&i.base.kind==="var"&&e.has(i.base.name)&&Zt(i.index,n)&&(i.unchecked=!0),Xn(i,s)},r=i=>{switch(i.kind){case"let":s(i.init);return;case"assign":s(i.value);return;case"field_assign":s(i.target),s(i.value);return;case"if":s(i.cond),bt(i.then,e,n),i.else&&bt(i.else,e,n);return;case"while":s(i.cond),bt(i.body,e,n);return;case"for":s(i.iterable),bt(i.body,e,n);return;case"return":i.value&&s(i.value);return;case"break":case"continue":return;case"expr":s(i.expr);return}};for(let i of c.stmts)r(i)}function Nt(c){for(let e=0;e<c.stmts.length;e++){let n=c.stmts[e];n.kind==="while"&&Cs(c,e,n),Rs(n)}}function Rs(c){c.kind==="if"?(Nt(c.then),c.else&&Nt(c.else)):(c.kind==="while"||c.kind==="for")&&Nt(c.body)}function Cs(c,e,n){let s=Qt(n.cond);if(!s)return;let r=s.indexName,i=s.lists,a=-1;for(let h=e-1;h>=0;h--){let d=c.stmts[h];if(d.kind==="let"&&d.name===r){a=h;break}if(Ft(d,r))return}if(a<0)return;let p=c.stmts[a];if(p.kind!=="let"||!p.mutable||p.type!=="Int"||!Ns(p.init)||i.has(p.name))return;for(let h=a+1;h<e;h++)if(Ft(c.stmts[h],r))return;let t=n.body;if(t.stmts.length===0)return;let u=t.stmts[t.stmts.length-1];if(!(u.kind!=="assign"||u.name!==r||!Bs(u.value,r))){for(let h=0;h<t.stmts.length-1;h++)if(Ft(t.stmts[h],r))return;yt(t,new Set([r,...i]))||xt(t,i)&&bt(t,i,r)}}function Zn(c){for(let e of c.functions)Nt(e.body)}var Ms=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),Yt=class{constructor(e){N(this,"res");N(this,"functions",[]);N(this,"instances",new Set);N(this,"extraEnums",[]);N(this,"enumNames",new Map);N(this,"enumShapes",new Map);N(this,"extraStructs",new Map);N(this,"tupleParts",new Map);N(this,"tupleStrFns",new Map);N(this,"builtinWrapperCount",0);N(this,"methodRefCount",0);N(this,"freshBind",0);N(this,"boxedNow",new Set);this.res=e}irTypeFrom(e){let n=ne(e);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Map":return`Map<${this.irTypeFrom(n.key)},${this.irTypeFrom(n.value)}>`;case"Set":return`Set<${this.irTypeFrom(n.elem)}>`;case"Tuple":{let s=n.elems.map(i=>this.irTypeFrom(i)),r=`__Tuple_${s.map(i=>i.replace(/[^A-Za-z0-9]/g,"_")).join("__")}`;if(!this.extraStructs.has(r)){this.tupleParts.set(r,s);let i={name:r,fields:s.map((a,p)=>({name:`_${p}`,type:a}))};this.extraStructs.set(r,i)}return r}case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${k(n)} to IR`)}}irType(e,n){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(Z(e,n))}typeKey(e){return k(ne(e))}mangleType(e){let n=ne(e);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Map"?`Map_${this.mangleType(n.key)}_${this.mangleType(n.value)}`:n.kind==="Set"?`Set_${this.mangleType(n.elem)}`:n.kind==="Tuple"?`Tuple_${n.elems.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:k(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(e){if(e.args.length===0)return e.name;let n=this.typeKey(e),s=this.enumNames.get(n);if(s)return s;let r=`${e.name}__${e.args.map(t=>this.mangleType(t)).join("__")}`;this.enumNames.set(n,r);let i=this.res.enums.get(e.name);if(!i||!i.typeParams)throw new Error(`internal error: cannot specialize enum ${e.name}`);let a=new Map;i.typeParams.forEach((t,u)=>a.set(t,e.args[u]??D()));let p=i.variants.map(t=>({name:t.name,fields:t.fields.map(u=>Z(u,a))}));return this.enumShapes.set(r,{base:e.name,variants:p}),this.extraEnums.push({name:r,variants:p.map(t=>({name:t.name,fields:t.fields.map(u=>this.irTypeFrom(u))}))}),r}enumShape(e){let n=this.enumShapes.get(e);if(n)return n;let s=this.res.enums.get(e);if(!s)throw new Error(`internal error: unknown enum ${e}`);return{base:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields}))}}matchPattern(e,n,s){let r=S(e),i=ne(n);if(r.kind==="Param"){s.set(r.name,i);return}if(r.kind==="List"&&i.kind==="List"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Map"&&i.kind==="Map"&&(this.matchPattern(r.key,i.key,s),this.matchPattern(r.value,i.value,s)),r.kind==="Set"&&i.kind==="Set"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Tuple"&&i.kind==="Tuple")for(let a=0;a<r.elems.length&&a<i.elems.length;a++)this.matchPattern(r.elems[a],i.elems[a],s);if(r.kind==="Fn"&&i.kind==="Fn"){for(let a=0;a<r.params.length&&a<i.params.length;a++)this.matchPattern(r.params[a],i.params[a],s);this.matchPattern(r.ret,i.ret,s)}}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(i=>this.irTypeFrom(i))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return e.push(...this.extraStructs.values()),{functions:this.functions,structs:e,enums:[...n,...this.extraEnums]}}buildFunction(e,n,s){let r=e.params.map((h,d)=>({name:e.paramNames[d],type:this.irType(h,s)})),i=this.irType(e.returnType,s),a=this.boxedNow,p=new Set(this.res.boxedLocals.get(e)??[]);for(let h of e.captures)h.boxed&&p.add(h.name);this.boxedNow=p;let t=this.block(e.decl.body,s);this.boxedNow=a;let u={name:n,params:r,returnType:i,body:t,pos:e.decl.name.pos};return e.captures.length>0&&(u.captures=e.captures.map(h=>{let d=this.irType(h.type,s);return{name:h.name,type:h.boxed?`List<${d}>`:d}})),u}instantiate(e,n,s){let r=`${e.name}$${n.map(p=>this.typeKey(p)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let i=new Map;e.typeParams.forEach((p,t)=>i.set(p,ne(n[t])));let a={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(a),Object.assign(a,this.buildFunction(e,r,i)),r}block(e,n){let s=[];for(let r of e.stmts)r.kind!=="nested_fn"&&s.push(...this.stmt(r,n));return{stmts:s}}ifStmt(e,n){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,n):s={stmts:[...this.stmt(e.else,n)]}),{kind:"if",cond:this.expr(e.cond,n),then:this.block(e.then,n),else:s,pos:e.pos}}destructurePattern(e,n,s,r){if(e.kind==="wildcard")return[];if(e.kind==="name")return[{kind:"let",name:e.name.name,mutable:s,type:B(n),init:n,pos:e.name.pos}];let i=B(n),a=this.tupleParts.get(i);if(!a)throw new Error(`internal error: cannot destructure non-tuple IR type ${i}`);let p=[];for(let t=0;t<e.elems.length;t++){let u={kind:"field",base:n,field:`_${t}`,type:a[t],pos:r};if(e.elems[t].kind==="tuple"){let h=`__pat_${this.freshBind++}`;p.push({kind:"let",name:h,mutable:!1,type:a[t],init:u,pos:r}),p.push(...this.destructurePattern(e.elems[t],{kind:"var",name:h,type:a[t],pos:r},s,r))}else p.push(...this.destructurePattern(e.elems[t],u,s,r))}return p}stmt(e,n){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,n),r=e.kind==="var";if(e.pattern.kind==="name"){let t=e.pattern.name.name;if(this.boxedNow.has(t)){let u=B(s),h=`List<${u}>`,d={kind:"list",elems:[s],elemType:u,type:h,pos:e.init.pos};return[{kind:"let",name:t,mutable:r,type:h,init:d,pos:e.pattern.name.pos}]}return[{kind:"let",name:e.pattern.name.name,mutable:r,type:B(s),init:s,pos:e.pattern.name.pos}]}if(e.pattern.kind==="wildcard")return[{kind:"expr",expr:s,pos:e.pos}];let i=`__pat_${this.freshBind++}`,a={kind:"let",name:i,mutable:!1,type:B(s),init:s,pos:e.pos},p={kind:"var",name:i,type:B(s),pos:e.pos};return[a,...this.destructurePattern(e.pattern,p,r,e.pos)]}case"assign":{let s=this.expr(e.value,n),r=e.target;if(r.kind==="field"){let i=this.expr(r,n);return[{kind:"field_assign",target:i,field:r.field.name,fieldType:B(i),value:s,pos:e.pos}]}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");if(this.boxedNow.has(r.name)){let i=B(s),a=`List<${i}>`,p={kind:"var",name:r.name,type:a,pos:r.pos},t={kind:"int",value:0n,pos:e.pos};return[{kind:"expr",expr:{kind:"list_set",list:p,index:t,value:s,elemType:i,pos:e.pos},pos:e.pos}]}return[{kind:"assign",name:r.name,type:B(s),value:s,pos:e.pos}]}case"if":return[this.ifStmt(e,n)];case"while":return[{kind:"while",cond:this.expr(e.cond,n),body:this.block(e.body,n),pos:e.pos}];case"for":{let s=this.expr(e.iterable,n),r=te(B(s));if(r===null)throw new Error("internal error: for loop over a non-list");let i=this.block(e.body,n);if(e.pattern.kind==="name")return[{kind:"for",varName:e.pattern.name.name,varType:r,iterable:s,body:i,pos:e.pos}];let a=`__for_${this.freshBind++}`,p={kind:"var",name:a,type:r,pos:e.pos},t=e.pattern.kind==="tuple"?this.destructurePattern(e.pattern,p,!1,e.pos):[];return[{kind:"for",varName:a,varType:r,iterable:s,body:{stmts:[...t,...i.stmts]},pos:e.pos}]}case"return":{if(!e.value)return[{kind:"return",value:null,valueType:"Unit",pos:e.pos}];let s=this.expr(e.value,n);return[{kind:"return",value:s,valueType:B(s),pos:e.pos}]}case"break":return[{kind:"break",pos:e.pos}];case"continue":return[{kind:"continue",pos:e.pos}];case"expr_stmt":return[{kind:"expr",expr:this.expr(e.expr,n),pos:e.pos}];case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,n){return this.irType(this.res.exprTypes.get(e),n)}instantiateCall(e,n,s){let r=this.res.callTargets.get(e),i=this.res.callTypeArgs.get(e);if(i){let t=i.map(u=>ne(Z(u,s)));return this.instantiate(r,t,e.pos)}let a=new Map;for(let t=0;t<r.params.length;t++){let u=Z(this.res.exprTypes.get(e.args[t]),s);this.matchPattern(r.params[t],u,a)}let p=r.typeParams.map(t=>{let u=a.get(t);if(!u)throw new Error(`internal error: cannot infer type parameter ${t} of ${r.name}`);return ne(u)});return this.instantiate(r,p,e.pos)}makeClosure(e,n,s,r,i){let a=e.captures.map(p=>{let t=this.irType(p.type,r),u=p.boxed?`List<${t}>`:t;return{name:p.name,type:u,value:{kind:"var",name:p.name,type:u,pos:s}}});return{kind:"closure",fnName:i??e.name,fnType:n,captures:a,type:n,pos:s}}concatExpr(e,n,s){return{kind:"binary",op:"+",left:e,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(e,n,s){let r=this.expr(e.base,s),i=this.exprType(e,s),a=e.method.name;if(a!=="unwrap"&&a!=="expect")return this.optionResultMethod(e,n,r,i,s);let p=` at ${e.method.pos.file}:${e.method.pos.line}`,t=n.name==="Option",u=`__unwrap_${this.freshBind++}`,h={kind:"var",name:u,type:i,pos:e.pos},d;if(a==="unwrap")if(t)d={kind:"string",value:`called unwrap on Option::None${p}`,pos:e.pos};else if(this.irTypeFrom(n.args[1]??D())==="String"){let F={kind:"var",name:u,type:"String",pos:e.pos};d=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:e.pos},F,e.pos),{kind:"string",value:p,pos:e.pos},e.pos)}else d={kind:"string",value:`called unwrap on Result::Err${p}`,pos:e.pos};else{let $=this.expr(e.args[0],s);if(t)d=this.concatExpr($,{kind:"string",value:p,pos:e.pos},e.pos);else if(this.irTypeFrom(n.args[1]??D())==="String"){let C={kind:"var",name:u,type:"String",pos:e.pos},E=this.concatExpr($,{kind:"string",value:": ",pos:e.pos},e.pos);d=this.concatExpr(this.concatExpr(E,C,e.pos),{kind:"string",value:p,pos:e.pos},e.pos)}else d=this.concatExpr($,{kind:"string",value:p,pos:e.pos},e.pos)}let g={kind:"builtin",name:"panic",args:[d],argTypes:["String"],type:i,pos:e.method.pos},x=t?"Some":"Ok",b=t?"None":"Err",L=t?"String":this.irTypeFrom(n.args[1]??D());return{kind:"match",scrutinee:r,scrutineeType:B(r),arms:[{variant:x,variantIndex:0,bindings:[{name:u,type:i}],body:h},{variant:b,variantIndex:1,bindings:t?[]:[{name:u,type:L}],body:g}],type:i,pos:e.pos}}irVariant(e,n,s,r,i,a){return{kind:"variant",enumName:e,variant:n,variantIndex:s,args:r,type:i,pos:a}}applyFn(e,n,s,r){let i=B(e);return{kind:"call_fn",callee:e,fnType:i,args:[n],type:s,pos:r}}optionResultMethod(e,n,s,r,i){let a=e.method.name,p=n.name==="Option",t=B(s),u=p?this.irTypeFrom(n.args[0]??D()):this.irTypeFrom(n.args[0]??D()),h=p?"Unit":this.irTypeFrom(n.args[1]??D()),d=p?"Some":"Ok",g=p?"None":"Err",x=ne(Z(this.res.exprTypes.get(e),i)),b=x.kind==="Enum"&&x.args.length>0?this.irTypeFrom(x.args[0]):r,L=x.kind==="Enum"&&x.args.length>1?this.irTypeFrom(x.args[1]):h,$=e.pos,F=(J,R,Q,Ce)=>({variant:J,variantIndex:R,bindings:Q,body:Ce}),C=`__or_${this.freshBind++}`,E=`__or_e_${this.freshBind++}`,w={kind:"var",name:C,type:u,pos:$},v={kind:"var",name:E,type:h,pos:$},M=J=>({kind:"bool",value:J,pos:$}),V=`__or_none_${this.freshBind++}`,G={kind:"var",name:V,type:"Unit",pos:$},W=J=>({kind:"match",scrutinee:s,scrutineeType:t,arms:J,type:r,pos:$});if(a==="unwrap_or"){let J=this.expr(e.args[0],i);return W(p?[F(d,0,[{name:C,type:u}],w),F(g,1,[],J)]:[F(d,0,[{name:C,type:u}],w),F(g,1,[{name:E,type:h}],J)])}if(a==="is_some"||a==="is_none"){let J=a==="is_some";return W([F("Some",0,[{name:V,type:u}],M(J)),F("None",1,[],M(!J))])}if(a==="is_ok"||a==="is_err"){let J=a==="is_ok";return W([F("Ok",0,[{name:V,type:u}],M(J)),F("Err",1,[{name:V,type:h}],M(!J))])}if(a==="map"){let J=this.expr(e.args[0],i);if(p){let Q=this.applyFn(J,w,b,$);return W([F("Some",0,[{name:C,type:u}],this.irVariant(r,"Some",0,[Q],r,$)),F("None",1,[],this.irVariant(r,"None",1,[],r,$))])}let R=this.applyFn(J,w,b,$);return W([F("Ok",0,[{name:C,type:u}],this.irVariant(r,"Ok",0,[R],r,$)),F("Err",1,[{name:E,type:h}],this.irVariant(r,"Err",1,[v],r,$))])}if(a==="map_err"){let J=this.expr(e.args[0],i),R=this.applyFn(J,v,L,$);return W([F("Ok",0,[{name:C,type:u}],this.irVariant(r,"Ok",0,[w],r,$)),F("Err",1,[{name:E,type:h}],this.irVariant(r,"Err",1,[R],r,$))])}if(a==="and_then"){let J=this.expr(e.args[0],i);if(p){let Q=this.applyFn(J,w,r,$);return W([F("Some",0,[{name:C,type:u}],Q),F("None",1,[],this.irVariant(r,"None",1,[],r,$))])}let R=this.applyFn(J,w,r,$);return W([F("Ok",0,[{name:C,type:u}],R),F("Err",1,[{name:E,type:h}],this.irVariant(r,"Err",1,[v],r,$))])}if(a==="ok_or"){let J=this.expr(e.args[0],i);return W([F("Some",0,[{name:C,type:u}],this.irVariant(r,"Ok",0,[w],r,$)),F("None",1,[],this.irVariant(r,"Err",1,[J],r,$))])}throw new Error(`internal error: unknown Option/Result method ${a}`)}tupleStrFn(e,n){let s=this.tupleStrFns.get(e);if(s)return s;let r=this.tupleParts.get(e);if(!r)throw new Error(`internal error: ${e} is not a tuple struct`);let i=`__vel_tuple_str_${this.tupleStrFns.size}`;this.tupleStrFns.set(e,i);let a={kind:"var",name:"__t",type:e,pos:n},p=[{kind:"string",value:"(",pos:n}];for(let h=0;h<r.length;h++){h>0&&p.push({kind:"string",value:", ",pos:n});let d={kind:"field",base:a,field:`_${h}`,type:r[h],pos:n};this.tupleParts.has(r[h])?p.push(this.tupleStrCall(d,n)):p.push({kind:"builtin",name:"str",args:[d],argTypes:[r[h]],type:"String",pos:n})}p.push({kind:"string",value:")",pos:n});let t=p[0];for(let h=1;h<p.length;h++)t=this.concatExpr(t,p[h],n);let u={name:i,params:[{name:"__t",type:e}],returnType:"String",body:{stmts:[{kind:"return",value:t,valueType:"String",pos:n}]},pos:n};return this.functions.push(u),i}tupleStrCall(e,n){let s=B(e);return{kind:"call",name:this.tupleStrFn(s,n),args:[e],type:"String",pos:n}}makeBuiltinClosure(e,n,s){let{params:r,ret:i}=He(n),a=r.map((d,g)=>`__bp${g}`),p=r.map((d,g)=>({kind:"var",name:a[g],type:d,pos:s})),t=`__vel_builtin_${e}_${this.builtinWrapperCount++}`,u;if(e==="print")u={kind:"print",arg:p[0],argType:r[0],pos:s};else if(e==="push"){let d=te(r[0]);if(d===null)throw new Error("internal error: push builtin value without a list");u={kind:"push",list:p[0],value:p[1],elemType:d,pos:s}}else if(e==="map"||e==="filter"){let d=te(r[0]);if(d===null)throw new Error(`internal error: ${e} builtin value without a list`);let g=r[1];if(e==="map"){let x=te(i);if(x===null)throw new Error("internal error: map builtin value without a list result");u={kind:"map",list:p[0],fn:p[1],fnType:g,elemType:d,outType:x,type:i,pos:s}}else u={kind:"filter",list:p[0],fn:p[1],fnType:g,elemType:d,type:i,pos:s}}else if(e==="fold"){let d=te(r[0]);if(d===null)throw new Error("internal error: fold builtin value without a list");u={kind:"fold",list:p[0],init:p[1],fn:p[2],fnType:r[2],elemType:d,accType:r[1],type:i,pos:s}}else u={kind:"builtin",name:e==="to_string"?"str":e,args:p,argTypes:r,type:i,pos:s};let h=i==="Unit"?[{kind:"expr",expr:u,pos:s}]:[{kind:"return",value:u,valueType:i,pos:s}];return this.functions.push({name:t,params:r.map((d,g)=>({name:a[g],type:d})),returnType:i,body:{stmts:h},pos:s}),{kind:"closure",fnName:t,fnType:n,captures:[],type:n,pos:s}}makeMethodRefClosure(e,n,s){let r=this.exprType(e,s),i=this.expr(e.base,s),a=B(i),p=n.params.slice(1).map((x,b)=>({name:`__mp${b}`,type:this.irType(x,s)})),t=this.irType(n.returnType,s),u=`__vel_mref_${this.methodRefCount++}`,h={kind:"var",name:"__self",type:a,pos:e.pos},d=p.map(x=>({kind:"var",name:x.name,type:x.type,pos:e.pos})),g={kind:"call",name:n.name,args:[h,...d],type:t,pos:e.pos};return this.functions.push({name:u,params:p,returnType:t,body:{stmts:[{kind:"return",value:g,valueType:t,pos:e.pos}]},captures:[{name:"__self",type:a}],pos:e.pos}),{kind:"closure",fnName:u,fnType:r,captures:[{name:"__self",type:a,value:i}],type:r,pos:e.pos}}expr(e,n){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":{if(this.res.builtinValues.get(e))return this.makeBuiltinClosure(e.name,this.exprType(e,n),e.pos);let r=this.res.genericRefs.get(e);if(r){let a=r.typeArgs.map(t=>ne(Z(t,n))),p=this.instantiate(r.sig,a,e.pos);return this.makeClosure(r.sig,this.exprType(e,n),e.pos,n,p)}let i=this.res.fnRefs.get(e);if(i)return this.makeClosure(i,this.exprType(e,n),e.pos,n);if(this.boxedNow.has(e.name)){let a=this.exprType(e,n),p=`List<${a}>`,t={kind:"var",name:e.name,type:p,pos:e.pos},u={kind:"int",value:0n,pos:e.pos};return{kind:"index",base:t,index:u,baseType:p,elemType:a,type:a,pos:e.pos}}return{kind:"var",name:e.name,type:this.exprType(e,n),pos:e.pos}}case"method_call":{let s=this.res.fieldCalls.get(e);if(s){let h={kind:"field",base:this.expr(e.base,n),field:e.method.name,type:this.irType(s,n),pos:e.method.pos},d=e.args.map(g=>this.expr(g,n));return{kind:"call_fn",callee:h,fnType:B(h),args:d,type:this.exprType(e,n),pos:e.pos}}let r=S(this.res.exprTypes.get(e.base));if(r.kind==="Enum"&&(r.name==="Result"||r.name==="Option"))return this.unwrapExpr(e,r,n);let i=ne(Z(this.res.exprTypes.get(e.base),n));if(i.kind==="List"&&(e.method.name==="map"||e.method.name==="filter"||e.method.name==="fold")){let u=this.expr(e.base,n),h=this.irTypeFrom(i.elem),d=this.exprType(e,n);if(e.method.name==="fold"){let b=this.expr(e.args[0],n),L=this.expr(e.args[1],n);return{kind:"fold",list:u,init:b,fn:L,fnType:B(L),elemType:h,accType:B(b),type:d,pos:e.pos}}let g=this.expr(e.args[0],n),x=B(g);if(e.method.name==="map"){let b=He(x).ret;return{kind:"map",list:u,fn:g,fnType:x,elemType:h,outType:b,type:d,pos:e.pos}}return{kind:"filter",list:u,fn:g,fnType:x,elemType:h,type:d,pos:e.pos}}if(i.kind==="Map"||i.kind==="Set"){let u=i.kind==="Map"?"map":"set",h=i.kind==="Map"?this.irTypeFrom(i.key):this.irTypeFrom(i.elem),d=i.kind==="Map"?this.irTypeFrom(i.value):"Bool",g=e.method.name;return{kind:"collection",container:u,op:g,base:this.expr(e.base,n),args:e.args.map(x=>this.expr(x,n)),keyType:h,valueType:d,type:this.exprType(e,n),pos:e.pos}}let a=this.res.methodCalls.get(e),p=this.expr(e.base,n),t=e.args.map(u=>this.expr(u,n));return{kind:"call",name:a.name,args:[p,...t],type:this.exprType(e,n),pos:e.pos}}case"call":{if(e.calleeExpr){let u=e.args.map(g=>this.expr(g,n)),h=this.expr(e.calleeExpr,n),d=B(h);return{kind:"call_fn",callee:h,fnType:d,args:u,type:this.exprType(e,n),pos:e.pos}}if(e.callee==="print"){let u=this.expr(e.args[0],n);return this.tupleParts.has(B(u))?{kind:"print",arg:this.tupleStrCall(u,e.pos),argType:"String",pos:e.pos}:{kind:"print",arg:u,argType:B(u),pos:e.pos}}if((e.callee==="str"||e.callee==="to_string")&&e.args.length===1){let u=this.expr(e.args[0],n);if(this.tupleParts.has(B(u)))return this.tupleStrCall(u,e.pos)}if(e.callee==="push"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=te(B(u));if(d===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:u,value:h,elemType:d,pos:e.pos}}if(Ms.has(e.callee)){let u=e.args.map(h=>this.expr(h,n));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:u,argTypes:u.map(h=>B(h)),type:this.exprType(e,n),pos:e.pos}}if(e.callee==="map"||e.callee==="filter"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=B(h),g=te(B(u));if(g===null)throw new Error("internal error: map/filter over a non-list");let x=this.exprType(e,n);if(e.callee==="map"){let b=He(d).ret;return{kind:"map",list:u,fn:h,fnType:d,elemType:g,outType:b,type:x,pos:e.pos}}return{kind:"filter",list:u,fn:h,fnType:d,elemType:g,type:x,pos:e.pos}}if(e.callee==="fold"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=this.expr(e.args[2],n),g=B(d),x=te(B(u));if(x===null)throw new Error("internal error: fold over a non-list");let b=B(h);return{kind:"fold",list:u,init:h,fn:d,fnType:g,elemType:x,accType:b,type:this.exprType(e,n),pos:e.pos}}let s=e.args.map(u=>this.expr(u,n)),r=this.res.webCalls.get(e);if(r!==void 0)return{kind:"web",op:r,args:s,type:this.exprType(e,n),pos:e.pos};let i=this.res.ioCalls.get(e);if(i!==void 0)return{kind:"io",op:i,args:s,type:this.exprType(e,n),pos:e.pos};let a=this.res.valueCalls.get(e);if(a!==void 0){let u=this.irType(a,n);return{kind:"call_fn",callee:{kind:"var",name:e.callee,type:u,pos:e.calleePos},fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}let p=this.res.callTargets.get(e);if(p.captures.length>0){let u=this.irType({kind:"Fn",params:p.params,ret:p.returnType},n);return{kind:"call_fn",callee:this.makeClosure(p,u,e.calleePos,n),fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}return{kind:"call",name:p.typeParams.length>0?this.instantiateCall(e,s,n):p.name,args:s,type:this.exprType(e,n),pos:e.pos}}case"unary":{let s=this.expr(e.operand,n);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,n),operandType:B(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,n),r=this.expr(e.right,n),i=this.res.tensorBinary.get(e);if(i!==void 0){let a=i==="scale_rev";return{kind:"call",name:Ye+(a?"scale":i),args:a?[r,s]:[s,r],type:this.exprType(e,n),pos:e.pos}}if(e.op==="=="||e.op==="!="){let a=ne(Z(this.res.exprTypes.get(e.left),n));if(a.kind==="List"||a.kind==="Map"||a.kind==="Set"||a.kind==="Tuple"){let p={kind:"builtin",name:"eq",args:[s,r],argTypes:[B(s),B(r)],type:"Bool",pos:e.pos};return e.op==="=="?p:{kind:"unary",op:"!",operand:p,type:"Bool",operandType:"Bool",pos:e.pos}}}return{kind:"binary",op:e.op,left:s,right:r,type:this.exprType(e,n),operandType:B(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),r=e.fields.map(i=>{let a=s.fields.find(p=>p.name===i.name.name);return{name:i.name.name,type:this.irType(a.type,n),value:this.expr(i.value,n)}});return{kind:"struct_lit",name:e.structName,fields:r,type:e.structName,pos:e.pos}}case"field":{let s=this.res.methodRefs.get(e);if(s)return this.makeMethodRefClosure(e,s,n);let r=this.expr(e.base,n),i=/^[0-9]+$/.test(e.field.name)?`_${e.field.name}`:e.field.name;return{kind:"field",base:r,field:i,type:this.exprType(e,n),pos:e.pos}}case"tuple":{let s=this.exprType(e,n),r=this.tupleParts.get(s);if(!r)throw new Error(`internal error: tuple expression has non-tuple type ${s}`);let i=e.elems.map((a,p)=>({name:`_${p}`,type:r[p],value:this.expr(a,n)}));return{kind:"struct_lit",name:s,fields:i,type:s,pos:e.pos}}case"fn_expr":{let s=this.res.lambdaSigs.get(e);if(!s)throw new Error("internal error: anonymous function has no signature");let r=this.exprType(e,n);return this.makeClosure(s,r,e.pos,n)}case"variant":{let s=ne(Z(this.res.exprTypes.get(e),n));if(s.kind==="Map"||s.kind==="Set"){let t=s.kind==="Map"?"map":"set",u=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),h=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:t,op:"new",base:null,args:[],keyType:u,valueType:h,type:this.irTypeFrom(s),pos:e.pos}}let r=this.exprType(e,n),a=this.enumShape(r).variants.findIndex(t=>t.name===e.variant.name),p=e.args.map(t=>this.expr(t,n));return{kind:"variant",enumName:r,variant:e.variant.name,variantIndex:a,args:p,type:r,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,n),r=B(s),i=this.enumShape(r),a=e.arms.map(p=>{let t=i.variants.findIndex(d=>d.name===p.pattern.variant.name),u=i.variants[t],h=p.pattern.bindings.map((d,g)=>({name:d.name,type:this.irType(u.fields[g],n)}));return{variant:u.name,variantIndex:t,bindings:h,body:this.expr(p.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:a,type:this.exprType(e,n),pos:e.pos}}case"try":{let s=this.expr(e.expr,n),r=B(s),i=S(this.res.exprTypes.get(e.expr));if(i.kind!=="Enum"||i.name!=="Result"&&i.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:r,enumKind:i.name==="Result"?"result":"option",type:this.exprType(e,n),pos:e.pos}}case"list":{let s=this.exprType(e,n),r=te(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(i=>this.expr(i,n)),elemType:r,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,n),r=this.expr(e.index,n),i=B(s),a=te(i);if(a===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:i,elemType:a,type:this.exprType(e,n),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,n),r=this.expr(e.thenExpr,n),i=this.expr(e.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:i,type:this.exprType(e,n),pos:e.pos}}case"interp":{let s=[];for(let i of e.parts)if(typeof i=="string")s.push({kind:"string",value:i,pos:e.pos});else{let a=this.expr(i,n);B(a)==="String"?s.push(a):this.tupleParts.has(B(a))?s.push(this.tupleStrCall(a,i.pos)):s.push({kind:"builtin",name:"str",args:[a],argTypes:[B(a)],type:"String",pos:i.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let r=s[0];for(let i=1;i<s.length;i++){let a=s[i];r={kind:"binary",op:"+",left:r,right:a,type:"String",operandType:"String",pos:e.pos}}return r}}}};function Qn(c){let e=new Yt(c).build();return Zn(e),e}function Bt(c){return!1}function Yn(c){throw new Error("file imports are not available in the browser playground")}function ot(...c){let e="";for(let s of c)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(e.startsWith("/")?"/":"")+n.join("/")}function lt(c){let e=c.lastIndexOf("/");return e<0?".":e===0?"/":c.slice(0,e)}function pt(c){let e=c.lastIndexOf("/");return e<0?c:c.slice(e+1)}function es(c){return String(c).replace(/^file:\/\//,"")}var Os={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function As(c){return Os[c]}function ts(c,e){let n=[],s=e.length,r=0,i=1,a=1,p=()=>({file:c,line:i,col:a,offset:r}),t=()=>{let h=e[r];return r+=1,h===`
`?(i+=1,a=1):a+=1,h},u=(h,d,g,x,b)=>{let L={kind:h,text:e.slice(x,r),line:d,col:g,offset:x,endOffset:r,endCol:a};b!==void 0&&(L.str=b),n.push(L)};for(;r<s;){let h=e[r];if(h===" "||h==="	"||h==="\r"){t();continue}if(h===`
`){let b=i,L=a,$=r;t(),u("newline",b,L,$);continue}if(h==="/"&&e[r+1]==="/"){for(;r<s&&e[r]!==`
`;)t();continue}if(h==="/"&&e[r+1]==="*"){let b=p();t(),t();let L=!1;for(;r<s;){if(e[r]==="*"&&e[r+1]==="/"){t(),t(),L=!0;break}t()}if(!L)throw f("E0104","unterminated block comment",b,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(h)){let b=i,L=a,$=r;for(;r<s&&/[A-Za-z0-9_]/.test(e[r]);)t();let F=e.slice($,r),C=As(F);u(C??"ident",b,L,$);continue}if(/[0-9]/.test(h)){let b=i,L=a,$=r;if(n[n.length-1]?.kind==="."){for(;r<s&&/[0-9_]/.test(e[r]);)t();u("int",b,L,$);continue}let F=!1,C=()=>{for(;r<s&&/[0-9_]/.test(e[r]);)t()};if(C(),e[r]==="."&&/[0-9]/.test(e[r+1]??"")&&(F=!0,t(),C()),e[r]==="e"||e[r]==="E"){let w=e[r+1]??"",v=e[r+2]??"";(/[0-9]/.test(w)||(w==="+"||w==="-")&&/[0-9]/.test(v))&&(F=!0,t(),(e[r]==="+"||e[r]==="-")&&t(),C())}if(r<s&&/[A-Za-z_]/.test(e[r]))throw f("E0105","invalid number literal",{file:c,line:b,col:L,offset:$},r-$,"numbers cannot contain letters; use `_` to separate digits");let E=e.slice($,r);if(/__|^_|_$|_\.|\._/.test(E))throw f("E0105","invalid number literal",{file:c,line:b,col:L,offset:$},E.length,"`_` can only separate digits");u(F?"float":"int",b,L,$);continue}if(h==='"'){let b=i,L=a,$=r;t();let F="",C=!1;for(;r<s;){let E=e[r];if(E==='"'){t(),C=!0;break}if(E===`
`)break;if(E==="\\"){let w=i,v=a,M=r;if(t(),r>=s)break;let V=t();switch(V){case"{":F+="\uE001";break;case"}":F+="\uE002";break;case"n":F+=`
`;break;case"t":F+="	";break;case"r":F+="\r";break;case"\\":F+="\\";break;case'"':F+='"';break;case"0":F+="\0";break;default:throw f("E0103",`invalid escape sequence \`\\${V}\``,{file:c,line:w,col:v,offset:M},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}F+=t()}if(!C)throw f("E0102","unterminated string literal",{file:c,line:b,col:L,offset:$},1,'add a closing `"` on the same line');u("string",b,L,$,F);continue}let d=e.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(d)){let b=i,L=a,$=r;t(),t(),u(d,b,L,$);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(h)){let b=i,L=a,$=r;t(),u(h,b,L,$);continue}throw f("E0101",`unexpected character \`${h}\``,p(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:i,col:a,offset:r,endOffset:r,endCol:a}),n}var ns=["pub"],ss={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function xe(c,e){return c==="eof"?"end of file":c==="newline"?"end of line":c==="string"?"a string":c==="ident"?`\`${e}\``:`\`${e}\``}var Pt=class{constructor(e,n){N(this,"tokens");N(this,"i",0);N(this,"file");N(this,"noStructLit",!1);this.file=e,this.tokens=ts(e,n)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,n,s){let r=this.peek();if(r.kind===e)return this.advance();throw f("E0201",`expected ${n}, found ${xe(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(e){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw ns.includes(n.kind)||n.kind==="match"?f("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):f("E0201",`expected ${e}, found ${xe(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let e=[],n=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw f("E0202",`expected a newline after the import, found ${xe(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let a=this.advance();r=this.posOf(a),this.expect("[","`[` after `#`");let p=this.peek();if(p.kind!=="ident"||p.text!=="test")throw f("E0202",`unknown attribute \`${p.text}\``,this.posOf(p),Math.max(1,p.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let i=this.peek();if(i.kind==="fn"){let a=this.parseFn();s&&(a.test=!0),n.push(a)}else if(i.kind==="struct"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(i.kind==="enum"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`"):i.kind==="import"?f("E0203","imports must come before other items",this.posOf(i),i.text.length,"move all `import` lines to the top of the file"):i.kind==="as"?f("E0203","`as` is only used in `import name as alias`",this.posOf(i),i.text.length):ns.includes(i.kind)?f("E0203",`\`${i.text}\` declarations are planned and not supported yet`,this.posOf(i),i.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):f("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(i),Math.max(1,i.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let a=this.peek();throw f("E0202",`expected a newline after the declaration, found ${xe(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}this.skipSeparators()}return{imports:e,items:n}}parseImport(){let e=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let i=this.check("::")?"::":"/";this.advance();let a=this.expectIdent("a module name part after `::`");s+=i+a.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let r=null;return this.check("as")&&(this.advance(),r=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:r,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let a=this.parseType();if(s.push({name:i,type:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the field, found ${xe(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseEnum(){let e=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let i=this.expectIdent("a variant name"),a=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:i,fields:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the variant, found ${xe(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseFn(){let e=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let t=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let u=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:t,type:u,pos:t.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let t=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let u=this.parseType();if(i.push({name:t,type:u,pos:t.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let a=null;this.match("->")&&(this.skipNewlines(),a=this.parseType()),this.skipNewlines();let p=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:r,params:i,returnType:a,body:p,pos:this.posOf(e),endCol:p.endCol}}parseType(){let e=this.peek();if(e.kind==="("){let i=this.advance(),a=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let p=this.expect(")","`)` to close the tuple type");if(a.length<2)throw f("E0329","a tuple type needs at least two element types",this.posOf(i),1,"write `(Int, String)`; a single type in parentheses is just that type");return{name:"tuple",args:a,pos:this.posOf(i),endCol:p.endCol}}if(e.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let a=this.parseType();return{name:"fn",args:i,fnReturn:a,pos:this.posOf(e),endCol:e.endCol}}if(e.kind!=="ident")throw f("E0201",`expected a type, found ${xe(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[e.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let r=this.parseStmt();if(n.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let i=this.peek();throw f("E0202",`expected a newline or \`;\` after the statement, found ${xe(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw f("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw f("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.advance(),i={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let a={kind:"field",base:s,field:i,pos:this.posOf(e)},p=this.parseExpr();return{kind:"assign",target:a,value:p,pos:this.posOf(e)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let e=this.expect("for","`for`"),n=this.parseBindPattern("a loop variable or tuple pattern");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let i=this.parseBlock();return{kind:"for",pattern:n,iterable:r,body:i,pos:this.posOf(e),endCol:e.endCol}}parseBindPattern(e){if(this.peek().kind==="("){let r=this.advance(),i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseBindPattern("a binding name or nested tuple pattern")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let a=this.expect(")","`)` to close the tuple pattern");if(i.length<2)throw f("E0329","a tuple pattern needs at least two slots",this.posOf(r),1,"write `(a, b)`; use a plain name to bind one value");return{kind:"tuple",elems:i,pos:this.posOf(r)}}let s=this.expectIdent(e);return s.name==="_"?{kind:"wildcard",pos:s.pos}:{kind:"name",name:s,pos:s.pos}}parseLet(){let e=this.advance(),n=this.peek(),s=this.parseBindPattern("a variable name or tuple pattern"),r=null;this.match(":")&&(this.skipNewlines(),r=this.parseType());let i=s.kind==="name"?" "+s.name.name:" this pattern";this.expect("=",`\`=\` and a value after \`${e.text}${i}\``,`write \`${e.text}${i} = <value>\``);let a=this.parseExpr();return{kind:e.kind==="var"?"var":"let",pattern:s,type:r,init:a,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,i=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=i,{kind:"if",cond:n,then:s,else:r,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,n)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,n)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(n.text,e,s,n)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(n.text,e,s,n)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(n.text,e,s,n)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(n.text,e,s,n)}return e}binary(e,n,s,r){return{kind:"binary",op:e,left:n,right:s,pos:n.pos,opPos:this.posOf(r)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:e.kind,operand:n,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let r=e,i=r.kind==="ident"?ss[r.name]:void 0;i&&r.kind==="ident"?e={kind:"variant",enumName:i,enumPos:r.pos,variant:{name:r.name,pos:r.pos,endCol:r.endCol},args:n,pos:r.pos}:r.kind==="ident"?e={kind:"call",callee:r.name,typeArgs:r.typeArgs,args:n,pos:r.pos,calleePos:r.pos,calleeEndCol:r.endCol}:e={kind:"call",callee:"",calleeExpr:r,args:n,pos:r.pos,calleePos:r.pos};continue}if(this.check(".")){this.advance();let n;if(this.check("int")){let s=this.advance();n={name:s.text.replace(/_/g,""),pos:this.posOf(s),endCol:s.endCol}}else n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),e={kind:"method_call",base:e,method:n,args:s,pos:e.pos};continue}e={kind:"field",base:e,field:n,pos:e.pos};continue}if(this.check("?")){let n=this.advance();e={kind:"try",expr:e,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),n=e,s,r=ss[e.name];if(this.check("::")||!r){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let a=this.expectIdent("a variant name"),p=[e.name,a.name];for(;this.check("::");)this.advance(),a=this.expectIdent("a variant name"),p.push(a.name);n=a,s={name:p.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol}}else s={name:r,pos:e.pos,endCol:e.endCol};let i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:i,pos:s.pos}}parseMatch(){let e=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let i=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let a=this.parseExpr();if(s.push({pattern:i,body:a,pos:i.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the match arm, found ${xe(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(e),closeOffset:r.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,n,s){this.expect("{","`{` to start the struct literal");let r=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let a=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let p=this.parseExpr();if(r.push({name:a,value:p}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=i}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:n,fields:r,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,f("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let i;return this.check("if")?i=this.parseIfExpr():i=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:i,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw f("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw f("E0202",`an \`if\` expression branch holds one expression, found ${xe(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(e){let n=e.str??"",s=this.posOf(e),r=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let i=[],a="",p=0,t=()=>{a.length>0&&(i.push(a),a="")};for(;p<n.length;){let u=n[p];if(u==="\uE001"){a+="{",p+=1;continue}if(u==="\uE002"){a+="}",p+=1;continue}if(u==="{"){t();let h=p;p+=1;let d=1,g=null,x=!1;for(;p<n.length&&d>0;){let $=n[p];if(g!==null)x?x=!1:$==="\\"?x=!0:$===g&&(g=null);else if($==='"'||$==="'")g=$;else if($==="{")d+=1;else if($==="}"&&(d-=1,d===0))break;p+=1}if(d!==0)throw f("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let b=n.slice(h+1,p);if(b.trim().length===0)throw f("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let L=Us(e.line,e.col,b);i.push(L),p+=1;continue}if(u==="}"){a+="}",p+=1;continue}a+=u,p+=1}return t(),i.length===1&&typeof i[0]=="string"?{kind:"string",value:i[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:i,pos:s,endCol:e.endCol}}parseTypeArgList(){this.expect("<","`<` to start the type arguments");let e=[];if(this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),e.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}return this.expect(">","`>` to close the type arguments"),e}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let n=e.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw f("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw f("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let n=Number(e.text.replace(/_/g,""));if(!Number.isFinite(n))throw f("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:n,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let n;if(this.check("::")&&this.peek(1).kind==="<")this.advance(),n=this.parseTypeArgList();else if(this.check("<")){let r=this.i;try{let i=this.parseTypeArgList(),a=this.peek().kind;a==="("||a==="."||a==="?"||a==="["||a==="newline"||a===";"||a===","||a===")"||a==="]"||a==="}"||a==="eof"?n=i:this.i=r}catch{this.i=r}}let s=[e];for(;this.check("::");){this.advance();let r=this.peek();if(r.kind!=="ident")throw f("E0201","expected a name after `::`",this.posOf(r),Math.max(1,r.text.length));this.advance(),s.push(r)}if(s.length>1){let r=s.map(u=>u.text),i=this.posOf(s[0]);if(r.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(r.join("::"),i,s[s.length-1].endCol);let a=this.check("("),p=a?this.parseArgList():[];if(r.length===2)return{kind:"variant",enumName:r[0],enumPos:i,variant:{name:r[1],pos:this.posOf(s[1]),endCol:s[1].endCol},args:p,called:a,pos:i};let t=s[s.length-1];return{kind:"variant",enumName:r.slice(0,-1).join("::"),enumPos:i,variant:{name:t.text,pos:this.posOf(t),endCol:t.endCol},args:p,called:a,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):e.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(e),variant:{name:"None",pos:this.posOf(e),endCol:e.endCol},args:[],pos:this.posOf(e)}:{kind:"ident",name:e.text,typeArgs:n,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(e)}}case"fn":{let n=this.advance();this.expect("(","`(` after `fn` in an anonymous function");let s=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let a=this.expectIdent("a parameter name");this.expect(":","`:` and a parameter type","write a parameter as `x: Int`"),this.skipNewlines();let p=this.parseType();if(s.push({name:a,type:p,pos:a.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the anonymous function parameters");let r=null;this.skipNewlines(),this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let i=this.parseBlock();return{kind:"fn_expr",params:s,returnType:r,body:i,pos:this.posOf(n),endCol:n.endCol}}case"(":{let n=this.advance(),s=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let r=this.parseExpr();if(this.skipNewlines(),this.check(",")){let i=[r];for(;this.match(",")&&(this.skipNewlines(),!this.check(")"));)i.push(this.parseExpr()),this.skipNewlines();let a=this.expect(")","`)` to close the tuple");return{kind:"tuple",elems:i,pos:this.posOf(n),endCol:a.endCol}}return this.expect(")","`)` to close the expression"),r}finally{this.noStructLit=s}}default:throw f("E0202",`expected an expression, found ${xe(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function en(c,e){return new Pt(c,e).parseProgram()}function Us(c,e,n){let s=new Pt("<interpolation>",n);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let i=s.peek();throw f("E0202",`unexpected ${xe(i.kind,i.text)} in an interpolated expression`,{file:"<interpolation>",line:c,col:e,offset:0},Math.max(1,i.text.length))}return r}var rs=ot(lt(es("file:///velith/compiler/src/modules.ts")),"../../stdlib"),is=new Set(["tensor","nn","json","json_file","text"]);function js(c){return c.startsWith("std::")?c.slice(5):c.startsWith("std/")?c.slice(4):c}function Js(c){let e=Math.max(c.lastIndexOf("::"),c.lastIndexOf("/"));return e>=0?c.slice(e+(c[e]===":"?2:1)):c}function Hs(c,e){return c==="."||c===""||c==="/"?e:`${c.replace(/\/+$/,"")}/${e}`}var tn=class{constructor(e={}){N(this,"cache",new Map);N(this,"loading",new Map);N(this,"stack",[]);N(this,"completed",[]);N(this,"counter",0);N(this,"rootPath","");N(this,"builtinWeb",null);N(this,"builtinIo",null);N(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let n=this.options.files;if(n){let s=n.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:Bt(e)}stdlibNameForPath(e){let n=pt(e);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?lt(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:lt(e)!==rs?null:is.has(s)?s:null}loadRoot(e,n){let s=this.virtual?e:ot(e);this.rootPath=s;let r=en(e,n);this.loadModule(r,s,e,!0);let i=[];for(let a of this.completed)i.push(...a.items);return{imports:[],items:i}}loadModule(e,n,s,r){let i=this.cache.get(n);if(i)return i;this.loading.has(n)&&this.cycleError(e,n);let a=this.stdlibNameForPath(n),p=r?"":a!==null?`__std_${a}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let t=new Map;for(let x of e.imports){let b=x.module.name,L=x.alias?x.alias.name:Js(b);if(t.has(L))throw f("E0406",`module alias \`${L}\` is imported more than once`,x.alias?x.alias.pos:x.module.pos,L.length,"give each import a different alias");let $=V=>{t.set(L,{alias:L,pos:x.pos,module:V}),b!==L&&!t.has(b)&&t.set(b,{alias:b,pos:x.pos,module:V})};if(b==="web"){$(this.webModule());continue}if(Pn(b)!==null){$(this.ioModule());continue}let F=js(b),C=this.virtual?Hs(lt(n),`${b}.vel`):ot(lt(n),`${b}.vel`);if(!this.fileExists(C)){let V=this.options.packages?.get(b)??this.options.packages?.get(b.replace(/_/g,"-"));if(V&&!this.virtual&&this.fileExists(V.entry))C=V.entry;else{let G=!1;if(!this.virtual)for(let W of this.options.searchDirs??[]){let J=ot(W,`${b}.vel`);if(Bt(J)){C=J,G=!0;break}}if(!G)if(this.virtual)this.options.stdlib?.has(F)&&(C=`stdlib/${F}.vel`);else{let W=ot(rs,`${F}.vel`);is.has(F)&&Bt(W)&&(C=W)}}}let E=this.loading.get(C);if(E!==void 0){let V=[...this.stack.slice(E),C].map(G=>pt(G)).join(" -> ");throw f("E0406",`circular import: ${V}`,x.module.pos,b.length,"remove one import from the cycle")}if(!this.fileExists(C)){let V=this.options.packages&&this.options.packages.size>0?`looked next to \`${pt(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${pt(s)}\` and in stdlib/`;throw f("E0406",`cannot find module file \`${b}.vel\``,x.module.pos,b.length,`${V}; create the file or fix the import name`)}let w;try{w=this.virtual?this.virtualSource(C)??"":Yn(C,"utf8")}catch{throw f("E0406",`cannot read module file \`${C}\``,x.module.pos,b.length)}let v=en(C,w),M=this.loadModule(v,C,C,!1);$(M)}let u=new Map;for(let x of e.items){if(x.kind==="fn"&&x.receiver)continue;let b=x.name.name;if(u.has(b))continue;let L=p+b;u.set(b,{canonical:L,kind:x.kind,arity:x.kind==="fn"?x.params.length:void 0})}let h={path:n,prefix:p,isRoot:r,own:u,imports:t,localFns:new Set},d=[];for(let x of e.items)if(x.kind==="fn")x.receiver||(x.name.name=h.own.get(x.name.name)?.canonical??x.name.name),this.rewriteFn(x,h),d.push(x);else if(x.kind==="struct"){x.name.name=h.own.get(x.name.name)?.canonical??x.name.name;for(let b of x.fields)b.type=this.rewriteType(b.type,h);d.push(x)}else{x.name.name=h.own.get(x.name.name)?.canonical??x.name.name;for(let b of x.variants)b.fields=b.fields.map(L=>this.rewriteType(L,h));d.push(x)}let g={path:n,prefix:p,exports:u,items:d};return this.cache.set(n,g),this.loading.delete(n),this.stack.pop(),this.completed.push(g),g}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(Be))e.set(n,{canonical:Cn(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let e=new Map;for(let n of Object.keys(st))e.set(n,{canonical:Nn(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:e,items:[]},this.builtinIo}cycleError(e,n){let s=this.loading.get(n)??0,r=[...this.stack.slice(s),n].map(a=>pt(a)).join(" -> "),i=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw f("E0406",`circular import: ${r}`,i,1,"remove one import from the cycle")}resolveModuleExport(e,n,s,r){let i=e.imports.get(n);if(!i)throw f("E0406",`unknown module alias \`${n}\``,r,n.length,"add `import name` at the top of the file");let a=i.module.exports.get(s);if(!a)throw f("E0406",`module \`${n}\` has no export \`${s}\``,r,n.length,"all top-level functions, structs and enums in that file are exported");return a}resolveEnumName(e,n,s){if(e.includes("::")){let r=e.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(s,i,a,n);if(p.kind!=="enum")throw f("E0406",`module \`${i}\` export \`${a}\` is not an enum`,n,i.length);return p.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,n){if(e.name==="fn")return{...e,args:e.args.map(r=>this.rewriteType(r,n)),fnReturn:e.fnReturn?this.rewriteType(e.fnReturn,n):e.fnReturn};let s=e.name;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(n,i,a,e.pos);if(p.kind==="fn")throw f("E0406",`module \`${i}\` export \`${a}\` is a function, not a type`,e.pos,i.length);s=p.canonical}else if(n.own.has(s)){let r=n.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of n.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(r=>this.rewriteType(r,n))}}collectLocalFns(e){let n=new Set,s=i=>{for(let a of i.stmts)a.kind==="nested_fn"?(n.add(a.decl.name.name),s(a.decl.body)):r(a)},r=i=>{i.kind==="if"?(s(i.then),i.else&&("stmts"in i.else?s(i.else):r(i.else))):(i.kind==="while"||i.kind==="for")&&s(i.body)};return s(e.body),n}rewriteFn(e,n){let s=this.collectLocalFns(e),r=n.localFns;n.localFns=s,e.receiver&&(e.receiver.type=this.rewriteType(e.receiver.type,n));for(let i of e.params)i.type=this.rewriteType(i.type,n);e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),n.localFns=r}rewriteBlock(e,n){for(let s of e.stmts)this.rewriteStmt(s,n)}rewriteStmt(e,n){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,n)),e.init=this.rewriteExpr(e.init,n);return;case"assign":e.target=this.rewriteExpr(e.target,n),e.value=this.rewriteExpr(e.value,n);return;case"if":this.rewriteIf(e,n);return;case"while":e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.body,n);return;case"for":e.iterable=this.rewriteExpr(e.iterable,n),this.rewriteBlock(e.body,n);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,n);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,n)),this.rewriteBlock(e.decl.body,n);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,n));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,n);return}}rewriteIf(e,n){e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.then,n),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,n):this.rewriteIf(e.else,n))}rewritePattern(e,n){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,n)}rewriteExpr(e,n){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(e.calleeExpr)return e.calleeExpr=this.rewriteExpr(e.calleeExpr,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;if(!n.localFns.has(e.callee)){let s=n.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,n)),e}case"method_call":return e.base=this.rewriteExpr(e.base,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;case"unary":return e.operand=this.rewriteExpr(e.operand,n),e;case"binary":return e.left=this.rewriteExpr(e.left,n),e.right=this.rewriteExpr(e.right,n),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(n,i,a,e.namePos);if(p.kind!=="struct")throw f("E0406",`module \`${i}\` export \`${a}\` is not a struct`,e.namePos,i.length);s=p.canonical}else{let r=n.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return e.structName=s,e.fields=e.fields.map(r=>({...r,value:this.rewriteExpr(r.value,n)})),e}case"field":return e.base=this.rewriteExpr(e.base,n),e;case"variant":{let s=e.enumName;if(n.imports.has(s)){let r=this.resolveModuleExport(n,s,e.variant.name,e.enumPos);if(r.kind!=="fn")throw f("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return e.called===!0||e.args.length>0||r.arity===void 0||r.arity===0?{kind:"call",callee:r.canonical,args:e.args.map(a=>this.rewriteExpr(a,n)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}:{kind:"ident",name:r.canonical,pos:e.pos,endCol:e.variant.endCol}}return e.enumName=this.resolveEnumName(s,e.enumPos,n),e.args=e.args.map(r=>this.rewriteExpr(r,n)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,n);for(let s of e.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"index":return e.base=this.rewriteExpr(e.base,n),e.index=this.rewriteExpr(e.index,n),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,n),e.thenExpr=this.rewriteExpr(e.thenExpr,n),e.elseExpr=this.rewriteExpr(e.elseExpr,n),e;case"tuple":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"fn_expr":for(let s of e.params)s.type=this.rewriteType(s.type,n);return e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),e;case"try":return e.expr=this.rewriteExpr(e.expr,n),e}}};function as(c,e,n={}){return new tn(n).loadRoot(c,e)}var os=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var nn={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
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
`};var Ws=os,Ks=new Map(Object.entries(nn));function qs(c,e){return c.startsWith("stdlib/")&&c.endsWith(".vel")?nn[c.slice(7,-4)]??"":e.get(c)??""}function Ds(c,e,n){if(c instanceof Qe){let i=c.diag,a=Sn(i,qs(i.pos.file,n));return{ok:!1,diagnostics:[{code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,text:a}],code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,error:a}}let s=c instanceof Error?c.message:String(c),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:r}],code:"E0400",file:e,line:1,col:1,message:s,error:r}}function ls(c,e){let n=new Map;for(let r of c)n.set(r.name,r.source);let s=n.get(e);if(s===void 0){let r=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:e,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=as(e,s,{files:n,stdlib:Ks}),i=jn(r),a=Qn(i);return{ok:!0,wasm:zn(a)}}catch(r){return Ds(r,e,n)}}function zs(c){return ls([{name:"playground.vel",source:c}],"playground.vel")}return Ts(Gs);})();
