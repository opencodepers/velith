"use strict";var VelithPlayground=(()=>{var Gt=Object.defineProperty;var _n=Object.getOwnPropertyDescriptor;var En=Object.getOwnPropertyNames;var In=Object.prototype.hasOwnProperty;var Ln=(o,e,n)=>e in o?Gt(o,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):o[e]=n;var Sn=(o,e)=>{for(var n in e)Gt(o,n,{get:e[n],enumerable:!0})},$n=(o,e,n,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of En(e))!In.call(o,i)&&i!==n&&Gt(o,i,{get:()=>e[i],enumerable:!(s=_n(e,i))||s.enumerable});return o};var Fn=o=>$n(Gt({},"__esModule",{value:!0}),o);var $=(o,e,n)=>Ln(o,typeof e!="symbol"?e+"":e,n);var Xn={};Sn(Xn,{PRESETS:()=>Wn,compile:()=>Gn,compileProject:()=>yn});var Lt=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);$(this,"diag");this.name="CompileError",this.diag=n}};function f(o,e,n,s,i){return new Lt({code:o,message:e,pos:n,length:s,help:i})}function Ve(o,e){let s=e.split(`
`)[o.pos.line-1]??"",i=String(o.pos.line),t=" ".repeat(i.length),r=s.replace(/\t/g," "),a=Math.max(1,o.pos.col),l=Math.max(1,o.length??1),u="^".repeat(Math.max(1,Math.min(l,r.length-a+1||l))),p=[];return p.push(`error[${o.code}]: ${o.message}`),p.push(`${t}--> ${o.pos.file}:${o.pos.line}:${a}`),p.push(`${t} |`),p.push(`${i} | ${r}`),p.push(`${t} | ${" ".repeat(a-1)}${u}`),o.help&&p.push(`${t} = help: ${o.help}`),p.join(`
`)}var St="__std_tensor__";var Nn=`${St}Tensor`;function je(o){return o===Nn}var B={kind:"Int"},U={kind:"Float"},A={kind:"Bool"},O={kind:"String"},D={kind:"Unit"},yt={kind:"Node"},Je={kind:"Error"},Ae=1;function q(){return{kind:"Var",id:Ae++,instance:null}}function Ue(){Ae=1}function he(o){return{kind:"Struct",name:o}}function ot(o,e=[]){return{kind:"Enum",name:o,args:e}}function Q(o){return{kind:"List",elem:o}}function $t(o,e){return{kind:"Map",key:o,value:e}}function Ft(o){return{kind:"Set",elem:o}}function Ut(o,e){return{kind:"Param",name:o,index:e}}function E(o){if(o.kind==="Var"&&o.instance){let e=E(o.instance);return o.instance=e,e}return o}function Y(o){let e=E(o);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return e;case"Enum":return ot(e.name,e.args.map(Y));case"List":return Q(Y(e.elem));case"Map":return $t(Y(e.key),Y(e.value));case"Set":return Ft(Y(e.elem));case"Fn":return{kind:"Fn",params:e.params.map(Y),ret:Y(e.ret)}}}function He(o){switch(o){case"Int":return B;case"Float":return U;case"Bool":return A;case"String":return O;case"Unit":return D;case"Node":return yt}}function k(o){switch(o.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return o.name;case"Enum":return o.args.length===0?o.name:`${o.name}<${o.args.map(k).join(", ")}>`;case"Param":return o.name;case"List":return`List<${k(o.elem)}>`;case"Map":return`Map<${k(o.key)}, ${k(o.value)}>`;case"Set":return`Set<${k(o.elem)}>`;case"Fn":return`fn(${o.params.map(k).join(", ")}) -> ${k(o.ret)}`}}function X(o,e){let n=E(o);switch(n.kind){case"Param":{let s=e.get(n.name);return s?Y(s):n}case"List":return Q(X(n.elem,e));case"Map":return $t(X(n.key,e),X(n.value,e));case"Set":return Ft(X(n.elem,e));case"Enum":return ot(n.name,n.args.map(s=>X(s,e)));case"Fn":return{kind:"Fn",params:n.params.map(s=>X(s,e)),ret:X(n.ret,e)};default:return n}}var Nt={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},ns=Object.keys(Nt);function De(o){return`__io__${o}`}function We(o){if(!o.startsWith("__io__"))return null;let e=o.slice(6);return Object.prototype.hasOwnProperty.call(Nt,e)?e:null}function qe(o){return o==="io"||o==="std::io"||o==="std/io"?"io":null}var dt={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"}},ue=["fetch","set_timeout","set_interval","clear_timeout","clear_interval"],Ke=Object.keys(dt);function ze(o){return`__web__${o}`}function Ot(o){return`web_${o}`}function Ge(o){if(!o.startsWith("__web__"))return null;let e=o.slice(7);return Object.prototype.hasOwnProperty.call(dt,e)?e:null}var Xt={file:"<builtin>",line:0,col:0,offset:0},Ht=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),Xe=new Set(["Int","Float","Bool","String"]),de=new Set(["Int","Float","Bool","String","Unit"]);function Qe(o,e={}){return new me(o,e).run()}var me=class{constructor(e,n={}){$(this,"program");$(this,"signatures",new Map);$(this,"structs",new Map);$(this,"enums",new Map);$(this,"typeNames",new Map);$(this,"exprTypes",new Map);$(this,"floatLits",new Set);$(this,"constraints",[]);$(this,"scopes",[]);$(this,"captureScopes",null);$(this,"fnScopes",[]);$(this,"blockFns",new WeakMap);$(this,"methods",new Map);$(this,"callTargets",new Map);$(this,"methodCalls",new Map);$(this,"fnRefs",new Map);$(this,"valueCalls",new Map);$(this,"exprOwners",new Map);$(this,"webCalls",new Map);$(this,"ioCalls",new Map);$(this,"tensorShapes",new Map);$(this,"tensorBinary",new Map);$(this,"ctx",null);$(this,"allowNoMain");this.program=e,this.allowNoMain=n.allowNoMain===!0}run(){Ue(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[Ut("T",0)],pos:Xt},{name:"Err",fields:[Ut("E",1)],pos:Xt}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[Ut("T",0)],pos:Xt},{name:"None",fields:[],pos:Xt}]});for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let n=e.name.name,s=e.kind;if(de.has(n)||n==="List"||n==="Result"||n==="Option"||n==="Map"||n==="Set")throw f(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,e.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw f(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,e.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw f("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let n={name:e.name.name,fields:[]};for(let s of e.fields){if(n.fields.some(i=>i.name===s.name.name))throw f("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(e.kind==="enum"){if(e.variants.length===0)throw f("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let n={name:e.name.name,variants:[]};for(let s of e.variants){if(n.variants.some(i=>i.name===s.name.name))throw f("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(i=>this.resolveTypeExpr(i,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e;if(n.receiver){let i=n.name.name,t=E(this.resolveTypeExpr(n.receiver.type,[]));if(t.kind!=="Struct")throw f("E0320",`method receiver must be a struct, found \`${k(t)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw f("E0323",`method \`${t.name}.${i}\` cannot declare type parameters`,n.name.pos,i.length,"methods cannot be generic yet; use a top-level generic function instead");let r=`${t.name}$${i}`;if(this.signatures.has(r)||this.methods.get(t.name)?.has(i))throw f("E0311",`method \`${i}\` is declared more than once on struct \`${t.name}\``,n.name.pos,i.length,"method names must be unique on a struct");n.name.name=r;let a=this.registerSignature(n,r,n.receiver),l=this.methods.get(t.name);l||(l=new Map,this.methods.set(t.name,l)),l.set(i,a);continue}let s=n.name.name;if(this.signatures.has(s))throw f("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(Ht.has(s))throw f("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let i=0;i<s.paramNames.length;i++)this.scopes[0].set(s.paramNames[i],{type:s.params[i],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let n=E(e.returnType);n.kind==="Var"&&(n.instance=D)}for(let e of this.constraints)this.checkConstraint(e);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary}}registerSignature(e,n,s){let i=[];for(let p of e.typeParams){if(i.includes(p.name))throw f("E0323",`type parameter \`${p.name}\` is declared more than once`,p.pos,p.name.length);if(de.has(p.name)||p.name==="List"||p.name==="Map"||p.name==="Set"||this.typeNames.has(p.name))throw f("E0323",`type parameter \`${p.name}\` has the same name as a type`,p.pos,p.name.length,"use a name like `T`");i.push(p.name)}let t=[],r=[];if(s){let p=this.resolveTypeExpr(s.type,i);t.push(p),r.push(s.name.name)}for(let p of e.params){if(r.includes(p.name.name))throw f("E0315",`parameter \`${p.name.name}\` is declared more than once`,p.name.pos,p.name.name.length,"give each parameter a different name");let d=this.resolveTypeExpr(p.type,i);if(d.kind==="Unit")throw f("E0301",`parameter \`${p.name.name}\` cannot have type \`Unit\``,p.type.pos,4,'Unit means "no value"; remove the parameter');t.push(d),r.push(p.name.name)}let a=e.returnType!==null,l=e.returnType?this.resolveTypeExpr(e.returnType,i):q(),u={name:n,typeParams:i,params:t,paramNames:r,returnType:l,declaredReturn:a,decl:e,nested:!1,captures:[],localNames:new Set(r)};return this.signatures.set(n,u),u}collectNested(e,n){let s=new Map;for(let i of e.stmts){if(i.kind!=="nested_fn")continue;let t=i.decl;if(t.receiver)throw f("E0320","a method must be declared at the top level",t.receiver.pos,t.receiver.name.name.length,"move the method out of the block, next to the struct");let r=t.name.name;if(s.has(r))throw f("E0311",`function \`${r}\` is declared more than once in this block`,t.name.pos,r.length,"nested function names must be unique in a block");let a=`${n}$${r}`,l=2;for(;this.signatures.has(a);)a=`${n}$${r}$${l}`,l+=1;if(Ht.has(r))throw f("E0316",`\`${r}\` is a built-in function and cannot be redefined`,t.name.pos,r.length,"choose another function name");t.name.name=a;let u=this.registerSignature(t,a,null);u.nested=!0,s.set(r,u)}this.blockFns.set(e,s);for(let i of e.stmts)this.collectNestedInStmt(i,n)}collectNestedInStmt(e,n){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,n),e.else&&("stmts"in e.else?this.collectNested(e.else,n):this.collectNestedInStmt(e.else,n))):e.kind==="while"?this.collectNested(e.body,n):e.kind==="for"&&this.collectNested(e.body,n)}resolveTypeExpr(e,n){let s=e.name;if(s==="fn"){if(!e.fnReturn)throw f("E0323","function type needs a return type",e.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:e.args.map(r=>this.resolveTypeExpr(r,n)),ret:this.resolveTypeExpr(e.fnReturn,n)}}if(s==="__web__Node"){if(e.args.length>0)throw f("E0323","type `Node` does not take type arguments",e.pos,4);return yt}let i=n.indexOf(s);if(i>=0){if(e.args.length>0)throw f("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return Ut(s,i)}if(de.has(s)){if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return He(s)}if(s==="List"){if(e.args.length!==1)throw f("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return Q(this.resolveTypeExpr(e.args[0],n))}if(s==="Result"||s==="Option"){let r=s==="Result"?2:1;if(e.args.length!==r)throw f("E0323",`\`${s}\` needs ${r} type argument${r===1?"":"s"}`,e.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return ot(s,e.args.map(a=>this.resolveTypeExpr(a,n)))}if(s==="Map"){if(e.args.length!==2)throw f("E0323","`Map` needs two type arguments",e.pos,3,"write `Map<String, Int>`");let r=this.resolveTypeExpr(e.args[0],n),a=this.resolveTypeExpr(e.args[1],n);return this.validateKeyType(r,e.args[0].pos,"Map"),$t(r,a)}if(s==="Set"){if(e.args.length!==1)throw f("E0323","`Set` needs one type argument",e.pos,3,"write `Set<String>`");let r=this.resolveTypeExpr(e.args[0],n);return this.validateKeyType(r,e.args[0].pos,"Set"),Ft(r)}if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let t=this.typeNames.get(s);if(t==="struct")return he(s);if(t==="enum")return ot(s);throw f("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(e,n,s){let i=E(e);if(!(i.kind==="Error"||i.kind==="Var"||i.kind==="IntLit")&&!(i.kind==="Int"||i.kind==="Float"||i.kind==="String"))throw f("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${k(i)}\``,n,s.length,`use a \`String\`, \`Int\` or \`Float\` ${s==="Map"?"key type":"element type"}; other types do not have a stable hash`)}checkTypeCycles(){let e=new Map,n=i=>{let t=this.structs.get(i);if(t)return t.fields.map(a=>({type:a.type,pos:a.pos}));let r=this.enums.get(i);if(r){let a=[];for(let l of r.variants)for(let u of l.fields)a.push({type:u,pos:l.pos});return a}return[]},s=(i,t)=>{e.set(i,1);for(let r of n(i)){let a=E(r.type);if(a.kind==="Struct"||a.kind==="Enum"){let l=a.name,u=e.get(l);if(u===1)throw f("E0320",`type \`${l}\` contains itself by value`,t??r.pos,l.length,`use \`List<${l}>\` to make a recursive type`);u===void 0&&s(l,t??r.pos)}}e.set(i,2)};for(let i of this.typeNames.keys())e.get(i)===void 0&&s(i)}lookupField(e,n){let s=this.structs.get(e);if(!s)return null;let i=s.fields.find(t=>t.name===n);return i?i.type:null}fieldNames(e){let n=this.structs.get(e);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let n=this.enums.get(e);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s)return s}return null}bind(e,n){this.scopes[this.scopes.length-1].set(e,n),this.ctx&&this.ctx.sig.localNames.add(e)}lookupCapture(e){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(e);if(s){let i=this.ctx.sig;return i.nested&&!i.captures.some(t=>t.name===e)&&i.captures.push({name:e,type:s.type}),s}}return null}propagateCaptures(){let e=!0;for(;e;){e=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,i]of n){let t=this.exprOwners.get(s);if(!(!t||!t.nested||t===i))for(let r of i.captures)t.localNames.has(r.name)||t.captures.some(a=>a.name===r.name)||(t.captures.push({name:r.name,type:r.type}),e=!0)}}}unify(e,n,s,i,t){let r=E(e),a=E(n);if(r===a)return r;if(r.kind==="Error"||a.kind==="Error")return Je;if(r.kind==="Var")return r.instance=a,a;if(a.kind==="Var")return a.instance=r,r;if((r.kind==="Int"||r.kind==="IntLit")&&(a.kind==="Int"||a.kind==="IntLit"))return B;if(r.kind==="Float"&&a.kind==="IntLit")return this.floatLits.add(a.expr),U;if(r.kind==="IntLit"&&a.kind==="Float")return this.floatLits.add(r.expr),U;if(r.kind==="Struct"&&a.kind==="Struct"&&r.name===a.name)return r;if(r.kind==="Enum"&&a.kind==="Enum"&&r.name===a.name){if(r.args.length===0)return r;if(r.args.length!==a.args.length)throw f("E0301",`type mismatch: expected \`${k(r)}\`, found \`${k(a)}\``,s,t,i);let l=r.args.map((u,p)=>this.unify(u,a.args[p],s,i,t));return ot(r.name,l)}if(r.kind==="Param"&&a.kind==="Param"&&r.name===a.name&&r.index===a.index)return r;if(r.kind==="List"&&a.kind==="List"){let l=this.unify(r.elem,a.elem,s,i,t);return Q(l)}if(r.kind==="Map"&&a.kind==="Map"){let l=this.unify(r.key,a.key,s,i,t),u=this.unify(r.value,a.value,s,i,t);return $t(l,u)}if(r.kind==="Set"&&a.kind==="Set"){let l=this.unify(r.elem,a.elem,s,i,t);return Ft(l)}if(r.kind==="Fn"&&a.kind==="Fn"&&r.params.length===a.params.length){for(let l=0;l<r.params.length;l++)this.unify(r.params[l],a.params[l],s,i,t);return this.unify(r.ret,a.ret,s,i,t),r}throw f("E0301",`type mismatch: expected \`${k(r)}\`, found \`${k(a)}\``,s,t,i)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let n of e.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(e,n){if(this.lookupCapture(e))throw f("E0318",`captured variable \`${e}\` is read-only inside a nested function`,n,e.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(e,n,s){if(Ht.has(e))throw f("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,n,e.length,"choose another name")}checkStmt(e){switch(e.kind){case"let":case"var":{let n=e.name.name;this.checkNoBuiltinName(n,e.name.pos,"a variable name");let s=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(s&&s.kind==="Unit")throw f("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(e.init,s??void 0),t;if(s)t=this.unify(s,i,e.init.pos,`the annotation says \`${k(s)}\`, but the value is \`${k(i)}\``);else{t=i;let r=E(t);if(r.kind==="Unit")throw f("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.name.pos,n.length,'Unit means "no value"; remove the binding or use the expression directly');r.kind==="IntLit"&&(t=B),E(t).kind==="Var"&&this.constraints.push({kind:"varUnit",name:n,type:t,pos:e.name.pos})}this.bind(n,{type:t,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)});return}case"assign":{let n=e.target;if(n.kind==="field"){this.checkFieldAssign(n,e.value);return}if(n.kind!=="ident")throw f("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),f("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw f("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let i=this.checkExpr(e.value,s.type);this.unify(s.type,i,e.value.pos,`\`${n.name}\` has type \`${k(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(e.iterable),s=E(n);if(s.kind!=="List"){let i=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw f("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${k(n)}\``,e.iterable.pos,1,i)}this.checkNoBuiltinName(e.name.name,e.name.pos,"a loop variable name"),this.scopes.push(new Map),this.bind(e.name.name,{type:s.elem,mutable:!1}),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(e.value===null)this.unify(n,D,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,n);this.unify(n,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw f("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw f("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(e.decl.name.name),s=this.ctx,i=this.scopes,t=this.captureScopes;this.captureScopes=t?[...t,...i]:[...i],this.scopes=[new Map];for(let r=0;r<e.decl.params.length;r++)this.scopes[0].set(n.paramNames[r],{type:n.params[r],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=i,this.captureScopes=t,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,n){if(e.base.kind!=="ident")throw f("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,i=this.lookup(s);if(!i)throw this.capturedWrite(s,e.base.pos),f("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,i.type),!i.mutable)throw f("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let t=E(i.type),r=e.field.name;if(t.kind==="Struct"){let a=this.lookupField(t.name,r);if(!a)throw f("E0320",`struct \`${t.name}\` has no field \`${r}\``,e.field.pos,r.length,`fields of \`${t.name}\`: ${this.fieldNames(t.name)}`);let l=this.checkExpr(n,a);this.unify(a,l,n.pos,`field \`${r}\` has type \`${k(a)}\``),this.exprTypes.set(e,a);return}if(t.kind==="Var"){let a=this.checkExpr(n),l=q();this.exprTypes.set(e,l),this.constraints.push({kind:"fieldAssign",base:i.type,field:r,result:l,value:a,pos:e.field.pos});return}throw f("E0320",`cannot assign to a field of \`${s}\`: \`${k(t)}\` is not a struct`,e.field.pos,r.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${k(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,n){let s=this.checkExpr(e,A);this.unify(A,s,e.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${k(s)}\``)}checkExpr(e,n){let s=this.checkExprInner(e,n);return this.exprTypes.set(e,s),s}checkExprInner(e,n){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return U;case"bool":return A;case"string":return O;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;let i=this.lookupCapture(e.name);if(i)return i.staticShape&&this.tensorShapes.set(e,i.staticShape),i.type;let t=this.lookupFn(e.name)??this.signatures.get(e.name);if(t){if(t.typeParams.length>0)throw f("E0326",`generic function \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig),{kind:"Fn",params:t.params.slice(),ret:t.returnType}}throw Ht.has(e.name)?f("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\``):f("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(e,n);case"method_call":return this.checkMethodCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?n&&E(n).kind==="Float"?U:void 0:A);if(e.op==="!")return this.unify(A,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${k(s)}\``),A;let i=E(s);if(i.kind==="IntLit")return i;if(i.kind==="Int"||i.kind==="Float"||i.kind==="Var"||i.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw f("E0307",`unary \`-\` is not defined for \`${k(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,n);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e);case"variant":return this.checkVariant(e,n);case"match":return this.checkMatch(e);case"try":return this.checkTry(e);case"list":return this.checkList(e,n);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,n),i=this.checkExpr(e.elseExpr,n??s);return this.unify(s,i,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${k(E(s))}\` and the else branch is \`${k(E(i))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let i=this.checkExpr(s),t=E(i);if(t.kind==="Param")throw f("E0324",`cannot put the type parameter \`${t.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(t.kind!=="Int"&&t.kind!=="IntLit"&&t.kind!=="Float"&&t.kind!=="Bool"&&t.kind!=="String"&&t.kind!=="Var"&&t.kind!=="Error")throw f("E0324",`cannot put \`${k(t)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool and String; convert the value with `str` first")}return O}}}lookupFn(e){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(e);if(s)return s}return null}checkStructLit(e){let n=e.structName,s=this.typeNames.get(n);if(s===void 0)throw f("E0320",`cannot find struct \`${n}\``,e.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw f("E0320",`\`${n}\` is an enum, not a struct`,e.namePos,n.length,`create a value with \`${n}::Variant\``);let i=this.structs.get(n),t=new Set,r=new Map;for(let a of e.fields){let l=a.name.name;if(t.has(l))throw f("E0320",`field \`${l}\` is given more than once`,a.name.pos,l.length,"give each field one value");t.add(l);let u=this.lookupField(n,l);if(u===null)throw f("E0320",`struct \`${n}\` has no field \`${l}\``,a.name.pos,l.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let p=this.checkExpr(a.value,u);this.unify(u,p,a.value.pos,`field \`${l}\` has type \`${k(u)}\``),r.set(l,a.value)}for(let a of i.fields)if(!t.has(a.name))throw f("E0320",`struct literal for \`${n}\` is missing field \`${a.name}\``,e.namePos,n.length,`add \`${a.name}: ...\`, or check the field name`);return he(n)}checkField(e){let n=this.checkExpr(e.base),s=E(n),i=e.field.name;if(s.kind==="Struct"){let t=this.lookupField(s.name,i);if(t===null)throw this.methods.get(s.name)?.has(i)?f("E0320",`\`${i}\` is a method of struct \`${s.name}\`, not a field`,e.field.pos,i.length,`call it with parentheses: value.${i}(...)`):f("E0320",`struct \`${s.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${s.name}\`: ${this.fieldNames(s.name)}`);return t}if(s.kind==="Var"){let t=q();return this.constraints.push({kind:"fieldRead",base:n,field:i,result:t,pos:e.field.pos}),t}throw s.kind==="Param"?f("E0320",`cannot access a field on the type parameter \`${s.name}\``,e.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):f("E0320",`cannot access field \`${i}\` on a value of type \`${k(s)}\``,e.field.pos,i.length,"field access works on structs only")}checkVariant(e,n){let s=e.enumName;if(s==="Map"||s==="Set"){if(e.variant.name!=="new")throw f("E0321",`\`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(e.args.length!==0)throw f("E0321",`\`${s}::new\` takes no arguments`,e.pos,s.length,`write \`${s}::new()\``);let d=s==="Map"?$t(q(),q()):Ft(q());n!==void 0&&this.unify(n,d,e.pos,`the expected type is \`${k(E(n))}\``,s.length);let g=E(d);return g.kind==="Map"&&this.validateKeyType(g.key,e.pos,"Map"),g.kind==="Set"&&this.validateKeyType(g.elem,e.pos,"Set"),d}let i=this.typeNames.get(s);if(i===void 0)throw f("E0321",`cannot find enum \`${s}\``,e.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(i==="struct")throw f("E0321",`\`${s}\` is a struct, not an enum`,e.enumPos,s.length,`create a value with \`${s} { ... }\``);let t=this.enums.get(s),r=t.variants.find(d=>d.name===e.variant.name);if(!r)throw f("E0321",`enum \`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(e.args.length!==r.fields.length){let d=r.fields.length;throw f("E0321",`variant \`${s}::${r.name}\` takes ${d} ${d===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,d===0?`write \`${s}::${r.name}\` without parentheses`:void 0)}let a=t.typeParams??[],l=a.map(()=>q()),u=ot(s,l);n!==void 0&&this.unify(n,u,e.pos,`the expected type is \`${k(E(n))}\``,s.length);let p=new Map;a.forEach((d,g)=>p.set(d,l[g]));for(let d=0;d<e.args.length;d++){let g=e.args[d],x=X(r.fields[d],p),b=this.checkExpr(g,x);this.unify(x,b,g.pos,`value ${d+1} of \`${s}::${r.name}\` has type \`${k(x)}\``)}return u}specializeEnum(e){let n=this.enums.get(e.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((i,t)=>s.set(i,e.args[t]??q())),{name:e.name,variants:n.variants.map(i=>({name:i.name,fields:i.fields.map(t=>X(t,s)),pos:i.pos}))}}checkMatch(e){let n=this.checkExpr(e.scrutinee),s=E(n);if(s.kind==="Var")throw f("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw f("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw f("E0322",`\`match\` needs an enum value, found \`${k(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let i=this.specializeEnum(s);if(e.arms.length===0)throw f("E0322","`match` needs at least one arm",e.pos,5);let t=new Set,r=q();for(let l of e.arms)this.checkArm(l,s.name,i,t,r);let a=i.variants.filter(l=>!t.has(l.name));if(a.length>0){let l=k(s),u=a.map(p=>`\`${l}::${p.name}\``).join(", ");throw f("E0322",`\`match\` does not cover ${u}`,e.pos,5,`add ${a.length===1?"an arm":"arms"} for ${u}`)}return r}checkTry(e){let n=E(this.checkExpr(e.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw f("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",e.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,i=E(s.returnType),t=k(n),r=n.name==="Result"?`Result<..., ${k(n.args[1])}>`:"Option<...>";if(i.kind!=="Enum"||i.name!==n.name||i.args.length===0){let a=k(s.returnType),l;throw i.kind==="Var"&&!s.declaredReturn?l=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${r}\``:`declare the return type of \`${s.name}\` as \`-> ${r}\`, or handle the error with \`match\``:n.name==="Result"&&i.kind==="Enum"&&i.name==="Option"?l=`change the return type of \`${s.name}\` to \`${r}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&i.kind==="Enum"&&i.name==="Result"?l=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${r}\``:l=`change the return type of \`${s.name}\` to \`${r}\`, or handle the error with \`match\``,f("E0327",`\`?\` on \`${t}\` cannot return from function \`${s.name}\`, which returns \`${a}\``,e.pos,1,l)}return n.name==="Result"&&this.unify(i.args[1],n.args[1],e.pos,`\`?\` returns the error from \`${t}\`; the error type must match the return type \`${k(i)}\``,1),E(n.args[0]??q())}checkArm(e,n,s,i,t){let r=e.pattern;if(r.enumName.name!==n)throw this.typeNames.get(r.enumName.name)===void 0?f("E0322",`cannot find enum \`${r.enumName.name}\``,r.enumName.pos,r.enumName.name.length):f("E0322",`pattern \`${r.enumName.name}::${r.variant.name}\` does not match an enum of type \`${n}\``,r.pos,r.enumName.name.length,`use \`${n}::...\` here`);let a=s.variants.find(u=>u.name===r.variant.name);if(!a)throw f("E0322",`enum \`${n}\` has no variant \`${r.variant.name}\``,r.variant.pos,r.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(i.has(a.name))throw f("E0322",`variant \`${n}::${a.name}\` is already covered by an earlier arm`,r.pos,n.length);if(i.add(a.name),r.bindings.length!==a.fields.length){let u=a.fields.length;throw f("E0322",`pattern \`${n}::${a.name}\` needs ${u} ${u===1?"binding":"bindings"}, but ${r.bindings.length} ${r.bindings.length===1?"was":"were"} given`,r.pos,n.length,u===0?`write \`${n}::${a.name}\` without parentheses`:`write \`${n}::${a.name}(${a.fields.map((p,d)=>`x${d+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let u=0;u<r.bindings.length;u++){let p=r.bindings[u];if(this.checkNoBuiltinName(p.name,p.pos,"a binding name"),r.bindings.slice(0,u).some(d=>d.name===p.name))throw f("E0315",`binding \`${p.name}\` is given more than once`,p.pos,p.name.length,"give each binding a different name");this.bind(p.name,{type:a.fields[u],mutable:!1})}let l=this.checkExpr(e.body,E(t).kind==="Var"?void 0:t);this.scopes.pop(),this.unify(t,l,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,n){let s=n?E(n):null;if(s&&s.kind==="List"){let r=s.elem,a=E(r);for(let l=0;l<e.elems.length;l++){let u=e.elems[l],p=this.checkExpr(u,a.kind==="Var"||a.kind==="IntLit"?r:a);a=this.unify(r,p,u.pos,"all list elements must have the same type")}return Q(a)}if(e.elems.length===0)throw f("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let i=e.elems[0],t=this.checkExpr(i);for(let r=1;r<e.elems.length;r++){let a=e.elems[r],l=this.checkExpr(a);t=this.unify(t,l,a.pos,"all list elements must have the same type")}return Q(t)}checkIndex(e){let n=this.checkExpr(e.base),s=this.checkExpr(e.index,B);this.unify(B,s,e.index.pos,`a list index must be \`Int\`, found \`${k(s)}\``);let i=E(n);if(i.kind==="List")return i.elem;if(i.kind==="Var"){let t=q();return this.constraints.push({kind:"indexRead",base:n,result:t,pos:e.index.pos}),t}throw i.kind==="Param"?f("E0323",`cannot index into a value of the type parameter \`${i.name}\``,e.base.pos,1,"indexing works on `List` values only"):f("E0323",`only a \`List\` can be indexed, found \`${k(i)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,n){if(e.args.length!==n)throw f("E0303",e.args.length===0?`\`${e.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}methodNames(e){let n=this.methods.get(e);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(e){let n=this.checkExpr(e.base),s=E(n),i=e.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let a=k(s);if(i==="unwrap"||i==="expect"){let l=i==="unwrap"?0:1;if(e.args.length!==l)throw f("E0303",`method \`${a}.${i}\` takes ${l} ${l===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,i.length,i==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message');if(i==="expect"){let u=e.args[0],p=this.checkExpr(u,O);this.unify(O,p,u.pos,"the message of `expect` has type `String`")}return s.args[0]??q()}throw f("E0320",`\`${a}\` has no method \`${i}\``,e.method.pos,i.length,"use `unwrap()`, `expect(message)`, or `match` on Result and Option values")}if(s.kind==="Map")return this.checkMapMethod(e,s);if(s.kind==="Set")return this.checkSetMethod(e,s);if(s.kind==="Var")throw f("E0320",`cannot call method \`${i}\` because the receiver type is not known yet`,e.method.pos,i.length,"add a type annotation to the variable");if(s.kind==="Param")throw f("E0320",`cannot call method \`${i}\` on the type parameter \`${s.name}\``,e.method.pos,i.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw f("E0320",`cannot call method \`${i}\` on a value of type \`${k(n)}\``,e.method.pos,i.length,"methods work on structs only");let t=this.methods.get(s.name)?.get(i);if(!t){let a=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`;throw this.lookupField(s.name,i)!==null?f("E0320",`struct \`${s.name}\` has no method \`${i}\``,e.method.pos,i.length,`\`${i}\` is a field; use value.${i} without parentheses`):f("E0320",`struct \`${s.name}\` has no method \`${i}\``,e.method.pos,i.length,a)}this.methodCalls.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let r=t.params.length-1;if(e.args.length!==r)throw f("E0303",`method \`${s.name}.${i}\` takes ${r} ${r===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,i.length,`the signature is \`${i}(${t.params.slice(1).map(k).join(", ")}) -> ${k(t.returnType)}\``);for(let a=0;a<e.args.length;a++){let l=e.args[a],u=t.params[a+1],p=this.checkExpr(l,u);this.unify(u,p,l.pos,`argument ${a+1} of method \`${i}\` has type \`${k(u)}\``)}return t.returnType}checkWebCallback(e,n,s,i){let t=this.checkExpr(e),r=E(t),a=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(r.kind!=="Fn")throw f("E0301",`the ${i} callback of \`${s}\` must be \`${a}\`, found \`${k(t)}\``,e.pos,void 0,"pass a named function or a nested function with that signature");let l=r.params.length===n.length;if(l){for(let p=0;p<n.length;p++)if(E(r.params[p]).kind!==n[p]){l=!1;break}}let u=E(r.ret).kind;if(l&&u==="Var"&&(E(r.ret).instance=D),!(l&&(u==="Unit"||u==="Var")))throw f("E0301",`the ${i} callback of \`${s}\` must be \`${a}\`, found \`${k(t)}\``,e.pos,void 0,`the expected type is \`${a}\``)}checkMapMethod(e,n){let s=e.method.name,i=n.key,t=n.value,r=()=>ot("Option",[t]),l={insert:{args:[i,t],ret:()=>D},get:{args:[i],ret:r},get_or:{args:[i,t],ret:()=>t},remove:{args:[i],ret:r},contains:{args:[i],ret:()=>A},length:{args:[],ret:()=>B},is_empty:{args:[],ret:()=>A},clear:{args:[],ret:()=>D},keys:{args:[],ret:()=>Q(i)},values:{args:[],ret:()=>Q(t)}}[s];if(!l)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Map: insert, get, get_or, remove, contains, length, is_empty, clear, keys, values");if(e.args.length!==l.args.length){let u=l.args.length;throw f("E0303",`method \`Map.${s}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let u=0;u<e.args.length;u++){let p=e.args[u],d=l.args[u],g=this.checkExpr(p,d);this.unify(d,g,p.pos,`argument ${u+1} of \`Map.${s}\` has type \`${k(d)}\``)}return this.validateKeyType(i,e.method.pos,"Map"),l.ret()}checkSetMethod(e,n){let s=e.method.name,i=n.elem,r={add:{args:[i],ret:()=>D},remove:{args:[i],ret:()=>A},contains:{args:[i],ret:()=>A},length:{args:[],ret:()=>B},clear:{args:[],ret:()=>D},to_list:{args:[],ret:()=>Q(i)}}[s];if(!r)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(e.args.length!==r.args.length){let a=r.args.length;throw f("E0303",`method \`Set.${s}\` takes ${a} ${a===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let a=0;a<e.args.length;a++){let l=e.args[a],u=r.args[a],p=this.checkExpr(l,u);this.unify(u,p,l.pos,`argument ${a+1} of \`Set.${s}\` has type \`${k(u)}\``)}return this.validateKeyType(i,e.method.pos,"Set"),r.ret()}checkCall(e,n){if(Ht.has(e.callee))return this.checkBuiltin(e,n);let s=Ge(e.callee);if(s==="on"){let r="web::on";if(e.args.length!==3)throw f("E0303",`\`${r}\` takes 3 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,"the signature is `web::on(node, event, handler)`");let a=e.args[0],l=e.args[1],u=e.args[2];this.unify(yt,this.checkExpr(a,yt),a.pos,"argument 1 of `web::on` has type `Node`"),this.unify(O,this.checkExpr(l,O),l.pos,"argument 2 of `web::on` has type `String`");let p=this.checkExpr(u),d=E(p);if(d.kind==="String")return this.webCalls.set(e,"on"),D;if(d.kind==="Fn"){let g=d.params.length===0||d.params.length===1&&E(d.params[0]).kind==="Node",x=E(d.ret).kind;if(g&&x==="Var"&&(E(d.ret).instance=D),g&&(x==="Unit"||x==="Var"))return this.webCalls.set(e,"on_closure"),D;throw f("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${k(p)}\``,u.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(O,p,u.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(e,"on"),D}if(s==="fetch"){let r="web::fetch";if(e.args.length<3||e.args.length>4)throw f("E0303",`\`${r}\` takes 3 or 4 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let a=e.args[0];if(this.unify(O,this.checkExpr(a,O),a.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(e.args[1],["String"],r,"on_done"),this.checkWebCallback(e.args[2],["String"],r,"on_error"),e.args.length===4){let l=e.args[3];this.unify(B,this.checkExpr(l,B),l.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(e,"fetch"),D}if(s==="set_timeout"||s==="set_interval"){let r=`web::${s}`;if(e.args.length!==2)throw f("E0303",`\`${r}\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(delay_ms, callback) -> Int\``);let a=e.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`argument 1 of \`${r}\` has type \`Int\``),this.checkWebCallback(e.args[1],[],r,"timer"),this.webCalls.set(e,s),B}if(s==="clear_timeout"||s==="clear_interval"){let r=`web::${s}`;if(e.args.length!==1)throw f("E0303",`\`${r}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(id) -> Unit\``);let a=e.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`argument 1 of \`${r}\` has type \`Int\``),this.webCalls.set(e,s),D}if(s!==null){let r=dt[s],a=`web::${s}`;if(e.args.length!==r.params.length){let l=r.params.length;throw f("E0303",`\`${a}\` takes ${l} ${l===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,`the signature is \`${a}(${r.params.join(", ")}) -> ${r.ret}\``)}for(let l=0;l<e.args.length;l++){let u=e.args[l],p=r.params[l],d=p==="Node"?yt:p==="String"?O:p==="Int"?B:p==="Bool"?A:D,g=this.checkExpr(u,d);this.unify(d,g,u.pos,`argument ${l+1} of \`${a}\` has type \`${p}\``)}return this.webCalls.set(e,s),r.ret==="Node"?yt:r.ret==="String"?O:r.ret==="Int"?B:r.ret==="Bool"?A:D}let i=We(e.callee);if(i!==null){let r=Nt[i],a=`io::${i}`;if(e.args.length!==r.params.length){let u=r.params.length;throw f("E0303",`\`${a}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,`the signature is \`${a}(${r.params.join(", ")}) -> ${r.ret}\``)}let l=u=>u==="String"?O:u==="Int"?B:u==="Bool"?A:u==="Unit"?D:u==="Result<String, String>"?ot("Result",[O,O]):u==="Result<Bool, String>"?ot("Result",[A,O]):Q(O);for(let u=0;u<e.args.length;u++){let p=e.args[u],d=r.params[u],g=l(d),x=this.checkExpr(p,g);this.unify(g,x,p.pos,`argument ${u+1} of \`${a}\` has type \`${d}\``)}return this.ioCalls.set(e,i),l(r.ret)}let t=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!t){let r=this.lookup(e.callee)??this.lookupCapture(e.callee);if(r){let a=E(r.type);if(a.kind!=="Fn")throw f("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`\`${e.callee}\` is a variable of type \`${k(r.type)}\``);if(e.args.length!==a.params.length){let l=a.params.length;throw f("E0303",`function value \`${e.callee}\` takes ${l} ${l===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the type is \`${k(a)}\``)}this.valueCalls.set(e,r.type),this.ctx&&this.exprOwners.set(e,this.ctx.sig);for(let l=0;l<e.args.length;l++){let u=e.args[l],p=a.params[l],d=this.checkExpr(u,p);this.unify(p,d,u.pos,`argument ${l+1} of \`${e.callee}\` has type \`${k(p)}\``)}return a.ret}throw f("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}if(this.callTargets.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig),e.args.length!==t.params.length){let r=t.params.length,a=`${t.name}${t.typeParams.length?`<${t.typeParams.join(", ")}>`:""}(${t.params.map(k).join(", ")})`;throw f("E0303",`function \`${t.name}\` takes ${r} ${r===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${a}\``)}if(t.typeParams.length>0){let r=new Map;for(let l of t.typeParams)r.set(l,q());for(let l=0;l<e.args.length;l++){let u=e.args[l],p=X(t.params[l],r),d=this.checkExpr(u,p);this.unify(p,d,u.pos,`argument ${l+1} of \`${t.name}\` has type \`${k(p)}\``)}for(let l of t.typeParams){let u=r.get(l);if(E(u).kind==="Var")throw f("E0323",`cannot infer type parameter \`${l}\` of \`${t.name}\``,e.calleePos,e.callee.length,`use \`${l}\` in a parameter type so it can be inferred from the arguments`)}let a=q();return this.constraints.push({kind:"callReturn",result:a,sig:t,map:r,pos:e.pos}),a}for(let r=0;r<e.args.length;r++){let a=e.args[r],l=t.params[r],u=this.checkExpr(a,l);this.unify(l,u,a.pos,`argument ${r+1} of \`${t.name}\` has type \`${k(l)}\``)}return this.inferTensorCall(e,t.returnType),t.returnType}checkBuiltin(e,n){let s=e.callee;if(s==="panic"){this.expectArgs(e,1);let l=e.args[0],u=this.checkExpr(l,O);return this.unify(O,u,l.pos,"the message of `panic` needs a `String`"),n??q()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1];this.unify(O,this.checkExpr(l,O),l.pos,`\`${s}\` needs a \`String\` as its first argument`);let p=s==="parse_int_or"?B:U;return this.unify(p,this.checkExpr(u,p),u.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),p}if(s==="print"){this.expectArgs(e,1);let l=e.args[0],u=this.checkExpr(l);return this.constraints.push({kind:"print",arg:u,pos:l.pos}),D}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(e,1);let l=e.args[0],u=this.checkExpr(l),p=s==="to_string"?"str":s;return this.constraints.push({kind:p,arg:u,pos:l.pos}),s==="len"||s==="int"?B:s==="float"?U:O}if(s==="assert"){if(e.args.length<1||e.args.length>2)throw f("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let l=e.args[0],u=this.checkExpr(l,A);if(this.unify(A,u,l.pos,`\`assert\` needs a \`Bool\`, found \`${k(u)}\``),e.args.length===2){let p=e.args[1],d=this.checkExpr(p,O);this.unify(O,d,p.pos,`the \`assert\` message needs a \`String\`, found \`${k(d)}\``)}return D}if(s==="map"||s==="filter"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p);if(d.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(p)}\``,l.pos,1,`call it as \`${s}(list, function)\``);let g=s==="map"?q():A,x={kind:"Fn",params:[d.elem],ret:g},b=this.checkExpr(u,x);return this.unify(x,b,u.pos,s==="map"?`\`map\` needs a function from \`${k(d.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${k(d.elem)}) -> Bool\``),s==="map"?Q(g):Q(d.elem)}if(s==="fold"){this.expectArgs(e,3);let l=e.args[0],u=e.args[1],p=e.args[2],d=this.checkExpr(l),g=E(d);if(g.kind!=="List")throw f("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${k(d)}\``,l.pos,1,"call it as `fold(list, initial, function)`");let x=this.checkExpr(u),b={kind:"Fn",params:[x,g.elem],ret:x},I=this.checkExpr(p,b);return this.unify(b,I,p.pos,`\`fold\` needs a function \`fn(${k(x)}, ${k(g.elem)}) -> ${k(x)}\``),x}if(s==="split"||s==="replace"){this.expectArgs(e,s==="split"?2:3);for(let l of e.args)this.unify(O,this.checkExpr(l,O),l.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?Q(O):O}if(s==="join"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1];return this.unify(Q(O),this.checkExpr(l,Q(O)),l.pos,"`join` needs a `List<String>` as its first argument"),this.unify(O,this.checkExpr(u,O),u.pos,"the separator of `join` has type `String`"),O}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(e,1);let l=e.args[0];return this.unify(O,this.checkExpr(l,O),l.pos,`\`${s}\` needs a \`String\``),O}if(s==="starts_with"||s==="ends_with"){this.expectArgs(e,2);for(let l of e.args)this.unify(O,this.checkExpr(l,O),l.pos,`\`${s}\` needs \`String\` arguments`);return A}if(s==="parse_int"||s==="parse_float"){this.expectArgs(e,1);let l=e.args[0];return this.unify(O,this.checkExpr(l,O),l.pos,`\`${s}\` needs a \`String\``),ot("Result",[s==="parse_int"?B:U,O])}if(s==="from_int"||s==="from_float"){this.expectArgs(e,1);let l=e.args[0],u=s==="from_int"?B:U;return this.unify(u,this.checkExpr(l,u),l.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),O}if(s==="from_codepoint"){this.expectArgs(e,1);let l=e.args[0];return this.unify(B,this.checkExpr(l,B),l.pos,"`from_codepoint` needs an `Int` code point"),O}if(s==="char_at"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1];return this.unify(O,this.checkExpr(l,O),l.pos,"`char_at` needs a `String` as its first argument"),this.unify(B,this.checkExpr(u,B),u.pos,"the index of `char_at` has type `Int`"),O}if(s==="contains"||s==="index_of"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p);if(d.kind==="String")return this.unify(O,this.checkExpr(u,O),u.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?A:B;if(d.kind==="List"){let g=this.checkExpr(u,d.elem);this.unify(d.elem,g,u.pos,`the list contains \`${k(d.elem)}\``);let x=E(d.elem);if(x.kind!=="Var"&&x.kind!=="IntLit"&&!Xe.has(x.kind))throw f("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${k(x)}\``,l.pos,1,"use `find` with a predicate for other element types");return s==="contains"?A:B}throw f("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${k(p)}\``,l.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(e,3);let l=e.args[0],u=e.args[1],p=e.args[2],d=this.checkExpr(l),g=E(d);if(g.kind==="String")return this.unify(B,this.checkExpr(u,B),u.pos,"the start of `slice` has type `Int`"),this.unify(B,this.checkExpr(p,B),p.pos,"the end of `slice` has type `Int`"),O;if(g.kind==="List")return this.unify(B,this.checkExpr(u,B),u.pos,"the start of `slice` has type `Int`"),this.unify(B,this.checkExpr(p,B),p.pos,"the end of `slice` has type `Int`"),d;throw f("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${k(d)}\``,l.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(e,1);let l=e.args[0],u=this.checkExpr(l),p=E(u);if(p.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(u)}\``,l.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return p.elem;if(s==="sort"){let d=E(p.elem);if(d.kind!=="Var"&&d.kind!=="IntLit"&&!Xe.has(d.kind))throw f("E0324",`\`sort\` supports Int, Float and String elements, found \`${k(d)}\``,l.pos,1,"use `sort_by` with a comparator for other element types")}return u}if(s==="insert"){this.expectArgs(e,3);let l=e.args[0],u=e.args[1],p=e.args[2],d=this.checkExpr(l),g=E(d);if(g.kind!=="List")throw f("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${k(d)}\``,l.pos,1,"call it as `insert(list, index, value)`");this.unify(B,this.checkExpr(u,B),u.pos,"the index of `insert` has type `Int`");let x=this.checkExpr(p,g.elem);return this.unify(g.elem,x,p.pos,`the list contains \`${k(g.elem)}\``),D}if(s==="remove_at"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p);if(d.kind!=="List")throw f("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${k(p)}\``,l.pos,1,"call it as `remove_at(list, index)`");return this.unify(B,this.checkExpr(u,B),u.pos,"the index of `remove_at` has type `Int`"),d.elem}if(s==="find"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p);if(d.kind!=="List")throw f("E0324",`\`find\` needs a \`List\` as its first argument, found \`${k(p)}\``,l.pos,1,"call it as `find(list, predicate)`");let g={kind:"Fn",params:[d.elem],ret:A},x=this.checkExpr(u,g);return this.unify(g,x,u.pos,`\`find\` needs a function \`fn(${k(d.elem)}) -> Bool\``),B}if(s==="sort_by"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p);if(d.kind!=="List")throw f("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${k(p)}\``,l.pos,1,"call it as `sort_by(list, less)`");let g={kind:"Fn",params:[d.elem,d.elem],ret:A},x=this.checkExpr(u,g);return this.unify(g,x,u.pos,`\`sort_by\` needs a comparator \`fn(${k(d.elem)}, ${k(d.elem)}) -> Bool\``),p}if(s==="abs"){this.expectArgs(e,1);let l=e.args[0],u=this.checkExpr(l),p=E(u);if(p.kind==="Int"||p.kind==="IntLit")return B;if(p.kind==="Float")return U;throw f("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${k(u)}\``,l.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(e,1);let l=e.args[0];return this.unify(U,this.checkExpr(l,U),l.pos,`\`${s}\` needs a \`Float\``),U}if(s==="min"||s==="max"){this.expectArgs(e,2);let l=e.args[0],u=e.args[1],p=this.checkExpr(l),d=E(p),g=d.kind==="Float"?U:d.kind==="Int"||d.kind==="IntLit"?void 0:null;if(g===null)throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(p)}\``,l.pos,1,"pass two numbers of the same type");let x=this.checkExpr(u,g??void 0),b=this.unify(p,x,u.pos,`\`${s}\` needs both arguments to have the same numeric type`),I=E(b);if(I.kind==="Float")return U;if(I.kind==="Int"||I.kind==="IntLit")return B;throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(b)}\``,u.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(e,s==="pow"?2:1);for(let l of e.args)this.unify(U,this.checkExpr(l,U),l.pos,`\`${s}\` needs \`Float\` arguments`);return U}if(s==="random"){this.expectArgs(e,1);let l=e.args[0];return this.unify(B,this.checkExpr(l,B),l.pos,"`random` needs an `Int` seed"),U}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(e,2);let i=e.args[0],t=e.args[1],r=this.checkExpr(i),a=E(r);if(a.kind==="List"){let l=this.checkExpr(t,a.elem);return this.unify(a.elem,l,t.pos,`the list contains \`${k(a.elem)}\``),D}if(a.kind==="Var"){let l=this.checkExpr(t);return this.constraints.push({kind:"push",list:r,value:l,pos:i.pos}),D}throw a.kind==="Param"?f("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${a.name}\``,i.pos,1,"a generic function body can only push to a value typed `List<T>`"):f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(a)}\``,i.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let n=[];for(let s of e.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(e.kind==="ident"){let n=this.lookup(e.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(e,n,s){for(let i of e)if(i<=0)throw f("E0325",`tensor \`${n}\` shape mismatch: ${tt(e)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,n){let s=e.callee;if(!s.startsWith(St))return;let i=s.slice(St.length),t=e.args;if((i==="zeros"||i==="ones"||i==="filled")&&t.length===1){let r=this.staticShapeList(t[0]);r&&(this.validateStaticShape(r,i,t[0].pos),this.tensorShapes.set(e,r));return}if(i==="variable"&&t.length===3){let r=this.staticShapeList(t[1]);r&&(this.validateStaticShape(r,i,t[1].pos),this.checkStaticElementCount(i,t[0],r,t[0].pos),this.tensorShapes.set(e,r));return}if(i==="from_list"&&t.length===2){let r=this.staticShapeList(t[1]);r&&(this.validateStaticShape(r,i,t[1].pos),this.checkStaticElementCount(i,t[0],r,t[0].pos),this.tensorShapes.set(e,r));return}if((i==="add"||i==="sub"||i==="mul"||i==="div")&&t.length===2){let r=this.staticShapeOf(t[0]),a=this.staticShapeOf(t[1]);if(r&&a&&!Ye(r,a))throw f("E0325",`tensor \`${i}\` shape mismatch: ${tt(r)} and ${tt(a)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");r?this.tensorShapes.set(e,r):a&&this.tensorShapes.set(e,a);return}if(i==="scale"&&t.length===2){let r=this.staticShapeOf(t[0]);r&&this.tensorShapes.set(e,r);return}if(i==="matmul"&&t.length===2){let r=this.staticShapeOf(t[0]),a=this.staticShapeOf(t[1]);if(r&&a){if(r.length!==2||a.length!==2)throw f("E0325",`tensor \`matmul\` shape mismatch: ${tt(r)} and ${tt(a)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(r[1]!==a[0])throw f("E0325",`tensor \`matmul\` shape mismatch: ${tt(r)} and ${tt(a)} (inner dimensions ${r[1]} and ${a[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[r[0],a[1]])}return}if(i==="transpose"&&t.length===1){let r=this.staticShapeOf(t[0]);if(r){if(r.length!==2)throw f("E0325",`tensor \`transpose\` shape mismatch: ${tt(r)} is rank ${r.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[r[1],r[0]])}return}if(i==="reshape"&&t.length===2){let r=this.staticShapeOf(t[0]),a=this.staticShapeList(t[1]);if(a&&this.validateStaticShape(a,i,t[1].pos),r&&a){let l=fe(r),u=fe(a);if(l!==u)throw f("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${tt(r)} (${l} elements) to ${tt(a)} (${u} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}a&&this.tensorShapes.set(e,a);return}if((i==="relu"||i==="sigmoid"||i==="tanh")&&t.length===1){let r=this.staticShapeOf(t[0]);r&&this.tensorShapes.set(e,r);return}if(i==="augment"&&t.length===1){let r=this.staticShapeOf(t[0]);if(r){if(r.length!==2)throw f("E0325",`tensor \`augment\` shape mismatch: ${tt(r)} is rank ${r.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[r[0],r[1]+1])}return}if((i==="sum"||i==="mean")&&t.length===1){this.staticShapeOf(t[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,n,s,i){if(n.kind!=="list")return;let t=fe(s);if(n.elems.length!==t)throw f("E0325",`tensor \`${e}\` shape mismatch: list has ${n.elems.length} elements and shape ${tt(s)} needs ${t}`,i,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,n){let s=e.op,i=n!==void 0&&E(n).kind==="Float";if(s==="&&"||s==="||"){let l=this.checkExpr(e.left,A);this.unify(A,l,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(l)}\` on the left`);let u=this.checkExpr(e.right,A);return this.unify(A,u,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(u)}\` on the right`),A}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let l=this.checkExpr(e.left,i?U:void 0),u=this.checkExpr(e.right,i?U:void 0),p=Ze(l),d=Ze(u);if(p||d){if(s==="%")throw f("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(p&&d){let T=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",y=this.staticShapeOf(e.left),L=this.staticShapeOf(e.right);if(y&&L&&!Ye(y,L))throw f("E0325",`tensor \`${T}\` shape mismatch: ${tt(y)} and ${tt(L)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let w=this.unify(l,u,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,T),y?this.tensorShapes.set(e,y):L&&this.tensorShapes.set(e,L),w}if(s==="*"){if(p){let y=E(u);if(y.kind==="Float"||y.kind==="IntLit"){y.kind==="IntLit"&&this.unify(U,u,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let L=this.staticShapeOf(e.left);return L&&this.tensorShapes.set(e,L),l}throw f("E0307",`\`*\` between a Tensor and \`${k(u)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let T=E(l);if(T.kind==="Float"||T.kind==="IntLit"){T.kind==="IntLit"&&this.unify(U,l,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let y=this.staticShapeOf(e.right);return y&&this.tensorShapes.set(e,y),u}throw f("E0307",`\`*\` between \`${k(l)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let b=p?"left":"right";throw f("E0307",`\`${s}\` is not defined between a Tensor and \`${k(p?u:l)}\` on the ${b}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}i&&(this.unify(U,l,e.left.pos),this.unify(U,u,e.right.pos));let g=this.unify(l,u,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(l)}\` and the right side is \`${k(u)}\``),x=E(g);if(x.kind==="Param")throw f("E0307",`\`${s}\` is not available for the type parameter \`${x.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:g,pos:e.opPos}),s==="%"?B:g}let t=this.checkExpr(e.left),r=this.checkExpr(e.right,t),a=this.unify(t,r,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(t)}\` and the right side is \`${k(r)}\``);return this.constraints.push({kind:"binary",op:s,operand:a,pos:e.opPos}),A}checkConstraint(e){switch(e.kind){case"binary":{let n=E(e.operand);if(n.kind==="Error")return;let s=k(n),i=e.op;if(n.kind==="Param")throw f("E0307",`\`${i}\` is not available for the type parameter \`${n.name}\``,e.pos,i.length,"a generic function body cannot use operators on a type parameter");if(i==="+"||i==="-"||i==="*"||i==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||i==="+"&&n.kind==="String")return;let t=i==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${i}\` works on two Int values or two Float values`;throw f("E0307",`\`${i}\` is not defined for \`${s}\``,e.pos,i.length,t)}if(i==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw f("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(i==="<"||i==="<="||i===">"||i===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw f("E0307",`\`${i}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,i.length,"compare numbers of the same type")}if(i==="=="||i==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;throw f("E0307",`\`${i}\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${s}\``,e.pos,i.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=E(e.operand);if(n.kind==="Param")throw f("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw f("E0307",`unary \`-\` is not defined for \`${k(n)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let n=E(e.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${k(n)}\``;throw f("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool and String")}case"len":{let n=E(e.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):f("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${k(n)}\``,e.pos,3)}case"str":{let n=E(e.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):f("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${k(n)}\``,e.pos,3)}case"int":{let n=E(e.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):f("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${k(n)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=E(e.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):f("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${k(n)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=E(e.list);if(n.kind==="List"){this.unify(n.elem,e.value,e.pos,`the list contains \`${k(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(n)}\``,e.pos,1)}case"varUnit":{if(E(e.type).kind==="Unit")throw f("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=E(e.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!Zt(e.sig.decl.body))throw f("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${k(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot access field \`${e.field}\` on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot access field \`${e.field}\` on a value of type \`${k(n)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot assign to a field: \`${k(n)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${k(s)}\``);return}case"indexRead":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0323",`cannot index into a value of the type parameter \`${n.name}\``,e.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw f("E0323",`only a \`List\` can be indexed, found \`${k(n)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,n.elem,e.pos);return}case"callReturn":{let n=X(e.sig.returnType,e.map);this.unify(e.result,n,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let i=this.program.items[0];throw f("E0317","this program has no `main` function",{file:i?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw f("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw f("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let n=E(e.returnType);n.kind==="Var"&&(n.instance=D);let s=E(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw f("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${k(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function Zt(o){for(let e of o.stmts)if(tn(e))return!0;return!1}function tn(o){return o.kind==="return"?!0:o.kind==="if"&&o.else?"stmts"in o.else?Zt(o.then)&&Zt(o.else):Zt(o.then)&&tn(o.else):!1}function Ze(o){let e=E(o);return e.kind==="Struct"&&je(e.name)}function Ye(o,e){if(o.length!==e.length)return!1;for(let n=0;n<o.length;n++)if(o[n]!==e[n])return!1;return!0}function tt(o){return"["+o.join(", ")+"]"}function fe(o){let e=1;for(let n of o)e*=n;return e}function en(o){return o.startsWith("List<")}function Z(o){return!o.startsWith("List<")||!o.endsWith(">")?null:o.slice(5,-1)}function On(o){let e=[],n=0,s=0;for(let i=0;i<o.length;i++){let t=o[i];t==="<"||t==="("?n++:t===">"||t===")"?n--:t===","&&n===0&&(e.push(o.slice(s,i)),s=i+1)}return e.push(o.slice(s)),e}function bt(o){return o.startsWith("Map<")&&o.endsWith(">")}function Mt(o){return o.startsWith("Set<")&&o.endsWith(">")}function Yt(o){if(!bt(o))return null;let e=On(o.slice(4,-1));return e.length!==2?null:{key:e[0],value:e[1]}}function Qt(o){return Mt(o)?o.slice(4,-1):null}function nn(o){if(o==="Int")return 0;if(o==="Float")return 1;if(o==="String")return 2;throw new Error(`internal error: unsupported collection key type ${o}`)}function ft(o){return o.startsWith("fn(")}function Dt(o){if(!ft(o))throw new Error(`internal error: ${o} is not a function type`);let e=(a,l)=>{let u=[],p=0,d=0;for(let g=0;g<a.length;g++){let x=a[g];x==="("||x==="<"?p++:x===")"||x===">"?p--:p===0&&a.startsWith(l,g)&&(u.push(a.slice(d,g)),g+=l.length-1,d=g+1)}return u.push(a.slice(d)),u},n=0,s=-1;for(let a=3;a<o.length;a++){let l=o[a];if(l==="("||l==="<")n++;else if(l===")"||l===">"){if(l===")"&&n===0){s=a;break}n--}}if(s<0||!o.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${o}`);let i=o.slice(3,s),t=i===""?[]:e(i,",").map(a=>a.trim()),r=o.slice(s+3).trim();return{params:t,ret:r}}function M(o){switch(o.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return o.type;case"call":return o.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return o.type;case"push":return"Unit"}}var m=127,v=126,it=124,lt=16,W=8,Mn={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},ge={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[v]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,v],results:[m]},from_codepoint:{params:[v],results:[m]},str_slice:{params:[m,v,v],results:[m]},list_index_of:{params:[m,v,m],results:[v]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[it,it],results:[it]},round_f64:{params:[it],results:[it]},random_f64:{params:[v],results:[it]},web_on_closure:{params:[v,m,m,m],results:[]},web_fetch:{params:[m,v,m,m],results:[]},web_set_timeout:{params:[v,m],results:[v]},web_set_interval:{params:[v,m],results:[v]},web_clear_timeout:{params:[v],results:[]},web_clear_interval:{params:[v],results:[]}},Bn={Int:{name:"print_i64",params:[v],results:[]},Float:{name:"print_f64",params:[it],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},z=class{constructor(){$(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let i=Number(s&0x7fn);s>>=7n;let t=(i&64)!==0,r=s===0n&&!t||s===-1n&&t;if(this.byte(r?i:i|128),r)break}}f64(e){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,e,!0);let s=new Uint8Array(n);for(let i of s)this.byte(i)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let n=new TextEncoder().encode(e);this.uleb(n.length);for(let s of n)this.byte(s)}vec(e){this.uleb(e.length);for(let n of e)this.raw(n)}},V=class{constructor(){$(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let i=Number(s&0x7fn);s>>=7n;let t=(i&64)!==0,r=s===0n&&!t||s===-1n&&t;if(this.byte(r?i:i|128),r)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},te=["alloc","free_raw","retain","drop_string","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function j(o,e){let n=[],s=0;for(;s<o.length;){let r=o[s],a=1;for(;s+a<o.length&&o[s+a]===r;)a++;let l=new z;l.uleb(a),l.byte(r),n.push(l.bytes),s+=a}let i=new z;i.vec(n),i.raw(e.b),i.byte(11);let t=new z;return t.uleb(i.bytes.length),t.raw(i.bytes),t.bytes}function Pn(o,e,n,s){let i=[];{let t=new V;t.lget(0),t.i32(lt+7),t.op(106),t.i32(-8),t.op(113),t.lset(1),t.i32(0),t.lset(7),t.i32(0),t.lset(8),t.i32(0),t.lset(3),t.gget(1),t.lset(2),t.blockVoid(),t.loopVoid(),t.lget(2),t.op(69),t.brIf(1),t.lget(2),t.load32(4),t.lget(1),t.op(79),t.ifVoid(),t.lget(7),t.op(69),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.elseOp(),t.lget(2),t.load32(4),t.lget(7),t.load32(4),t.op(73),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.end(),t.end(),t.end(),t.lget(2),t.lset(3),t.lget(2),t.load32(12),t.lset(2),t.br(0),t.end(),t.end(),t.lget(7),t.op(69),t.ifVoid(),t.gget(0),t.lset(4),t.lget(4),t.lget(1),t.op(106),t.gset(0),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(75),t.ifVoid(),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(107),t.i32(65535),t.op(106),t.i32(16),t.op(118),t.op(64,0),t.op(26),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(lt),t.op(106),t.op(15),t.end(),t.lget(7),t.lset(4),t.lget(7),t.lset(2),t.lget(8),t.lset(3),t.lget(3),t.op(69),t.ifVoid(),t.lget(2),t.load32(12),t.gset(1),t.elseOp(),t.lget(3),t.lget(2),t.load32(12),t.store32(12),t.end(),t.lget(2),t.load32(4),t.lget(1),t.op(107),t.lset(5),t.lget(5),t.i32(32),t.op(79),t.ifVoid(),t.lget(2),t.lget(1),t.store32(4),t.lget(2),t.lget(1),t.op(106),t.lset(6),t.lget(6),t.lget(5),t.store32(4),t.lget(6),t.gget(1),t.store32(12),t.lget(6),t.gset(1),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(lt),t.op(106),i.push(j([m,m,m,m,m,m,m,m],t))}{let t=new V;t.lget(0),t.i32(lt),t.op(107),t.lset(1),t.lget(1),t.gget(1),t.store32(12),t.lget(1),t.gset(1),i.push(j([m],t))}{let t=new V;t.lget(0),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.i32(lt),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.lget(0),t.op(15),t.end(),t.lget(0),t.i32(lt),t.op(107),t.lget(1),t.i32(1),t.op(106),t.store32(0),t.lget(0),i.push(j([m],t))}{let t=new V;t.lget(0),t.op(69),t.ifVoid(),t.op(15),t.end(),t.lget(0),t.i32(lt),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.op(15),t.end(),t.lget(1),t.i32(1),t.op(107),t.lset(1),t.lget(0),t.i32(lt),t.op(107),t.lget(1),t.store32(0),t.lget(1),t.op(69),t.ifVoid(),t.lget(0),t.call(o.free_raw),t.end(),i.push(j([m,m],t))}{let t=new V;t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(3),t.op(106),t.lget(1),t.lget(3),t.op(106),t.load8u(0),t.store8(0),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),i.push(j([m],t))}{let t=new V;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(o.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(4),t.i32(4),t.op(106),t.lget(0),t.i32(4),t.op(106),t.lget(2),t.call(o.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(2),t.op(106),t.lget(1),t.i32(4),t.op(106),t.lget(3),t.call(o.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),i.push(j([m,m,m,m],t))}{let t=new V;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(4),t.op(106),t.load8u(4),t.lget(1),t.lget(4),t.op(106),t.load8u(4),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(4),t.i32(1),t.op(106),t.lset(4),t.br(0),t.end(),t.end(),t.i32(1),i.push(j([m,m,m],t))}{let t=new V;t.lget(0),t.i64(0n),t.op(83),t.lset(1),t.lget(1),t.ifResult(v),t.i64(0n),t.lget(0),t.op(125),t.op(5),t.lget(0),t.end(),t.lset(2),t.i32(1),t.lset(3),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(7),t.i64(10n),t.op(90),t.op(69),t.brIf(1),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),t.lget(3),t.lget(1),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(o.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(5),t.i32(3),t.op(106),t.lset(6),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(6),t.op(106),t.lget(7),t.i64(10n),t.op(130),t.op(167),t.i32(48),t.op(106),t.store8(0),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(6),t.i32(1),t.op(107),t.lset(6),t.lget(7),t.op(80),t.op(69),t.brIf(0),t.end(),t.end(),t.lget(1),t.ifVoid(),t.lget(4),t.i32(4),t.op(106),t.i32(45),t.store8(0),t.end(),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),i.push(j([m,v,m,m,m,m,v],t))}{let t=new V;t.lget(0),t.ifResult(m),t.i32(e),t.op(5),t.i32(n),t.end(),i.push(j([],t))}{let t=new V;t.i32(24),t.call(o.alloc),t.lset(0),t.lget(0),t.i64(0n),t.store64(0),t.lget(0),t.i64(0n),t.store64(8),t.lget(0),t.i32(0),t.store32(16),t.lget(0),i.push(j([m],t))}{let t=new V;t.lget(0),t.load64(0),t.lset(2),t.lget(0),t.load64(8),t.lset(3),t.lget(2),t.lget(3),t.op(81),t.ifVoid(),t.lget(3),t.i64(0n),t.op(81),t.ifResult(v),t.i64(4n),t.elseOp(),t.lget(3),t.i64(2n),t.op(126),t.end(),t.lset(4),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.call(o.alloc),t.lset(5),t.lget(2),t.i64(0n),t.op(85),t.ifVoid(),t.lget(5),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.call(o.memcpy),t.end(),t.lget(0),t.load32(16),t.op(69),t.op(69),t.ifVoid(),t.lget(0),t.load32(16),t.call(o.free_raw),t.end(),t.lget(0),t.lget(5),t.store32(16),t.lget(0),t.lget(4),t.store64(8),t.end(),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.lget(2),t.i64(1n),t.op(124),t.store64(0),i.push(j([v,v,v,m],t))}{let t=new V;t.lget(0),t.load64(0),i.push(j([],t))}{let t=new V;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(1),t.lget(0),t.load64(0),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),i.push(j([],t))}{let t=new V;t.lget(0),t.load64(0),t.op(80),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load32(16),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),i.push(j([],t))}{let t=new V;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(85),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.i64(0n),t.call(o.list_push),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(1),t.lget(4),t.op(83),t.op(69),t.brIf(1),t.lget(0),t.load32(16),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(5),t.i32(8),t.op(107),t.load64(0),t.store64(0),t.lget(4),t.i64(1n),t.op(125),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(2),t.store64(0),i.push(j([v,v,m],t))}{let t=new V;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(4),t.lget(4),t.load64(0),t.lset(2),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.i32(0),t.op(75),t.ifVoid(),t.lget(4),t.lget(4),t.i32(8),t.op(106),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.call(o.memcpy),t.end(),t.lget(0),t.lget(3),t.i64(1n),t.op(125),t.store64(0),t.lget(2),i.push(j([v,v,m],t))}{let t=new V;an(t),t.lget(0),t.lget(0),t.load32(W),t.op(17),t.uleb(s),t.uleb(0),t.lget(0),t.call(o.free_raw),i.push(j([m],t))}{let t=new V;t.i32(80),t.call(o.alloc),t.lset(1);for(let r of[0,8,16,24,32,40,48,56,64,72])t.lget(1),t.i64(0n),t.store64(r);t.lget(1),t.lget(0),t.store64(48),t.lget(1),i.push(j([m],t))}{let t=new V;t.lget(0),t.i64(2n),t.op(81),t.ifVoid(),t.lget(1),t.op(167),t.load32(0),t.op(173),t.lset(4),t.i64(0x14650fb0739d0383n),t.lset(2),t.i64(0n),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(4),t.op(89),t.brIf(1),t.lget(2),t.lget(1),t.op(167),t.lget(3),t.op(167),t.op(106),t.load8u(0),t.op(173),t.op(133),t.i64(0x100000001b3n),t.op(126),t.lset(2),t.lget(3),t.i64(1n),t.op(124),t.lset(3),t.br(0),t.end(),t.end(),t.lget(2),t.op(15),t.end(),t.lget(1),t.lset(2),t.lget(0),t.i64(1n),t.op(81),t.ifVoid(),t.lget(2),t.i64(-9223372036854775808n),t.op(81),t.ifVoid(),t.i64(0n),t.lset(2),t.end(),t.end(),t.lget(2),t.lget(2),t.i64(30n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0xbf58476d1ce4e5b9n),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(27n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0x94d049bb133111ebn),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(31n),t.op(136),t.op(133),t.lset(2),t.lget(2),i.push(j([v,v,v],t))}{let t=new V,r=(a,l)=>{t.lget(0),t.load64(16),t.op(167),t.lget(a),l&&(t.i64(1n),t.op(125)),t.i64(8n),t.op(126),t.op(167),t.op(106)};t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(2),t.lget(0),t.load64(48),t.lget(1),t.call(o.map_hash),t.lget(2),t.op(131),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(3),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(173),t.lset(4),t.lget(4),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(48),t.i64(2n),t.op(81),t.ifResult(m),r(4,!0),t.load64(0),t.op(167),t.lget(1),t.op(167),t.call(o.eq),t.elseOp(),t.lget(0),t.load64(48),t.i64(1n),t.op(81),t.ifResult(m),r(4,!0),t.loadF64(0),t.lget(1),t.op(191),t.op(97),t.elseOp(),r(4,!0),t.load64(0),t.lget(1),t.op(81),t.end(),t.end(),t.ifVoid(),t.lget(4),t.op(167),t.op(15),t.end(),t.lget(3),t.i64(1n),t.op(124),t.lget(2),t.op(131),t.lset(3),t.br(0),t.end(),t.end(),t.i32(0),i.push(j([v,v,v],t))}{let t=new V;t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.lget(0),t.load64(0),t.i64(1n),t.op(124),t.lget(0),t.load64(40),t.i64(3n),t.op(126),t.i64(4n),t.op(127),t.op(85),t.op(114),t.ifVoid(),t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifResult(v),t.i64(8n),t.elseOp(),t.lget(0),t.load64(40),t.i64(2n),t.op(126),t.end(),t.lset(1),t.lget(1),t.i64(4n),t.op(126),t.op(167),t.call(o.alloc),t.lset(2),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(1),t.op(89),t.brIf(1),t.lget(2),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(1),t.i64(1n),t.op(125),t.lset(9),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.load64(48),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(o.map_hash),t.lget(9),t.op(131),t.lset(8),t.blockVoid(),t.loopVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(8),t.i64(1n),t.op(124),t.lget(9),t.op(131),t.lset(8),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load64(32),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(3),t.call(o.free_raw),t.end(),t.lget(0),t.lget(2),t.op(173),t.store64(32),t.lget(0),t.lget(1),t.store64(40),t.end(),t.lget(0),t.load64(0),t.lget(0),t.load64(8),t.op(81),t.ifVoid(),t.lget(0),t.load64(8),t.i64(0n),t.op(81),t.ifResult(v),t.i64(4n),t.elseOp(),t.lget(0),t.load64(8),t.i64(2n),t.op(126),t.end(),t.lset(5),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(o.alloc),t.lset(6),t.lget(0),t.load64(16),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(6),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(o.memcpy),t.lget(3),t.call(o.free_raw),t.end(),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(o.alloc),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(7),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(o.memcpy),t.lget(3),t.call(o.free_raw),t.end(),t.lget(0),t.lget(6),t.op(173),t.store64(16),t.lget(0),t.lget(7),t.op(173),t.store64(24),t.lget(0),t.lget(5),t.store64(8),t.end(),i.push(j([v,m,m,v,v,m,m,v,v],t))}{let t=new V;t.lget(0),t.call(o.map_grow),t.lget(0),t.lget(1),t.call(o.map_find),t.lset(4),t.lget(4),t.ifVoid(),t.lget(4),t.op(173),t.i64(1n),t.op(125),t.lset(5),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(8),t.lget(0),t.lget(8),t.store64(64),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.i32(1),t.op(15),t.elseOp(),t.lget(0),t.load64(0),t.lset(5),t.lget(0),t.load64(16),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.lget(0),t.lget(5),t.i64(1n),t.op(124),t.store64(0),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(7),t.lget(0),t.load64(48),t.lget(1),t.call(o.map_hash),t.lget(7),t.op(131),t.lset(6),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(5),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(6),t.i64(1n),t.op(124),t.lget(7),t.op(131),t.lset(6),t.br(1),t.end(),t.end(),t.end(),t.i32(0),t.op(15),t.end(),t.i32(0),i.push(j([v,m,v,v,v,v],t))}{let t=new V;t.lget(0),t.lget(1),t.call(o.map_find),t.lset(2),t.lget(2),t.ifVoid(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(4),t.lget(0),t.lget(4),t.store64(72),t.i32(1),t.op(15),t.end(),t.i32(0),i.push(j([m,v,v],t))}{let t=new V;t.lget(0),t.lget(1),t.call(o.map_find),t.lset(2),t.lget(2),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(16),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(56),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(64),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.i64(1n),t.op(124),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load64(40),t.lset(8),t.lget(8),t.i64(0n),t.op(85),t.ifVoid(),t.lget(8),t.i64(1n),t.op(125),t.lset(6),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(8),t.op(89),t.brIf(1),t.lget(0),t.load64(32),t.op(167),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.load64(48),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(o.map_hash),t.lget(6),t.op(131),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(5),t.i64(1n),t.op(124),t.lget(6),t.op(131),t.lset(5),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.end(),t.i32(1),i.push(j([m,v,v,v,v,v,v],t))}{let t=new V;t.lget(0),t.load64(0),i.push(j([],t))}{let t=new V;t.call(o.list_new),t.lset(3),t.lget(0),t.load64(0),t.lset(4),t.i64(0n),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(5),t.lget(4),t.op(89),t.brIf(1),t.lget(1),t.ifResult(v),t.lget(0),t.load64(24),t.elseOp(),t.lget(0),t.load64(16),t.end(),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(6),t.lget(2),t.ifVoid(),t.lget(6),t.i64(0n),t.op(82),t.ifVoid(),t.lget(6),t.op(167),t.call(o.retain),t.op(173),t.lset(6),t.end(),t.end(),t.lget(3),t.lget(6),t.call(o.list_push),t.lget(5),t.i64(1n),t.op(124),t.lset(5),t.br(0),t.end(),t.end(),t.lget(3),i.push(j([m,v,v,v],t))}return i}function kt(o,e){return e.structs.some(n=>n.name===o)}function wt(o,e){return e.enums.some(n=>n.name===o)}function mt(o,e){return o==="String"||o.startsWith("List<")||bt(o)||Mt(o)||kt(o,e)||wt(o,e)||ft(o)}function Bt(o,e){switch(o){case"Int":return v;case"Float":return it;case"Bool":return m;case"String":return m;case"Unit":return null;default:return mt(o,e)?m:null}}function Pt(o,e){return o.structs.find(n=>n.name===e)??null}function ee(o,e){return o.enums.find(n=>n.name===e)??null}function rn(o,e){let n=Pt(o,e);if(!n)throw new Error(`internal error: unknown struct ${e}`);return Math.max(W,n.fields.length*W)}function Wt(o,e,n){let s=Pt(o,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let i=s.fields.findIndex(t=>t.name===n);if(i<0)throw new Error(`internal error: unknown field ${e}.${n}`);return i*W}function Rn(o,e,n){let s=Pt(o,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let i=s.fields.find(t=>t.name===n);if(!i)throw new Error(`internal error: unknown field ${e}.${n}`);return i.type}function ne(o,e){let n=ee(o,e);if(!n)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...n.variants.map(i=>i.fields.length));return W*(1+s)}function qt(o,e){if(o==="Int"||o==="Float"||o==="Bool"||o==="Unit"||o==="String")return null;if(o.startsWith("List<")){let n=Z(o);return n===null?`the Wasm back end does not support the type \`${o}\``:qt(n,e)}if(bt(o)){let n=Yt(o);return n?qt(n.key,e)??qt(n.value,e):`the Wasm back end does not support the type \`${o}\``}if(Mt(o)){let n=Qt(o);return n===null?`the Wasm back end does not support the type \`${o}\``:qt(n,e)}return kt(o,e)||wt(o,e)||ft(o)?null:`the Wasm back end does not support \`${o}\``}function Cn(o){let e=(t,r)=>{throw f("E0401",r,t,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(t,r)=>{let a=qt(t,o);a&&e(r,a)},s=t=>{switch(t.kind){case"string":case"int":case"float":case"bool":return;case"var":n(t.type,t.pos);return;case"call":n(t.type,t.pos);for(let r of t.args)s(r);return;case"closure":n(t.fnType,t.pos),n(t.type,t.pos);for(let r of t.captures)n(r.type,t.pos),s(r.value);return;case"call_fn":n(t.fnType,t.pos),n(t.type,t.pos),s(t.callee);for(let r of t.args)s(r);return;case"map":case"filter":n(t.fnType,t.pos),n(t.elemType,t.pos),n(t.type,t.pos),t.kind==="map"&&n(t.outType,t.pos),s(t.list),s(t.fn);return;case"fold":n(t.fnType,t.pos),n(t.elemType,t.pos),n(t.accType,t.pos),n(t.type,t.pos),s(t.list),s(t.init),s(t.fn);return;case"print":n(t.argType,t.pos),s(t.arg);return;case"unary":n(t.type,t.pos),n(t.operandType,t.pos),s(t.operand);return;case"binary":n(t.type,t.pos),n(t.operandType,t.pos),s(t.left),s(t.right);return;case"builtin":n(t.type,t.pos);for(let r of t.argTypes)n(r,t.pos);for(let r of t.args)s(r);return;case"struct_lit":n(t.type,t.pos);for(let r of t.fields)n(r.type,t.pos),s(r.value);return;case"field":n(t.type,t.pos),s(t.base);return;case"variant":n(t.type,t.pos);for(let r of t.args)s(r);return;case"try":n(t.enumName,t.pos),n(t.type,t.pos),s(t.expr);return;case"match":n(t.scrutineeType,t.pos),n(t.type,t.pos),s(t.scrutinee);for(let r of t.arms){for(let a of r.bindings)n(a.type,t.pos);s(r.body)}return;case"list":n(t.type,t.pos),n(t.elemType,t.pos);for(let r of t.elems)s(r);return;case"index":n(t.baseType,t.pos),n(t.elemType,t.pos),n(t.type,t.pos),s(t.base),s(t.index);return;case"if_expr":n(t.type,t.pos),s(t.cond),s(t.thenExpr),s(t.elseExpr);return;case"push":n(M(t.list),t.pos),n(t.elemType,t.pos),s(t.list),s(t.value);return;case"collection":n(t.type,t.pos),n(t.keyType,t.pos),n(t.valueType,t.pos),t.base&&s(t.base);for(let r of t.args)s(r);return;case"web":n(t.type,t.pos);for(let r of t.args)s(r);return;case"io":throw f("E0401","the `io` module works only in native builds",t.pos,1,"build or run this program with the default native target (std/io reads files and stdin)")}},i=t=>{for(let r of t.stmts)switch(r.kind){case"let":n(r.type,r.pos),s(r.init);break;case"assign":n(r.type,r.pos),s(r.value);break;case"field_assign":n(r.fieldType,r.pos),s(r.target),s(r.value);break;case"if":s(r.cond),i(r.then),r.else&&i(r.else);break;case"while":s(r.cond),i(r.body);break;case"for":n(M(r.iterable),r.pos),s(r.iterable),i(r.body);break;case"return":n(r.valueType,r.pos),r.value&&s(r.value);break;case"expr":s(r.expr);break;default:break}};for(let t of o.functions){n(t.returnType,t.pos);for(let r of t.params)n(r.type,t.pos);i(t.body)}}var xe=class{constructor(e,n){$(this,"fn");$(this,"w",new z);$(this,"locals",[]);$(this,"paramCount");$(this,"scopes",[]);$(this,"scopeVars",[]);$(this,"labels",[]);$(this,"ctx");$(this,"mod");this.fn=e;let i=(e.captures?.length??0)>0?1:0;this.paramCount=i+e.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let t=0;t<e.params.length;t++)this.scopes[0].set(e.params[t].name,i+t);if(e.captures)for(let t=0;t<e.captures.length;t++){let r=e.captures[t],a=this.declareTemp(r.type);this.getLocal(0);let l=W*(2+t);r.type==="Int"?this.w.load64(l):r.type==="Float"?this.w.loadF64(l):this.w.load32(l),this.setLocal(a),this.scopes[0].set(r.name,a)}}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let n=Bt(e,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(e,n){let s=Bt(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let i=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,i),i}bindVar(e,n){let s=this.bind(e,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}i32(e){this.op(65),this.w.sleb(BigInt(e),32)}i64(e){this.op(66),this.w.sleb(e,64)}brIf(e){this.op(13),this.w.uleb(e)}br(e){this.op(12),this.w.uleb(e)}ifResult(e){this.op(4,e)}elseOp(){this.op(5)}isHeap(e){return mt(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(kt(e,this.mod)||wt(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let n=e.length-1;n>=0;n--){let s=e[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let n=this.scopeVars.length-1;n>=e;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let n of e.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=M(e.base);this.w.load32(Wt(this.mod,n,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let n=M(e.base),s=Wt(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=M(e.base),s=Wt(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(e),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let n=this.bindVar(e.name,e.type);this.setLocal(n);return}case"assign":{let n=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.type),this.getLocal(s),this.setLocal(n)}else this.expr(e.value),this.setLocal(n);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let n=this.declareTemp(e.fieldType);this.setLocal(n),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,M(e.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let i=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:i}),this.op(3,64),this.labels.push({kind:"loop",boundary:i}),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:i}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let t=e.varType;this.isHeap(t)?(this.w.load32(0),this.cloneTop(t)):this.emitLoadAt(t);let r=this.bindVar(e.varName,e.varType);this.setLocal(r);for(let a of e.body.stmts)this.stmt(a);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let n=this.declareTemp(e.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let i=this.labels[s].kind;if(i==="loop"||i==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(e.expr),M(e.expr)!=="Unit"&&(this.isHeap(M(e.expr))?this.dropTop(M(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let n=e.op;if(n==="&&"){this.expr(e.left),this.op(4,m),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(e.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let i=this.declareTemp("String");this.setLocal(i),this.expr(e.right);let t=this.declareTemp("String");if(this.setLocal(t),this.getLocal(i),this.getLocal(t),n==="+"){this.callHelper("concat");let r=this.declareTemp("String");this.setLocal(r),this.getLocal(i),this.dropTop("String"),this.getLocal(t),this.dropTop("String"),this.getLocal(r);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let r=this.declareTemp("Bool");this.setLocal(r),this.getLocal(i),this.dropTop("String"),this.getLocal(t),this.dropTop("String"),this.getLocal(r);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let i={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(i[n]);return}if(s==="Float"){let i={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(i[n]);return}if(s==="Bool"){let i={"==":70,"!=":71};this.op(i[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(e){this.expr(e.scrutinee);let n=this.declareTemp(e.scrutineeType);this.setLocal(n);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let i of e.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(i.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let r=0;r<i.bindings.length;r++){let a=i.bindings[r];this.getLocal(n);let l=W*(1+r);this.isHeap(a.type)?(this.w.load32(l),this.cloneTop(a.type)):(l!==0&&(this.op(65),this.w.sleb(BigInt(l),32),this.op(106)),this.emitLoadAt(a.type));let u=this.bindVar(a.name,a.type);this.setLocal(u)}let t=M(i.body);this.expr(i.body),s===null?(t!=="Unit"&&(this.isHeap(t)?this.dropTop(t):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(e){let n=e.name,s=e.args,i=e.argTypes,t=p=>{this.expr(s[p]);let d=this.declareTemp("String");return this.setLocal(d),d},r=p=>{this.expr(s[p]);let d=this.declareTemp("Int");return this.setLocal(d),d},a=p=>{this.expr(s[p]);let d=this.declareTemp("Float");return this.setLocal(d),d},l=p=>{this.getLocal(p),this.dropTop("String")},u=(p,d)=>{let g=[];for(let b=0;b<d;b++)g.push(t(b));for(let b of g)this.getLocal(b);this.callImport(p);let x=this.declareTemp(e.type);this.setLocal(x);for(let b=g.length-1;b>=0;b--)l(g[b]);this.getLocal(x)};if(n==="split")return u("str_split",2),!0;if(n==="join"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=t(1);this.getLocal(p),this.getLocal(d),this.callImport("str_join");let g=this.declareTemp("String");return this.setLocal(g),l(d),this.getLocal(p),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="trim"||n==="upper"||n==="lower")return u(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return u("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let p=t(0),d=t(1);this.getLocal(p),this.getLocal(d),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let g=this.declareTemp("Bool");return this.setLocal(g),l(d),l(p),this.getLocal(g),!0}if(n==="parse_int"||n==="parse_float"){let p=n==="parse_int",d=t(0);this.getLocal(d),this.callImport(p?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g);let x=e.type;this.op(65),this.w.sleb(BigInt(ne(this.mod,x)),32),this.callHelper("alloc");let b=this.declareTemp(x);return this.setLocal(b),this.getLocal(b),this.getLocal(g),this.op(69),this.w.store32(0),this.getLocal(g),this.ifVoid(),this.getLocal(b),this.i32(W),this.op(106),this.getLocal(d),this.callImport(p?"parse_i64":"parse_f64"),p?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(b),this.i32(W),this.op(106),this.i32(this.ctx.literalPtr(p?"invalid integer":"invalid float")),this.w.store32(0),this.end(),l(d),this.getLocal(b),!0}if(n==="parse_int_or"||n==="parse_float_or"){let p=n==="parse_int_or",d=t(0);this.getLocal(d),this.callImport(p?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g),this.getLocal(g),this.ifResult(p?v:it),this.getLocal(d),this.callImport(p?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let x=this.declareTemp(p?"Int":"Float");return this.setLocal(x),l(d),this.getLocal(x),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let p=t(0),d=r(1);this.getLocal(p),this.getLocal(d),this.callImport("str_char_at");let g=this.declareTemp("String");return this.setLocal(g),l(p),this.getLocal(g),!0}if(n==="contains"||n==="index_of"){if(i[0]==="String"){let I=t(0),T=t(1);this.getLocal(I),this.getLocal(T),this.callImport(n==="contains"?"str_contains":"str_index_of");let y=n==="contains"?"Bool":"Int",L=this.declareTemp(y);return this.setLocal(L),l(T),l(I),this.getLocal(L),!0}this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]);this.expr(s[1]);let g=this.declareTemp(d);this.setLocal(g),this.getLocal(p),this.getLocal(g),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173);let x=d==="Int"||d==="IntLit"?0:d==="Float"?1:d==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(x),32),this.callImport("list_index_of");let b=this.declareTemp("Int");return this.setLocal(b),this.isHeap(d)&&(this.getLocal(g),this.dropTop(d)),this.getLocal(p),this.dropTop(i[0]),n==="index_of"?(this.getLocal(b),!0):(this.getLocal(b),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(i[0]==="String"){let y=t(0),L=r(1),w=r(2);this.getLocal(y),this.getLocal(L),this.getLocal(w),this.callImport("str_slice");let J=this.declareTemp("String");return this.setLocal(J),l(y),this.getLocal(J),!0}this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]),g=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[1]),this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[2]),this.setLocal(x),this.getLocal(g),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(g),this.end(),this.getLocal(x),this.getLocal(p),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(p),this.callHelper("list_len"),this.setLocal(x),this.end(),this.callHelper("list_new");let b=this.declareTemp(i[0]);this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(g),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(x),this.op(89),this.brIf(1);let T=this.emitLoadListElem(p,I,d);return this.emitPushListElem(b,T,d),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end(),this.getLocal(p),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]);if(n==="pop")this.getLocal(p),this.callHelper("list_pop");else{let x=r(1);if(n==="remove_at")this.getLocal(p),this.getLocal(x),this.callHelper("list_remove");else{this.expr(s[2]);let b=this.declareTemp(d);return this.setLocal(b),this.getLocal(p),this.getLocal(x),this.getLocal(b),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173),this.callHelper("list_insert"),this.getLocal(p),this.dropTop(i[0]),!0}}d==="Float"?this.op(191):(d==="Bool"||this.isHeap(d))&&this.op(167);let g=this.declareTemp(d);return this.setLocal(g),this.getLocal(p),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="reverse"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]);this.callHelper("list_new");let g=this.declareTemp(i[0]);this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(p),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(x),this.blockVoid(),this.loopVoid(),this.getLocal(x),this.i64(0n),this.op(83),this.brIf(1);let b=this.emitLoadListElem(p,x,d);return this.emitPushListElem(g,b,d),this.getLocal(x),this.i64(1n),this.op(125),this.setLocal(x),this.br(0),this.end(),this.end(),this.getLocal(p),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="sort"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]),g=d==="Int"||d==="IntLit"?0:d==="Float"?1:2;this.getLocal(p),this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_sort");let x=this.declareTemp(i[0]);return this.setLocal(x),this.getLocal(p),this.dropTop(i[0]),this.getLocal(x),!0}if(n==="find"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]);this.expr(s[1]);let g=i[1],x=this.declareTemp(g);this.setLocal(x);let b=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(-1n),this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(p),this.callHelper("list_len"),this.op(89),this.brIf(1);let T=this.emitLoadListElem(p,I,d);this.callClosure(x,g,[{idx:T,type:d}]);let y=this.declareTemp("Bool");return this.setLocal(y),this.isHeap(d)&&(this.getLocal(T),this.dropTop(d)),this.getLocal(y),this.ifVoid(),this.getLocal(I),this.setLocal(b),this.br(2),this.end(),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(p),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="sort_by"){this.expr(s[0]);let p=this.declareTemp(i[0]);this.setLocal(p);let d=Z(i[0]);this.expr(s[1]);let g=i[1],x=this.declareTemp(g);this.setLocal(x),this.callHelper("list_new");let b=this.declareTemp(i[0]);this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(p),this.callHelper("list_len"),this.op(89),this.brIf(1);let T=this.emitLoadListElem(p,I,d);this.emitPushListElem(b,T,d),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end();let y=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(1n),this.setLocal(y);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let w=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let J=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let N=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let nt=this.declareTemp("Bool");this.blockVoid(),this.loopVoid(),this.getLocal(y),this.getLocal(b),this.callHelper("list_len"),this.op(89),this.brIf(1),this.getLocal(y),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.i64(0n),this.op(87),this.brIf(1),this.getLocal(b),this.w.load32(16),this.getLocal(L),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(w),this.getLocal(w),this.w.load64(0),this.setLocal(J),this.getLocal(w),this.i32(8),this.op(107),this.w.load64(0),this.setLocal(N);let H=J,et=N;return d==="Float"?(this.getLocal(J),this.op(191),H=this.declareTemp("Float"),this.setLocal(H),this.getLocal(N),this.op(191),et=this.declareTemp("Float"),this.setLocal(et)):(d==="Bool"||this.isHeap(d))&&(this.getLocal(J),this.op(167),H=this.declareTemp(d),this.setLocal(H),this.getLocal(N),this.op(167),et=this.declareTemp(d),this.setLocal(et)),this.callClosure(x,g,[{idx:H,type:d},{idx:et,type:d}]),this.setLocal(nt),this.getLocal(nt),this.op(69),this.brIf(1),this.getLocal(w),this.getLocal(N),this.w.store64(0),this.getLocal(w),this.i32(8),this.op(107),this.getLocal(J),this.w.store64(0),this.getLocal(L),this.i64(1n),this.op(125),this.setLocal(L),this.br(0),this.end(),this.end(),this.getLocal(y),this.i64(1n),this.op(124),this.setLocal(y),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(p),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="abs"){if(i[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let p=this.declareTemp("Int");this.setLocal(p),this.getLocal(p),this.i64(0n),this.op(83),this.ifResult(v),this.i64(0n),this.getLocal(p),this.op(125),this.elseOp(),this.getLocal(p),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let p=i[0]==="Float"?"Float":"Int",d=p==="Float"?a(0):r(0),g=p==="Float"?a(1):r(1);return this.getLocal(d),this.getLocal(g),this.getLocal(d),this.getLocal(g),p==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let p=a(0),d=a(1);return this.getLocal(p),this.getLocal(d),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(e){if(e.name==="panic"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(this.extendedBuiltin(e))return;let n=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){this.expr(e.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(s),this.dropTop(n),this.getLocal(i);return}if(e.name==="str"){if(n==="String"){this.expr(e.args[0]);return}if(n==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(e.name==="float"){if(n==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let i=this.declareTemp("Float");this.setLocal(i),this.getLocal(s),this.dropTop("String"),this.getLocal(i);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(n==="String"){this.expr(e.args[0]);let i=this.declareTemp("String");this.setLocal(i),this.getLocal(i),this.callImport("parse_i64");let t=this.declareTemp("Int");this.setLocal(t),this.getLocal(i),this.dropTop("String"),this.getLocal(t);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}callClosure(e,n,s){this.getLocal(e);for(let i of s)this.getLocal(i.idx);this.getLocal(e),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}emitLoadListElem(e,n,s){this.getLocal(e),this.getLocal(n),this.callHelper("list_at");let i=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(i);let t=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(i),this.w.load32(0),this.cloneTop(s)):(this.getLocal(i),this.emitLoadAt(s)),this.setLocal(t),t}emitPushListElem(e,n,s){this.getLocal(e),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(e){this.expr(e.list);let n=this.declareTemp(M(e.list));this.setLocal(n);let s=-1;e.kind==="fold"&&(s=this.declareTemp(e.accType),this.expr(e.init),this.setLocal(s)),this.expr(e.fn);let i=this.declareTemp(e.fnType);if(this.setLocal(i),e.kind==="map"||e.kind==="filter"){this.callHelper("list_new");let l=this.declareTemp(e.type);this.setLocal(l);let u=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(u),this.blockVoid(),this.loopVoid(),this.getLocal(u),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let p=this.emitLoadListElem(n,u,e.elemType);if(this.callClosure(i,e.fnType,[{idx:p,type:e.elemType}]),e.kind==="map"){let d=this.declareTemp(e.outType);this.setLocal(d),this.isHeap(e.elemType)&&(this.getLocal(p),this.dropTop(e.elemType)),this.emitPushListElem(l,d,e.outType)}else{let d=this.declareTemp("Bool");this.setLocal(d),this.getLocal(d),this.ifVoid(),this.emitPushListElem(l,p,e.elemType),this.isHeap(e.elemType)&&(this.op(5),this.getLocal(p),this.dropTop(e.elemType)),this.end()}this.getLocal(u),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(u),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(M(e.list)),this.getLocal(l);return}let t=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(t),this.blockVoid(),this.loopVoid(),this.getLocal(t),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let r=this.emitLoadListElem(n,t,e.elemType);this.callClosure(i,e.fnType,[{idx:s,type:e.accType},{idx:r,type:e.elemType}]);let a=this.declareTemp(e.accType);this.setLocal(a),this.isHeap(e.accType)&&(this.getLocal(s),this.dropTop(e.accType)),this.getLocal(a),this.setLocal(s),this.isHeap(e.elemType)&&(this.getLocal(r),this.dropTop(e.elemType)),this.getLocal(t),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(t),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(M(e.list)),this.getLocal(s)}collection(e){let n=e.keyType,s=e.valueType,i=this.isHeap(n),t=this.isHeap(s);if(e.op==="new"){this.i64(BigInt(nn(n))),this.callHelper("map_new");return}let r=M(e.base);this.expr(e.base);let a=this.declareTemp(r);this.setLocal(a);let l=(T,y)=>{this.expr(T);let L=this.declareTemp(y==="Unit"?"Int":y);return y==="Unit"&&this.i64(0n),this.setLocal(L),L},u=(T,y)=>{y==="Unit"?this.i64(0n):y==="Int"?this.getLocal(T):y==="Float"?(this.getLocal(T),this.op(189)):y==="Bool"||y==="String"||this.isHeap(y)?(y==="Bool"||y==="String"||this.isHeap(y))&&(y==="Bool"?(this.getLocal(T),this.op(173)):(y==="String"||this.isHeap(y))&&(this.getLocal(T),this.op(173))):this.i64(0n)},p=(T,y)=>{let L=l(T,y),w=this.declareTemp("Int");return u(L,y),this.setLocal(w),{typed:L,bits:w}},d=(T,y)=>{y!=="Unit"&&this.isHeap(y)&&(this.getLocal(T),this.dropTop(y))},g=(T,y,L)=>{if(y==="Unit"){let J=this.declareTemp("Int");return this.i64(0n),this.setLocal(J),J}let w=this.declareTemp(y);return this.getLocal(a),this.w.load64(T),y==="Int"||(y==="Float"?this.op(191):(y==="Bool"||this.isHeap(y))&&(this.op(167),L&&this.isHeap(y)&&this.cloneTop(y))),this.setLocal(w),w},x=()=>{if(i){let T=this.declareTemp(n);this.getLocal(a),this.w.load64(56),this.op(167),this.setLocal(T),this.getLocal(T),this.dropTop(n)}},b=(T,y,L)=>{let w=this.declareTemp(e.type);this.i32(ne(this.mod,e.type)),this.callHelper("alloc"),this.setLocal(w),this.getLocal(T),this.ifVoid(),this.getLocal(w),this.i32(0),this.w.store32(0);let J=y();return this.getLocal(w),this.i32(W),this.op(106),L==="Unit"?this.i64(0n):this.getLocal(J),L==="Unit"?this.w.store64(0):this.emitStoreAt(L),this.elseOp(),this.getLocal(w),this.i32(1),this.w.store32(0),this.getLocal(w),this.i32(W),this.op(106),this.i64(0n),this.w.store64(0),this.end(),w},I=()=>{this.getLocal(a),this.dropTop(r)};if(e.op==="insert"||e.op==="add"){let T=p(e.args[0],n),y=0,L=0;if(e.op==="insert"){let J=p(e.args[1],s);y=J.bits,L=J.typed}else y=this.declareTemp("Int"),this.i64(1n),this.setLocal(y);this.getLocal(a),this.getLocal(T.bits),this.getLocal(y),this.callHelper("map_insert");let w=this.declareTemp("Bool");if(this.setLocal(w),this.getLocal(w),this.ifVoid(),d(T.typed,n),e.op==="insert"&&t){let J=g(64,s,!1);d(J,s)}this.end(),e.op,I();return}if(e.op==="get"){let T=p(e.args[0],n);this.getLocal(a),this.getLocal(T.bits),this.callHelper("map_get");let y=this.declareTemp("Bool");this.setLocal(y),d(T.typed,n);let L=b(y,()=>g(72,s,!0),s);I(),this.getLocal(L);return}if(e.op==="get_or"){let T=p(e.args[0],n),y=l(e.args[1],s);this.getLocal(a),this.getLocal(T.bits),this.callHelper("map_get");let L=this.declareTemp("Bool");this.setLocal(L);let w=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(L),this.ifVoid();let J=g(72,s,!0);this.getLocal(J),this.setLocal(w),d(y,s),this.elseOp(),this.getLocal(y),this.setLocal(w),this.end(),d(T.typed,n),I(),this.getLocal(w);return}if(e.op==="remove"){let T=p(e.args[0],n);this.getLocal(a),this.getLocal(T.bits),this.callHelper("map_remove");let y=this.declareTemp("Bool");if(this.setLocal(y),d(T.typed,n),e.container==="map"){let L=b(y,()=>(x(),g(64,s,!1)),s);I(),this.getLocal(L)}else this.getLocal(y),this.ifVoid(),x(),this.end(),I(),this.getLocal(y);return}if(e.op==="contains"){let T=p(e.args[0],n);this.getLocal(a),this.getLocal(T.bits),this.callHelper("map_find"),this.op(69),this.op(69);let y=this.declareTemp("Bool");this.setLocal(y),d(T.typed,n),I(),this.getLocal(y);return}if(e.op==="length"){this.getLocal(a),this.callHelper("map_len");let T=this.declareTemp("Int");this.setLocal(T),I(),this.getLocal(T);return}if(e.op==="is_empty"){this.getLocal(a),this.callHelper("map_len"),this.i64(0n),this.op(81);let T=this.declareTemp("Bool");this.setLocal(T),I(),this.getLocal(T);return}if(e.op==="clear"){let T=this.declareTemp("Int"),y=this.declareTemp("Int");this.getLocal(a),this.w.load64(0),this.setLocal(T),i&&(this.i64(0n),this.setLocal(y),this.blockVoid(),this.loopVoid(),this.getLocal(y),this.getLocal(T),this.op(89),this.brIf(1),this.getLocal(a),this.w.load64(16),this.op(167),this.getLocal(y),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(n),this.getLocal(y),this.i64(1n),this.op(124),this.setLocal(y),this.br(0),this.end(),this.end()),e.container==="map"&&t&&(this.i64(0n),this.setLocal(y),this.blockVoid(),this.loopVoid(),this.getLocal(y),this.getLocal(T),this.op(89),this.brIf(1),this.getLocal(a),this.w.load64(24),this.op(167),this.getLocal(y),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(y),this.i64(1n),this.op(124),this.setLocal(y),this.br(0),this.end(),this.end());for(let L of[16,24,32]){let w=this.declareTemp("Bool");this.getLocal(a),this.w.load64(L),this.op(167),this.setLocal(w),this.getLocal(w),this.ifVoid(),this.getLocal(w),this.callHelper("free_raw"),this.end()}for(let L of[0,8,16,24,32,40])this.getLocal(a),this.i64(0n),this.w.store64(L);I();return}if(e.op==="keys"||e.op==="values"||e.op==="to_list"){let T=e.op==="values"?1:0,y=e.op==="values"?s:n;this.getLocal(a),this.i32(T),this.i32(this.isHeap(y)?1:0),this.callHelper("map_collect");let L=this.declareTemp(e.type);this.setLocal(L),I(),this.getLocal(L);return}throw new Error(`internal error: unknown collection op ${e.op}`)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(e.name);this.getLocal(n),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let n=[];for(let i of e.args){let t=M(i);this.expr(i);let r=this.declareTemp(t);this.setLocal(r),n.push({idx:r,type:t})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let t=n[i];this.isHeap(t.type)&&(this.getLocal(t.idx),this.dropTop(t.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(e.argType);if(!n)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"collection":this.collection(e);return;case"struct_lit":{let n=rn(this.mod,e.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s);for(let i of e.fields){let t=i.type;this.expr(i.value);let r=this.declareTemp(t);this.setLocal(r),this.getLocal(s);let a=Wt(this.mod,e.name,i.name);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(r),this.emitStoreAt(t)}this.getLocal(s);return}case"field":{let n=M(e.base),s=Rn(this.mod,n,e.field),i=Wt(this.mod,n,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),i!==0&&(this.op(65),this.w.sleb(BigInt(i),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let t=this.declareTemp(n);this.setLocal(t),this.isHeap(s)?(this.getLocal(t),this.w.load32(i),this.cloneTop(s)):(this.getLocal(t),s==="Int"?this.w.load64(i):s==="Float"?this.w.loadF64(i):this.w.load32(i));let r=this.declareTemp(s);this.setLocal(r),this.getLocal(t),this.dropTop(n),this.getLocal(r);return}case"variant":{let n=ne(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(s),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let i=0;i<e.args.length;i++){let t=e.args[i],r=M(t);this.expr(t);let a=this.declareTemp(r);this.setLocal(a),this.getLocal(s);let l=W*(1+i);this.op(65),this.w.sleb(BigInt(l),32),this.op(106),this.getLocal(a),this.emitStoreAt(r)}this.getLocal(s);return}case"match":this.match(e);return;case"try":{this.expr(e.expr);let n=this.declareTemp(e.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(e.type)?(this.getLocal(n),this.w.load32(W),this.cloneTop(e.type)):e.type==="Int"?(this.getLocal(n),this.w.load64(W)):e.type==="Float"?(this.getLocal(n),this.w.loadF64(W)):(this.getLocal(n),this.w.load32(W));let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.enumName),this.getLocal(s);return}case"if_expr":{this.expr(e.cond);let n=e.type==="Int"?v:e.type==="Float"?it:e.type==="Unit"?64:m;this.op(4,n),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);for(let s of e.elems){let i=e.elemType;this.expr(s);let t=this.declareTemp(i);this.setLocal(t),this.getLocal(n),this.getLocal(t),i==="Int"||(i==="Float"?this.op(189):i==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(e.base);n?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(e.index);let i=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.setLocal(i),this.emitIndexAddress(s,i);let t=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(t),this.isHeap(e.elemType)){this.getLocal(t),this.w.load32(0),this.cloneTop(e.elemType);let r=this.declareTemp(e.elemType);this.setLocal(r),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(r)}else{this.getLocal(t),this.emitLoadAt(e.elemType);let r=this.declareTemp(e.elemType);this.setLocal(r),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(r)}return}case"io":throw new Error("internal error: io call reached the Wasm back end");case"web":{if(e.op==="fetch"){let i=[];for(let t of e.args){let r=M(t);this.expr(t);let a=this.declareTemp(r);this.setLocal(a),i.push({idx:a,type:r})}this.getLocal(i[0].idx),i.length===4?this.getLocal(i[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(i[1].idx),this.getLocal(i[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(i[0].idx),this.dropTop("String");return}if(e.op==="set_timeout"||e.op==="set_interval"){let i=[];for(let r of e.args){let a=M(r);this.expr(r);let l=this.declareTemp(a);this.setLocal(l),i.push({idx:l,type:a})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(Ot(e.op)));let t=this.declareTemp(e.type);this.setLocal(t),this.getLocal(t);return}if(e.op==="on_closure"){let i=[];for(let r of e.args){let a=M(r);this.expr(r);let l=this.declareTemp(a);this.setLocal(l),i.push({idx:l,type:a})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.getLocal(i[2].idx);let t=Dt(i[2].type).params.length;this.op(65),this.w.sleb(BigInt(t),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(i[1].idx),this.dropTop("String");return}let n=[];for(let i of e.args){let t=M(i);this.expr(i);let r=this.declareTemp(t);this.setLocal(r),n.push({idx:r,type:t})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.importIndex(Ot(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let t=n[i];this.isHeap(t.type)&&(this.getLocal(t.idx),this.dropTop(t.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let t of e.captures){this.expr(t.value);let r=this.declareTemp(t.type);this.setLocal(r),n.push({idx:r,type:t.type})}this.op(65),this.w.sleb(BigInt(W*(2+e.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s);let i=this.ctx.closureInfo(e.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.drop),32),this.w.store32(W);for(let t=0;t<n.length;t++){let r=e.captures[t];this.getLocal(s);let a=W*(2+t);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(n[t].idx),this.emitStoreAt(r.type)}this.getLocal(s);return}case"call_fn":{this.expr(e.callee);let n=this.declareTemp(e.fnType);this.setLocal(n);let s=[];for(let t of e.args){let r=M(t);this.expr(t);let a=this.declareTemp(r);this.setLocal(a),s.push({idx:a,type:r})}this.callClosure(n,e.fnType,s);let i=null;e.type!=="Unit"&&(i=this.declareTemp(e.type),this.setLocal(i));for(let t=s.length-1;t>=0;t--){let r=s[t];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}this.getLocal(n),this.dropTop(e.fnType),i!==null&&this.getLocal(i);return}case"map":case"filter":case"fold":this.fnBuiltin(e);return;case"push":{let n=M(e.list);this.expr(e.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(e.value);let i=this.declareTemp(e.elemType);this.setLocal(i),this.getLocal(s),this.getLocal(i),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let e=[],n=0;for(;n<this.locals.length;){let t=this.locals[n],r=1;for(;n+r<this.locals.length&&this.locals[n+r]===t;)r++;let a=new z;a.uleb(r),a.byte(t),e.push(a.bytes),n+=r}let s=new z;s.vec(e),s.raw(this.w.bytes),s.byte(11);let i=new z;return i.uleb(s.bytes.length),i.raw(s.bytes),i.bytes}};function an(o){o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(lt),o.op(107),o.load32(0),o.lset(1),o.lget(1),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(1),o.op(107),o.lset(1),o.lget(0),o.i32(lt),o.op(107),o.lget(1),o.store32(0),o.lget(1),o.ifVoid(),o.op(15),o.end()}function sn(o,e,n,s,i,t,r,a){n==="Int"||n==="Float"?(o.lget(i),o.lget(s),o.load64(t),o.store64(t)):n==="Bool"?(o.lget(i),o.lget(s),o.load32(t),o.store32(t)):kt(n,e)||wt(n,e)?(o.lget(i),o.lget(s),o.load32(t),o.call(r(n)),o.store32(t)):(n==="String"||n.startsWith("List<")||ft(n))&&(o.lget(i),o.lget(s),o.load32(t),o.call(a),o.store32(t))}function on(o){Cn(o);let e=new Set,n=!1,s=!1,i=!1,t=!1,r=!1,a=!1,l=!1,u=new Set,p=new Set,d=new Map,g=[],x=16,b=c=>{let h=d.get(c);if(h!==void 0)return h;let F=new TextEncoder().encode(c),S=4+F.length+1,_=x,C=_+lt,R=[];R.push(255,255,255,255),R.push(S&255,S>>>8&255,S>>>16&255,S>>>24&255),R.push(0,0,0,0,0,0,0,0);let K=F.length;R.push(K&255,K>>>8&255,K>>>16&255,K>>>24&255);for(let pt of F)R.push(pt);return R.push(0),d.set(c,C),g.push({ptr:_,bytes:R}),x=_+R.length+7&-8,C},I=b("true"),T=b("false"),y=new Set,L=new Set,w=c=>{if(L.has(c))return;L.add(c),mt(c,o)&&y.add(c);let h=Z(c);if(h!==null&&w(h),bt(c)){let C=Yt(c);C&&(w(C.key),w(C.value))}let F=Qt(c);if(F!==null&&w(F),ft(c)){let C=Dt(c);for(let R of C.params)w(R);w(C.ret)}let S=Pt(o,c);if(S)for(let C of S.fields)w(C.type);let _=ee(o,c);if(_)for(let C of _.variants)for(let R of C.fields)w(R)},J=new Map,N=c=>{switch(c.kind){case"closure":{let h=o.functions.find(F=>F.name===c.fnName);if(!h)throw new Error(`internal error: closure target ${c.fnName} not found`);J.set(c.fnName,h),w(c.fnType),w(c.type);for(let F of c.captures)w(F.type),N(F.value);return}case"call_fn":w(c.fnType),w(c.type),N(c.callee);for(let h of c.args)N(h);return;case"map":case"filter":w(c.type),w(c.fnType),w(c.elemType),c.kind==="map"&&w(c.outType),N(c.list),N(c.fn);return;case"fold":w(c.type),w(c.fnType),w(c.elemType),w(c.accType),N(c.list),N(c.init),N(c.fn);return;case"string":b(c.value),w("String");return;case"int":w("Int");return;case"float":w("Float");return;case"bool":w("Bool");return;case"var":w(c.type);return;case"print":e.add(c.argType),w(c.argType),N(c.arg);return;case"call":w(c.type),c.args.forEach(N);return;case"unary":w(c.type),w(c.operandType),N(c.operand);return;case"binary":w(c.type),w(c.operandType),N(c.left),N(c.right);return;case"builtin":{c.name==="str"&&c.argTypes[0]==="Float"&&(n=!0),c.name==="int"&&c.argTypes[0]==="String"&&(s=!0),c.name==="float"&&c.argTypes[0]==="String"&&(i=!0),(c.name==="parse_int"||c.name==="parse_int_or")&&(s=!0,t=!0,b("invalid integer")),(c.name==="parse_float"||c.name==="parse_float_or")&&(i=!0,r=!0,b("invalid float")),c.name==="panic"&&(a=!0),c.name==="from_float"&&(n=!0),c.name==="assert"&&(l=!0);let h=Mn[c.name];h&&u.add(h),c.name==="slice"&&c.argTypes[0]==="String"&&u.add("str_slice"),(c.name==="contains"||c.name==="index_of")&&(c.argTypes[0]==="String"?u.add(c.name==="contains"?"str_contains":"str_index_of"):u.add("list_index_of")),w(c.type);for(let F of c.argTypes)w(F);c.args.forEach(N);return}case"web":p.add(c.op),w(c.type);for(let h of c.args)N(h);return;case"io":w(c.type);for(let h of c.args)N(h);return;case"struct_lit":w(c.type);for(let h of c.fields)w(h.type),N(h.value);return;case"field":w(c.type),N(c.base);return;case"variant":w(c.type);for(let h of c.args)N(h);return;case"try":w(c.enumName),w(c.type),N(c.expr);return;case"match":w(c.scrutineeType),w(c.type),N(c.scrutinee);for(let h of c.arms){for(let F of h.bindings)w(F.type);N(h.body)}return;case"list":w(c.type),w(c.elemType);for(let h of c.elems)N(h);return;case"index":w(c.baseType),w(c.elemType),w(c.type),N(c.base),N(c.index);return;case"if_expr":w(c.type),N(c.cond),N(c.thenExpr),N(c.elseExpr);return;case"push":w(M(c.list)),w(c.elemType),N(c.list),N(c.value);return;case"collection":w(c.type),w(c.keyType),w(c.valueType),c.base&&N(c.base);for(let h of c.args)N(h);return}},nt=c=>{for(let h of c.stmts)switch(h.kind){case"let":w(h.type),N(h.init);break;case"assign":w(h.type),N(h.value);break;case"field_assign":w(h.fieldType),N(h.target),N(h.value);break;case"if":N(h.cond),nt(h.then),h.else&&nt(h.else);break;case"while":N(h.cond),nt(h.body);break;case"for":w(M(h.iterable)),w(h.varType),N(h.iterable),nt(h.body);break;case"return":w(h.valueType),h.value&&N(h.value);break;case"expr":N(h.expr);break;default:break}};for(let c of o.structs)for(let h of c.fields)w(h.type);for(let c of o.enums)for(let h of c.variants)for(let F of h.fields)w(F);for(let c of o.functions){w(c.returnType);for(let h of c.params)w(h.type);if(c.captures)for(let h of c.captures)w(h.type);nt(c.body)}let H=[],et=new Map,P=(c,h)=>{let F=`${c.join(",")}=>${h.join(",")}`,S=et.get(F);if(S!==void 0)return S;let _=H.length;return H.push({params:c,results:h}),et.set(F,_),_},ct=[],ve=new Map,Te=new Map,st=(c,h,F)=>{let S=P(h,F);Te.set(c,ct.length),ct.push({mod:"env",name:c,typeIdx:S})};for(let c of["Int","Float","Bool","String"]){if(!e.has(c))continue;let h=Bn[c];st(h.name,h.params,h.results),ve.set(c,h.name)}n&&st("str_f64",[it],[m]),s&&st("parse_i64",[m],[v]),i&&st("parse_f64",[m],[it]),t&&st("parse_i64_ok",[m],[m]),r&&st("parse_f64_ok",[m],[m]),a&&st("panic",[m],[]),l&&st("assert_fail",[m,v],[]);for(let c of u){let h=ge[c];st(c,h.params,h.results)}let bn=new Set(ue);for(let c of Ke){if(!p.has(c)||bn.has(c))continue;let h=dt[c],F=C=>C==="String"||C==="Bool"?m:C==="Node"||C==="Int"?v:0,S=h.params.map(F),_=h.ret==="Unit"?[]:[F(h.ret)];st(Ot(c),S,_)}if(p.has("on_closure")){let c=ge.web_on_closure;st("web_on_closure",c.params,c.results)}for(let c of ue){if(!p.has(c))continue;let h=ge[Ot(c)];st(Ot(c),h.params,h.results)}let _e=ct.length,Ee={alloc:P([m],[m]),free_raw:P([m],[]),retain:P([m],[m]),drop_string:P([m],[]),memcpy:P([m,m,m],[]),concat:P([m,m],[m]),eq:P([m,m],[m]),from_i64:P([v],[m]),from_bool:P([m],[m]),list_new:P([],[m]),list_push:P([m,v],[]),list_len:P([m],[v]),list_at:P([m,v],[m]),list_pop:P([m],[v]),list_insert:P([m,v,v],[]),list_remove:P([m,v],[v]),drop_closure:P([m],[]),map_new:P([v],[m]),map_hash:P([v,v],[v]),map_find:P([m,v],[m]),map_grow:P([m],[]),map_insert:P([m,v,v],[m]),map_get:P([m,v],[m]),map_remove:P([m,v],[m]),map_len:P([m],[v]),map_collect:P([m,m,m],[m])},G={};te.forEach((c,h)=>{G[c]=_e+h});let jt=[...y].filter(c=>c!=="String"&&!ft(c)).sort(),Ie=_e+te.length,re=new Map;re.set("String",G.drop_string),jt.forEach((c,h)=>re.set(c,Ie+h));let vt=c=>{if(ft(c))return G.drop_closure;let h=re.get(c);if(h===void 0)throw new Error(`internal error: no drop function for ${c}`);return h},Jt=[...o.structs.map(c=>c.name),...o.enums.map(c=>c.name)],Le=Ie+jt.length,Se=new Map;Jt.forEach((c,h)=>Se.set(c,Le+h));let ae=c=>{let h=Se.get(c);if(h===void 0)throw new Error(`internal error: no clone function for ${c}`);return h},kn=jt.length+Jt.length,$e=Le+Jt.length,Fe=new Map,At=new Map;for(let c=0;c<o.functions.length;c++){let h=o.functions[c],F=[];(h.captures?.length??0)>0&&F.push(m);for(let _ of h.params){let C=Bt(_.type,o);if(C===null)throw new Error(`internal error: bad parameter type in ${h.name}`);F.push(C)}let S=Bt(h.returnType,o);Fe.set(h.name,P(F,S===null?[]:[S])),At.set(h.name,$e+c)}let Kt=[],Ne=new Map,Oe=new Map,ut=[],Tt=$e+o.functions.length,wn=P([m],[]);for(let c of J.values()){let h=`fn(${c.params.map(ht=>ht.type).join(",")})->${c.returnType}`,F=[m];for(let ht of c.params){let It=Bt(ht.type,o);if(It===null)throw new Error(`internal error: bad closure parameter type in ${c.name}`);F.push(It)}let S=Bt(c.returnType,o);Oe.set(h,P(F,S===null?[]:[S]));let _=null,C=null;(c.captures?.length??0)===0&&(_=Tt++,C=P(F,S===null?[]:[S]));let R=Tt++,K=(c.captures?.length??0)>0?At.get(c.name):_,pt=ut.length;ut.push(K);let xt=ut.length;ut.push(R),Ne.set(c.name,{call:pt,drop:xt}),Kt.push({target:c,wrapperIdx:_,dropIdx:R,wrapperTypeIdx:C,fnType:h})}let vn=p.has("on_closure"),gt=p.has("fetch"),_t=vn||gt||p.has("set_timeout")||p.has("set_interval"),oe=-1,le=-1,Me=null,Be=null;_t&&(oe=P([m],[]),le=P([m,v],[]),Me=Tt++,Be=Tt++);let pe=-1,ce=-1,Pe=null,Re=null;gt&&(pe=P([m,v,m],[]),ce=P([m,m],[]),Pe=Tt++,Re=Tt++);let Ce=x+7&-8,Tn=Math.max(1,Math.ceil((Ce+4096)/65536)),at=[];{let c=new z;c.uleb(H.length);for(let h of H){c.byte(96),c.uleb(h.params.length);for(let F of h.params)c.byte(F);c.uleb(h.results.length);for(let F of h.results)c.byte(F)}at.push({id:1,data:c.bytes})}if(ct.length>0){let c=new z;c.uleb(ct.length);for(let h of ct)c.str(h.mod),c.str(h.name),c.byte(0),c.uleb(h.typeIdx);at.push({id:2,data:c.bytes})}{let c=new z,h=Kt.reduce((_,C)=>_+(C.wrapperIdx!==null?1:0)+1,0);c.uleb(te.length+kn+o.functions.length+h+(_t?2:0)+(gt?2:0));for(let _ of te)c.uleb(Ee[_]);let F=P([m],[]);for(let _=0;_<jt.length;_++)c.uleb(F);let S=P([m],[m]);for(let _=0;_<Jt.length;_++)c.uleb(S);for(let _ of o.functions)c.uleb(Fe.get(_.name));for(let _ of Kt)_.wrapperIdx!==null&&c.uleb(_.wrapperTypeIdx),c.uleb(F);_t&&(c.uleb(oe),c.uleb(le)),gt&&(c.uleb(pe),c.uleb(ce)),at.push({id:3,data:c.bytes})}{let c=new z;c.uleb(1),c.byte(112),c.byte(0),c.uleb(ut.length),at.push({id:4,data:c.bytes})}{let c=new z;c.uleb(1),c.byte(0),c.uleb(Tn),at.push({id:5,data:c.bytes})}{let c=new z;c.uleb(2),c.byte(m),c.byte(1),c.byte(65),c.sleb(BigInt(Ce),32),c.byte(11),c.byte(m),c.byte(1),c.byte(65),c.sleb(0n,32),c.byte(11),at.push({id:6,data:c.bytes})}{let c=o.functions.filter(F=>!F.name.includes("$")&&!F.name.startsWith("__mod")),h=new z;h.uleb(c.length+2+(_t?3:0)+(gt?2:0));for(let F of c)h.str(F.name),h.byte(0),h.uleb(At.get(F.name));h.str("memory"),h.byte(2),h.uleb(0),h.str("__vel_alloc"),h.byte(0),h.uleb(G.alloc),_t&&(h.str("__vel_drop_closure"),h.byte(0),h.uleb(G.drop_closure),h.str("__vel_call_closure0"),h.byte(0),h.uleb(Me),h.str("__vel_call_closure1"),h.byte(0),h.uleb(Be)),gt&&(h.str("__vel_call_closure2is"),h.byte(0),h.uleb(Pe),h.str("__vel_call_closure1s"),h.byte(0),h.uleb(Re)),at.push({id:7,data:h.bytes})}if(ut.length>0){let c=new z;c.uleb(1),c.uleb(0),c.byte(65),c.sleb(0n,32),c.byte(11),c.uleb(ut.length);for(let h of ut)c.uleb(h);at.push({id:9,data:c.bytes})}let zt=[];for(let c of jt){let h=new V;if(an(h),kt(c,o))Pt(o,c).fields.forEach((K,pt)=>{mt(K.type,o)&&(h.lget(0),h.load32(pt*W),h.call(vt(K.type)))}),h.lget(0),h.call(G.free_raw);else if(wt(c,o)){let R=ee(o,c);h.lget(0),h.load32(0),h.lset(2),R.variants.forEach((K,pt)=>{K.fields.length!==0&&(h.lget(2),h.i32(pt),h.op(70),h.ifVoid(),K.fields.forEach((xt,ht)=>{mt(xt,o)&&(h.lget(0),h.load32(W*(1+ht)),h.call(vt(xt)))}),h.end())}),h.lget(0),h.call(G.free_raw)}else if(bt(c)||Mt(c)){let R=Yt(c),K=R?R.key:Qt(c),pt=R?R.value:null,xt=(ht,It)=>{mt(It,o)&&(h.i64(0n),h.lset(2),h.blockVoid(),h.loopVoid(),h.lget(2),h.lget(0),h.load64(0),h.op(89),h.brIf(1),h.lget(0),h.load64(ht),h.op(167),h.lget(2),h.i64(8n),h.op(126),h.op(167),h.op(106),h.load64(0),h.op(167),h.call(vt(It)),h.lget(2),h.i64(1n),h.op(124),h.lset(2),h.br(0),h.end(),h.end())};xt(16,K),pt!==null&&xt(24,pt);for(let ht of[16,24,32])h.lget(0),h.load64(ht),h.op(167),h.lset(3),h.lget(3),h.ifVoid(),h.lget(3),h.call(G.free_raw),h.end();h.lget(0),h.call(G.free_raw)}else{let R=Z(c);h.lget(0),h.load64(0),h.lset(2),h.lget(0),h.load32(16),h.lset(3),mt(R,o)&&(h.i64(0n),h.lset(4),h.blockVoid(),h.loopVoid(),h.lget(4),h.lget(2),h.op(89),h.brIf(1),h.lget(3),h.lget(4),h.i64(8n),h.op(126),h.op(167),h.op(106),h.load32(0),h.call(vt(R)),h.lget(4),h.i64(1n),h.op(124),h.lset(4),h.br(0),h.end(),h.end()),h.lget(3),h.ifVoid(),h.lget(3),h.call(G.free_raw),h.end(),h.lget(0),h.call(G.free_raw)}let F=wt(c,o),S=bt(c)||Mt(c),_=!kt(c,o)&&!wt(c,o)&&!S,C=[m];F&&C.push(m),S&&C.push(v,m),_&&C.push(v,m,v),zt.push(j(C,h))}for(let c of Jt){let h=new V;if(kt(c,o)){let F=Pt(o,c);h.i32(rn(o,c)),h.call(G.alloc),h.lset(1),F.fields.forEach((S,_)=>{sn(h,o,S.type,0,1,_*W,ae,G.retain)}),h.lget(1),zt.push(j([m],h))}else{let F=ee(o,c);h.i32(ne(o,c)),h.call(G.alloc),h.lset(1),h.lget(1),h.lget(0),h.load32(0),h.store32(0),h.lget(0),h.load32(0),h.lset(2),F.variants.forEach((S,_)=>{S.fields.length!==0&&(h.lget(2),h.i32(_),h.op(70),h.ifVoid(),S.fields.forEach((C,R)=>{sn(h,o,C,0,1,W*(1+R),ae,G.retain)}),h.end())}),h.lget(1),zt.push(j([m,m],h))}}{let c=new z,h=[];h.push(...Pn(G,I,T,Ee.free_raw)),h.push(...zt);let F={mod:o,fnIndex:S=>{let _=At.get(S);if(_===void 0)throw new Error(`internal error: unknown function ${S}`);return _},importIndex:S=>{let _=Te.get(S);if(_===void 0)throw new Error(`internal error: missing import ${S}`);return _},helperIndex:S=>G[S],dropIndex:vt,cloneIndex:ae,literalPtr:S=>{let _=d.get(S);if(_===void 0)throw new Error("internal error: missing string literal");return _},importNames:ve,fnTypeIndex:S=>{let _=Oe.get(S);if(_===void 0)throw new Error(`internal error: no closure type for ${S}`);return _},closureInfo:S=>{let _=Ne.get(S);if(!_)throw new Error(`internal error: no closure entry for ${S}`);return _}};for(let S of o.functions){let _=new xe(S,F);_.block(S.body),h.push(_.finish())}for(let S of Kt){if(S.wrapperIdx!==null){let R=new V;for(let K=0;K<S.target.params.length;K++)R.lget(1+K);R.call(At.get(S.target.name)),h.push(j([],R))}let _=new V,C=S.target.captures??[];for(let R=0;R<C.length;R++){let K=C[R];mt(K.type,o)&&(_.lget(0),_.load32(W*(2+R)),_.call(vt(K.type)))}h.push(j([],_))}if(_t){let S=new V;S.lget(0),S.lget(0),S.load32(0),S.op(17),S.uleb(oe),S.uleb(0),h.push(j([],S));let _=new V;_.lget(0),_.lget(1),_.lget(0),_.load32(0),_.op(17),_.uleb(le),_.uleb(0),h.push(j([],_))}if(gt){let S=new V;S.lget(0),S.lget(1),S.lget(2),S.lget(0),S.load32(0),S.op(17),S.uleb(pe),S.uleb(0),S.lget(2),S.call(G.drop_string),h.push(j([],S));let _=new V;_.lget(0),_.lget(1),_.lget(0),_.load32(0),_.op(17),_.uleb(ce),_.uleb(0),_.lget(1),_.call(G.drop_string),h.push(j([],_))}c.vec(h),at.push({id:10,data:c.bytes})}{let c=new z;c.uleb(g.length);for(let h of g)c.byte(0),c.byte(65),c.sleb(BigInt(h.ptr),32),c.byte(11),c.vec(h.bytes.map(F=>[F]));at.push({id:11,data:c.bytes})}let Et=new z;Et.raw([0,97,115,109]),Et.raw([1,0,0,0]);for(let c of at)Et.byte(c.id),Et.uleb(c.data.length),Et.raw(c.data);return new Uint8Array(Et.bytes)}var Vn=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),ye=class{constructor(e){$(this,"res");$(this,"functions",[]);$(this,"instances",new Set);$(this,"extraEnums",[]);$(this,"enumNames",new Map);$(this,"enumShapes",new Map);$(this,"freshBind",0);this.res=e}irTypeFrom(e){let n=Y(e);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Map":return`Map<${this.irTypeFrom(n.key)},${this.irTypeFrom(n.value)}>`;case"Set":return`Set<${this.irTypeFrom(n.elem)}>`;case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${k(n)} to IR`)}}irType(e,n){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(X(e,n))}typeKey(e){return k(Y(e))}mangleType(e){let n=Y(e);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Map"?`Map_${this.mangleType(n.key)}_${this.mangleType(n.value)}`:n.kind==="Set"?`Set_${this.mangleType(n.elem)}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:k(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(e){if(e.args.length===0)return e.name;let n=this.typeKey(e),s=this.enumNames.get(n);if(s)return s;let i=`${e.name}__${e.args.map(l=>this.mangleType(l)).join("__")}`;this.enumNames.set(n,i);let t=this.res.enums.get(e.name);if(!t||!t.typeParams)throw new Error(`internal error: cannot specialize enum ${e.name}`);let r=new Map;t.typeParams.forEach((l,u)=>r.set(l,e.args[u]??q()));let a=t.variants.map(l=>({name:l.name,fields:l.fields.map(u=>X(u,r))}));return this.enumShapes.set(i,{base:e.name,variants:a}),this.extraEnums.push({name:i,variants:a.map(l=>({name:l.name,fields:l.fields.map(u=>this.irTypeFrom(u))}))}),i}enumShape(e){let n=this.enumShapes.get(e);if(n)return n;let s=this.res.enums.get(e);if(!s)throw new Error(`internal error: unknown enum ${e}`);return{base:s.name,variants:s.variants.map(i=>({name:i.name,fields:i.fields}))}}matchPattern(e,n,s){let i=E(e),t=Y(n);if(i.kind==="Param"){s.set(i.name,t);return}if(i.kind==="List"&&t.kind==="List"&&this.matchPattern(i.elem,t.elem,s),i.kind==="Map"&&t.kind==="Map"&&(this.matchPattern(i.key,t.key,s),this.matchPattern(i.value,t.value,s)),i.kind==="Set"&&t.kind==="Set"&&this.matchPattern(i.elem,t.elem,s),i.kind==="Fn"&&t.kind==="Fn"){for(let r=0;r<i.params.length&&r<t.params.length;r++)this.matchPattern(i.params[r],t.params[r],s);this.matchPattern(i.ret,t.ret,s)}}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(i=>({name:i.name,type:this.irTypeFrom(i.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(i=>({name:i.name,fields:i.fields.map(t=>this.irTypeFrom(t))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return{functions:this.functions,structs:e,enums:[...n,...this.extraEnums]}}buildFunction(e,n,s){let i=e.params.map((l,u)=>({name:e.paramNames[u],type:this.irType(l,s)})),t=this.irType(e.returnType,s),r=this.block(e.decl.body,s),a={name:n,params:i,returnType:t,body:r,pos:e.decl.name.pos};return e.captures.length>0&&(a.captures=e.captures.map(l=>({name:l.name,type:this.irType(l.type,s)}))),a}instantiate(e,n,s){let i=`${e.name}$${n.map(a=>this.typeKey(a)).join("$")}`;if(this.instances.has(i))return i;this.instances.add(i);let t=new Map;e.typeParams.forEach((a,l)=>t.set(a,Y(n[l])));let r={name:i,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(r),Object.assign(r,this.buildFunction(e,i,t)),i}block(e,n){return{stmts:e.stmts.filter(s=>s.kind!=="nested_fn").map(s=>this.stmt(s,n))}}ifStmt(e,n){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,n):s={stmts:[this.ifStmt(e.else,n)]}),{kind:"if",cond:this.expr(e.cond,n),then:this.block(e.then,n),else:s,pos:e.pos}}stmt(e,n){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,n);return{kind:"let",name:e.name.name,mutable:e.kind==="var",type:M(s),init:s,pos:e.name.pos}}case"assign":{let s=this.expr(e.value,n),i=e.target;if(i.kind==="field"){let t=this.expr(i,n);return{kind:"field_assign",target:t,field:i.field.name,fieldType:M(t),value:s,pos:e.pos}}if(i.kind!=="ident")throw new Error("internal error: bad assignment target");return{kind:"assign",name:i.name,type:M(s),value:s,pos:e.pos}}case"if":return this.ifStmt(e,n);case"while":return{kind:"while",cond:this.expr(e.cond,n),body:this.block(e.body,n),pos:e.pos};case"for":{let s=this.expr(e.iterable,n),i=Z(M(s));if(i===null)throw new Error("internal error: for loop over a non-list");return{kind:"for",varName:e.name.name,varType:i,iterable:s,body:this.block(e.body,n),pos:e.pos}}case"return":{if(!e.value)return{kind:"return",value:null,valueType:"Unit",pos:e.pos};let s=this.expr(e.value,n);return{kind:"return",value:s,valueType:M(s),pos:e.pos}}case"break":return{kind:"break",pos:e.pos};case"continue":return{kind:"continue",pos:e.pos};case"expr_stmt":return{kind:"expr",expr:this.expr(e.expr,n),pos:e.pos};case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,n){return this.irType(this.res.exprTypes.get(e),n)}instantiateCall(e,n,s){let i=this.res.callTargets.get(e),t=new Map;for(let a=0;a<i.params.length;a++){let l=X(this.res.exprTypes.get(e.args[a]),s);this.matchPattern(i.params[a],l,t)}let r=i.typeParams.map(a=>{let l=t.get(a);if(!l)throw new Error(`internal error: cannot infer type parameter ${a} of ${i.name}`);return Y(l)});return this.instantiate(i,r,e.pos)}makeClosure(e,n,s,i){let t=e.captures.map(r=>{let a=this.irType(r.type,i);return{name:r.name,type:a,value:{kind:"var",name:r.name,type:a,pos:s}}});return{kind:"closure",fnName:e.name,fnType:n,captures:t,type:n,pos:s}}concatExpr(e,n,s){return{kind:"binary",op:"+",left:e,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(e,n,s){let i=this.expr(e.base,s),t=this.exprType(e,s),r=e.method.name,a=` at ${e.method.pos.file}:${e.method.pos.line}`,l=n.name==="Option",u=`__unwrap_${this.freshBind++}`,p={kind:"var",name:u,type:t,pos:e.pos},d;if(r==="unwrap")if(l)d={kind:"string",value:`called unwrap on Option::None${a}`,pos:e.pos};else if(this.irTypeFrom(n.args[1]??q())==="String"){let y={kind:"var",name:u,type:"String",pos:e.pos};d=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:e.pos},y,e.pos),{kind:"string",value:a,pos:e.pos},e.pos)}else d={kind:"string",value:`called unwrap on Result::Err${a}`,pos:e.pos};else{let T=this.expr(e.args[0],s);if(l)d=this.concatExpr(T,{kind:"string",value:a,pos:e.pos},e.pos);else if(this.irTypeFrom(n.args[1]??q())==="String"){let L={kind:"var",name:u,type:"String",pos:e.pos},w=this.concatExpr(T,{kind:"string",value:": ",pos:e.pos},e.pos);d=this.concatExpr(this.concatExpr(w,L,e.pos),{kind:"string",value:a,pos:e.pos},e.pos)}else d=this.concatExpr(T,{kind:"string",value:a,pos:e.pos},e.pos)}let g={kind:"builtin",name:"panic",args:[d],argTypes:["String"],type:t,pos:e.method.pos},x=l?"Some":"Ok",b=l?"None":"Err",I=l?"String":this.irTypeFrom(n.args[1]??q());return{kind:"match",scrutinee:i,scrutineeType:M(i),arms:[{variant:x,variantIndex:0,bindings:[{name:u,type:t}],body:p},{variant:b,variantIndex:1,bindings:l?[]:[{name:u,type:I}],body:g}],type:t,pos:e.pos}}expr(e,n){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":{let s=this.res.fnRefs.get(e);return s?this.makeClosure(s,this.exprType(e,n),e.pos,n):{kind:"var",name:e.name,type:this.exprType(e,n),pos:e.pos}}case"method_call":{let s=E(this.res.exprTypes.get(e.base));if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option"))return this.unwrapExpr(e,s,n);let i=Y(X(this.res.exprTypes.get(e.base),n));if(i.kind==="Map"||i.kind==="Set"){let l=i.kind==="Map"?"map":"set",u=i.kind==="Map"?this.irTypeFrom(i.key):this.irTypeFrom(i.elem),p=i.kind==="Map"?this.irTypeFrom(i.value):"Bool",d=e.method.name;return{kind:"collection",container:l,op:d,base:this.expr(e.base,n),args:e.args.map(g=>this.expr(g,n)),keyType:u,valueType:p,type:this.exprType(e,n),pos:e.pos}}let t=this.res.methodCalls.get(e),r=this.expr(e.base,n),a=e.args.map(l=>this.expr(l,n));return{kind:"call",name:t.name,args:[r,...a],type:this.exprType(e,n),pos:e.pos}}case"call":{if(e.callee==="print"){let u=this.expr(e.args[0],n);return{kind:"print",arg:u,argType:M(u),pos:e.pos}}if(e.callee==="push"){let u=this.expr(e.args[0],n),p=this.expr(e.args[1],n),d=Z(M(u));if(d===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:u,value:p,elemType:d,pos:e.pos}}if(Vn.has(e.callee)){let u=e.args.map(p=>this.expr(p,n));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:u,argTypes:u.map(p=>M(p)),type:this.exprType(e,n),pos:e.pos}}if(e.callee==="map"||e.callee==="filter"){let u=this.expr(e.args[0],n),p=this.expr(e.args[1],n),d=M(p),g=Z(M(u));if(g===null)throw new Error("internal error: map/filter over a non-list");let x=this.exprType(e,n);if(e.callee==="map"){let b=Dt(d).ret;return{kind:"map",list:u,fn:p,fnType:d,elemType:g,outType:b,type:x,pos:e.pos}}return{kind:"filter",list:u,fn:p,fnType:d,elemType:g,type:x,pos:e.pos}}if(e.callee==="fold"){let u=this.expr(e.args[0],n),p=this.expr(e.args[1],n),d=this.expr(e.args[2],n),g=M(d),x=Z(M(u));if(x===null)throw new Error("internal error: fold over a non-list");let b=M(p);return{kind:"fold",list:u,init:p,fn:d,fnType:g,elemType:x,accType:b,type:this.exprType(e,n),pos:e.pos}}let s=e.args.map(u=>this.expr(u,n)),i=this.res.webCalls.get(e);if(i!==void 0)return{kind:"web",op:i,args:s,type:this.exprType(e,n),pos:e.pos};let t=this.res.ioCalls.get(e);if(t!==void 0)return{kind:"io",op:t,args:s,type:this.exprType(e,n),pos:e.pos};let r=this.res.valueCalls.get(e);if(r!==void 0){let u=this.irType(r,n);return{kind:"call_fn",callee:{kind:"var",name:e.callee,type:u,pos:e.calleePos},fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}let a=this.res.callTargets.get(e);if(a.captures.length>0){let u=this.irType({kind:"Fn",params:a.params,ret:a.returnType},n);return{kind:"call_fn",callee:this.makeClosure(a,u,e.calleePos,n),fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}return{kind:"call",name:a.typeParams.length>0?this.instantiateCall(e,s,n):a.name,args:s,type:this.exprType(e,n),pos:e.pos}}case"unary":{let s=this.expr(e.operand,n);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,n),operandType:M(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,n),i=this.expr(e.right,n),t=this.res.tensorBinary.get(e);if(t!==void 0){let r=t==="scale_rev";return{kind:"call",name:St+(r?"scale":t),args:r?[i,s]:[s,i],type:this.exprType(e,n),pos:e.pos}}return{kind:"binary",op:e.op,left:s,right:i,type:this.exprType(e,n),operandType:M(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),i=e.fields.map(t=>{let r=s.fields.find(a=>a.name===t.name.name);return{name:t.name.name,type:this.irType(r.type,n),value:this.expr(t.value,n)}});return{kind:"struct_lit",name:e.structName,fields:i,type:e.structName,pos:e.pos}}case"field":return{kind:"field",base:this.expr(e.base,n),field:e.field.name,type:this.exprType(e,n),pos:e.pos};case"variant":{let s=Y(X(this.res.exprTypes.get(e),n));if(s.kind==="Map"||s.kind==="Set"){let l=s.kind==="Map"?"map":"set",u=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),p=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:l,op:"new",base:null,args:[],keyType:u,valueType:p,type:this.irTypeFrom(s),pos:e.pos}}let i=this.exprType(e,n),r=this.enumShape(i).variants.findIndex(l=>l.name===e.variant.name),a=e.args.map(l=>this.expr(l,n));return{kind:"variant",enumName:i,variant:e.variant.name,variantIndex:r,args:a,type:i,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,n),i=M(s),t=this.enumShape(i),r=e.arms.map(a=>{let l=t.variants.findIndex(d=>d.name===a.pattern.variant.name),u=t.variants[l],p=a.pattern.bindings.map((d,g)=>({name:d.name,type:this.irType(u.fields[g],n)}));return{variant:u.name,variantIndex:l,bindings:p,body:this.expr(a.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:i,arms:r,type:this.exprType(e,n),pos:e.pos}}case"try":{let s=this.expr(e.expr,n),i=M(s),t=E(this.res.exprTypes.get(e.expr));if(t.kind!=="Enum"||t.name!=="Result"&&t.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:i,enumKind:t.name==="Result"?"result":"option",type:this.exprType(e,n),pos:e.pos}}case"list":{let s=this.exprType(e,n),i=Z(s);if(i===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(t=>this.expr(t,n)),elemType:i,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,n),i=this.expr(e.index,n),t=M(s),r=Z(t);if(r===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:i,baseType:t,elemType:r,type:this.exprType(e,n),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,n),i=this.expr(e.thenExpr,n),t=this.expr(e.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:i,elseExpr:t,type:this.exprType(e,n),pos:e.pos}}case"interp":{let s=[];for(let t of e.parts)if(typeof t=="string")s.push({kind:"string",value:t,pos:e.pos});else{let r=this.expr(t,n);M(r)==="String"?s.push(r):s.push({kind:"builtin",name:"str",args:[r],argTypes:[M(r)],type:"String",pos:t.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let i=s[0];for(let t=1;t<s.length;t++){let r=s[t];i={kind:"binary",op:"+",left:i,right:r,type:"String",operandType:"String",pos:e.pos}}return i}}}};function ln(o){return new ye(o).build()}function se(o){return!1}function pn(o){throw new Error("file imports are not available in the browser playground")}function Rt(...o){let e="";for(let s of o)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(e.startsWith("/")?"/":"")+n.join("/")}function Ct(o){let e=o.lastIndexOf("/");return e<0?".":e===0?"/":o.slice(0,e)}function Vt(o){let e=o.lastIndexOf("/");return e<0?o:o.slice(e+1)}function cn(o){return String(o).replace(/^file:\/\//,"")}var jn={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Jn(o){return jn[o]}function hn(o,e){let n=[],s=e.length,i=0,t=1,r=1,a=()=>({file:o,line:t,col:r,offset:i}),l=()=>{let p=e[i];return i+=1,p===`
`?(t+=1,r=1):r+=1,p},u=(p,d,g,x,b)=>{let I={kind:p,text:e.slice(x,i),line:d,col:g,offset:x,endOffset:i,endCol:r};b!==void 0&&(I.str=b),n.push(I)};for(;i<s;){let p=e[i];if(p===" "||p==="	"||p==="\r"){l();continue}if(p===`
`){let b=t,I=r,T=i;l(),u("newline",b,I,T);continue}if(p==="/"&&e[i+1]==="/"){for(;i<s&&e[i]!==`
`;)l();continue}if(p==="/"&&e[i+1]==="*"){let b=a();l(),l();let I=!1;for(;i<s;){if(e[i]==="*"&&e[i+1]==="/"){l(),l(),I=!0;break}l()}if(!I)throw f("E0104","unterminated block comment",b,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(p)){let b=t,I=r,T=i;for(;i<s&&/[A-Za-z0-9_]/.test(e[i]);)l();let y=e.slice(T,i),L=Jn(y);u(L??"ident",b,I,T);continue}if(/[0-9]/.test(p)){let b=t,I=r,T=i,y=!1,L=()=>{for(;i<s&&/[0-9_]/.test(e[i]);)l()};if(L(),e[i]==="."&&/[0-9]/.test(e[i+1]??"")&&(y=!0,l(),L()),e[i]==="e"||e[i]==="E"){let J=e[i+1]??"",N=e[i+2]??"";(/[0-9]/.test(J)||(J==="+"||J==="-")&&/[0-9]/.test(N))&&(y=!0,l(),(e[i]==="+"||e[i]==="-")&&l(),L())}if(i<s&&/[A-Za-z_]/.test(e[i]))throw f("E0105","invalid number literal",{file:o,line:b,col:I,offset:T},i-T,"numbers cannot contain letters; use `_` to separate digits");let w=e.slice(T,i);if(/__|^_|_$|_\.|\._/.test(w))throw f("E0105","invalid number literal",{file:o,line:b,col:I,offset:T},w.length,"`_` can only separate digits");u(y?"float":"int",b,I,T);continue}if(p==='"'){let b=t,I=r,T=i;l();let y="",L=!1;for(;i<s;){let w=e[i];if(w==='"'){l(),L=!0;break}if(w===`
`)break;if(w==="\\"){let J=t,N=r,nt=i;if(l(),i>=s)break;let H=l();switch(H){case"{":y+="\uE001";break;case"}":y+="\uE002";break;case"n":y+=`
`;break;case"t":y+="	";break;case"r":y+="\r";break;case"\\":y+="\\";break;case'"':y+='"';break;case"0":y+="\0";break;default:throw f("E0103",`invalid escape sequence \`\\${H}\``,{file:o,line:J,col:N,offset:nt},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}y+=l()}if(!L)throw f("E0102","unterminated string literal",{file:o,line:b,col:I,offset:T},1,'add a closing `"` on the same line');u("string",b,I,T,y);continue}let d=e.slice(i,i+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(d)){let b=t,I=r,T=i;l(),l(),u(d,b,I,T);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(p)){let b=t,I=r,T=i;l(),u(p,b,I,T);continue}throw f("E0101",`unexpected character \`${p}\``,a(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:t,col:r,offset:i,endOffset:i,endCol:r}),n}var un=["pub"],dn={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function rt(o,e){return o==="eof"?"end of file":o==="newline"?"end of line":o==="string"?"a string":o==="ident"?`\`${e}\``:`\`${e}\``}var ie=class{constructor(e,n){$(this,"tokens");$(this,"i",0);$(this,"file");$(this,"noStructLit",!1);this.file=e,this.tokens=hn(e,n)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,n,s){let i=this.peek();if(i.kind===e)return this.advance();throw f("E0201",`expected ${n}, found ${rt(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length),s)}expectIdent(e){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw un.includes(n.kind)||n.kind==="match"?f("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):f("E0201",`expected ${e}, found ${rt(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let e=[],n=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw f("E0202",`expected a newline after the import, found ${rt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,i=null;for(;this.check("#");){let r=this.advance();i=this.posOf(r),this.expect("[","`[` after `#`");let a=this.peek();if(a.kind!=="ident"||a.text!=="test")throw f("E0202",`unknown attribute \`${a.text}\``,this.posOf(a),Math.max(1,a.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let t=this.peek();if(t.kind==="fn"){let r=this.parseFn();s&&(r.test=!0),n.push(r)}else if(t.kind==="struct"){if(s)throw f("E0202","`#[test]` can only mark a function",i??this.posOf(t),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(t.kind==="enum"){if(s)throw f("E0202","`#[test]` can only mark a function",i??this.posOf(t),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?f("E0202","`#[test]` can only mark a function",i??this.posOf(t),4,"put `#[test]` above a top-level `fn`"):t.kind==="import"?f("E0203","imports must come before other items",this.posOf(t),t.text.length,"move all `import` lines to the top of the file"):t.kind==="as"?f("E0203","`as` is only used in `import name as alias`",this.posOf(t),t.text.length):un.includes(t.kind)?f("E0203",`\`${t.text}\` declarations are planned and not supported yet`,this.posOf(t),t.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):f("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(t),Math.max(1,t.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let r=this.peek();throw f("E0202",`expected a newline after the declaration, found ${rt(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length))}this.skipSeparators()}return{imports:e,items:n}}parseImport(){let e=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let t=this.check("::")?"::":"/";this.advance();let r=this.expectIdent("a module name part after `::`");s+=t+r.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let i=null;return this.check("as")&&(this.advance(),i=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:i,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let t=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let r=this.parseType();if(s.push({name:t,type:r,pos:t.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw f("E0202",`expected \`,\` or a newline after the field, found ${rt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:i.offset}}parseEnum(){let e=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let t=this.expectIdent("a variant name"),r=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:t,fields:r,pos:t.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw f("E0202",`expected \`,\` or a newline after the variant, found ${rt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:i.offset}}parseFn(){let e=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let l=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let u=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:l,type:u,pos:l.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let t=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let l=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let u=this.parseType();if(t.push({name:l,type:u,pos:l.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let r=null;this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let a=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:i,params:t,returnType:r,body:a,pos:this.posOf(e),endCol:a.endCol}}parseType(){let e=this.peek();if(e.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let t=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let r=this.parseType();return{name:"fn",args:t,fnReturn:r,pos:this.posOf(e),endCol:e.endCol}}if(e.kind!=="ident")throw f("E0201",`expected a type, found ${rt(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[e.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:i,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let i=this.parseStmt();if(n.push(i),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let t=this.peek();throw f("E0202",`expected a newline or \`;\` after the statement, found ${rt(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw f("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw f("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let i=this.parseExpr();return{kind:"assign",target:s,value:i,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let i=this.advance(),t={name:i.text,pos:this.posOf(i),endCol:i.endCol};this.advance();let r={kind:"field",base:s,field:t,pos:this.posOf(e)},a=this.parseExpr();return{kind:"assign",target:r,value:a,pos:this.posOf(e)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let e=this.expect("for","`for`"),n=this.expectIdent("a loop variable name");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let i;try{i=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let t=this.parseBlock();return{kind:"for",name:n,iterable:i,body:t,pos:this.posOf(e),endCol:e.endCol}}parseLet(){let e=this.advance(),n=this.expectIdent("a variable name"),s=null;this.match(":")&&(this.skipNewlines(),s=this.parseType()),this.expect("=",`\`=\` and a value after \`${e.text} ${n.name}\``,`write \`${e.text} ${n.name} = <value>\``);let i=this.parseExpr();return{kind:e.kind==="var"?"var":"let",name:n,type:s,init:i,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),i=null,t=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?i=this.parseIf():i=this.parseBlock()):this.i=t,{kind:"if",cond:n,then:s,else:i,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,n)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,n)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(n.text,e,s,n)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(n.text,e,s,n)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(n.text,e,s,n)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(n.text,e,s,n)}return e}binary(e,n,s,i){return{kind:"binary",op:e,left:n,right:s,pos:n.pos,opPos:this.posOf(i)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:e.kind,operand:n,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){if(this.advance(),e.kind!=="ident")throw f("E0202","only named functions can be called in v0.1",e.pos,1,"call a function by its name, for example `f(x)`");let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let i=e.kind==="ident"?dn[e.name]:void 0;i?e={kind:"variant",enumName:i,enumPos:e.pos,variant:{name:e.name,pos:e.pos,endCol:e.endCol},args:n,pos:e.pos}:e={kind:"call",callee:e.name,args:n,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};continue}if(this.check(".")){this.advance();let n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=i}this.expect(")","`)` to close the method argument list"),e={kind:"method_call",base:e,method:n,args:s,pos:e.pos};continue}e={kind:"field",base:e,field:n,pos:e.pos};continue}if(this.check("?")){let n=this.advance();e={kind:"try",expr:e,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),n=e,s,i=dn[e.name];if(this.check("::")||!i){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let r=this.expectIdent("a variant name"),a=[e.name,r.name];for(;this.check("::");)this.advance(),r=this.expectIdent("a variant name"),a.push(r.name);n=r,s={name:a.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol}}else s={name:i,pos:e.pos,endCol:e.endCol};let t=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:t,pos:s.pos}}parseMatch(){let e=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let t=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let r=this.parseExpr();if(s.push({pattern:t,body:r,pos:t.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let a=this.peek();throw f("E0202",`expected \`,\` or a newline after the match arm, found ${rt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(e),closeOffset:i.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,n,s){this.expect("{","`{` to start the struct literal");let i=[],t=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let r=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let a=this.parseExpr();if(i.push({name:r,value:a}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=t}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:n,fields:i,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),i=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=i,f("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let t;return this.check("if")?t=this.parseIfExpr():t=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:t,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw f("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw f("E0202",`an \`if\` expression branch holds one expression, found ${rt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(e){let n=e.str??"",s=this.posOf(e),i=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let t=[],r="",a=0,l=()=>{r.length>0&&(t.push(r),r="")};for(;a<n.length;){let u=n[a];if(u==="\uE001"){r+="{",a+=1;continue}if(u==="\uE002"){r+="}",a+=1;continue}if(u==="{"){l();let p=a;a+=1;let d=1,g=null,x=!1;for(;a<n.length&&d>0;){let T=n[a];if(g!==null)x?x=!1:T==="\\"?x=!0:T===g&&(g=null);else if(T==='"'||T==="'")g=T;else if(T==="{")d+=1;else if(T==="}"&&(d-=1,d===0))break;a+=1}if(d!==0)throw f("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let b=n.slice(p+1,a);if(b.trim().length===0)throw f("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let I=An(e.line,e.col,b);t.push(I),a+=1;continue}if(u==="}"){r+="}",a+=1;continue}r+=u,a+=1}return l(),t.length===1&&typeof t[0]=="string"?{kind:"string",value:t[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:t,pos:s,endCol:e.endCol}}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let n=e.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw f("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw f("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let n=Number(e.text.replace(/_/g,""));if(!Number.isFinite(n))throw f("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:n,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let n=[e];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw f("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(l=>l.text),i=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),i,n[n.length-1].endCol);let r=this.check("(")?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:i,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:r,pos:i};let a=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:i,variant:{name:a.text,pos:this.posOf(a),endCol:a.endCol},args:r,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):e.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(e),variant:{name:"None",pos:this.posOf(e),endCol:e.endCol},args:[],pos:this.posOf(e)}:{kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(e)}}case"(":{this.advance();let n=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let s=this.parseExpr();return this.skipNewlines(),this.expect(")","`)` to close the expression"),s}finally{this.noStructLit=n}}default:throw f("E0202",`expected an expression, found ${rt(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function be(o,e){return new ie(o,e).parseProgram()}function An(o,e,n){let s=new ie("<interpolation>",n);s.skipNewlines();let i=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let t=s.peek();throw f("E0202",`unexpected ${rt(t.kind,t.text)} in an interpolated expression`,{file:"<interpolation>",line:o,col:e,offset:0},Math.max(1,t.text.length))}return i}var fn=Rt(Ct(cn("file:///velith/compiler/src/modules.ts")),"../../stdlib"),mn=new Set(["tensor","nn","json"]);function Un(o){return o.startsWith("std::")?o.slice(5):o.startsWith("std/")?o.slice(4):o}function Hn(o){let e=Math.max(o.lastIndexOf("::"),o.lastIndexOf("/"));return e>=0?o.slice(e+(o[e]===":"?2:1)):o}function Dn(o,e){return o==="."||o===""||o==="/"?e:`${o.replace(/\/+$/,"")}/${e}`}var ke=class{constructor(e={}){$(this,"cache",new Map);$(this,"loading",new Map);$(this,"stack",[]);$(this,"completed",[]);$(this,"counter",0);$(this,"rootPath","");$(this,"builtinWeb",null);$(this,"builtinIo",null);$(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let n=this.options.files;if(n){let s=n.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:se(e)}stdlibNameForPath(e){let n=Vt(e);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?Ct(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:Ct(e)!==fn?null:mn.has(s)?s:null}loadRoot(e,n){let s=this.virtual?e:Rt(e);this.rootPath=s;let i=be(e,n);this.loadModule(i,s,e,!0);let t=[];for(let r of this.completed)t.push(...r.items);return{imports:[],items:t}}loadModule(e,n,s,i){let t=this.cache.get(n);if(t)return t;this.loading.has(n)&&this.cycleError(e,n);let r=this.stdlibNameForPath(n),a=i?"":r!==null?`__std_${r}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let l=new Map;for(let x of e.imports){let b=x.module.name,I=x.alias?x.alias.name:Hn(b);if(l.has(I))throw f("E0406",`module alias \`${I}\` is imported more than once`,x.alias?x.alias.pos:x.module.pos,I.length,"give each import a different alias");let T=H=>{l.set(I,{alias:I,pos:x.pos,module:H}),b!==I&&!l.has(b)&&l.set(b,{alias:b,pos:x.pos,module:H})};if(b==="web"){T(this.webModule());continue}if(qe(b)!==null){T(this.ioModule());continue}let y=Un(b),L=this.virtual?Dn(Ct(n),`${b}.vel`):Rt(Ct(n),`${b}.vel`);if(!this.fileExists(L)){let H=this.options.packages?.get(b)??this.options.packages?.get(b.replace(/_/g,"-"));if(H&&!this.virtual&&this.fileExists(H.entry))L=H.entry;else{let et=!1;if(!this.virtual)for(let P of this.options.searchDirs??[]){let ct=Rt(P,`${b}.vel`);if(se(ct)){L=ct,et=!0;break}}if(!et)if(this.virtual)this.options.stdlib?.has(y)&&(L=`stdlib/${y}.vel`);else{let P=Rt(fn,`${y}.vel`);mn.has(y)&&se(P)&&(L=P)}}}let w=this.loading.get(L);if(w!==void 0){let H=[...this.stack.slice(w),L].map(et=>Vt(et)).join(" -> ");throw f("E0406",`circular import: ${H}`,x.module.pos,b.length,"remove one import from the cycle")}if(!this.fileExists(L)){let H=this.options.packages&&this.options.packages.size>0?`looked next to \`${Vt(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${Vt(s)}\` and in stdlib/`;throw f("E0406",`cannot find module file \`${b}.vel\``,x.module.pos,b.length,`${H}; create the file or fix the import name`)}let J;try{J=this.virtual?this.virtualSource(L)??"":pn(L,"utf8")}catch{throw f("E0406",`cannot read module file \`${L}\``,x.module.pos,b.length)}let N=be(L,J),nt=this.loadModule(N,L,L,!1);T(nt)}let u=new Map;for(let x of e.items){if(x.kind==="fn"&&x.receiver)continue;let b=x.name.name;if(u.has(b))continue;let I=a+b;u.set(b,{canonical:I,kind:x.kind})}let p={path:n,prefix:a,isRoot:i,own:u,imports:l,localFns:new Set},d=[];for(let x of e.items)if(x.kind==="fn")x.receiver||(x.name.name=p.own.get(x.name.name)?.canonical??x.name.name),this.rewriteFn(x,p),d.push(x);else if(x.kind==="struct"){x.name.name=p.own.get(x.name.name)?.canonical??x.name.name;for(let b of x.fields)b.type=this.rewriteType(b.type,p);d.push(x)}else{x.name.name=p.own.get(x.name.name)?.canonical??x.name.name;for(let b of x.variants)b.fields=b.fields.map(I=>this.rewriteType(I,p));d.push(x)}let g={path:n,prefix:a,exports:u,items:d};return this.cache.set(n,g),this.loading.delete(n),this.stack.pop(),this.completed.push(g),g}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(dt))e.set(n,{canonical:ze(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let e=new Map;for(let n of Object.keys(Nt))e.set(n,{canonical:De(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:e,items:[]},this.builtinIo}cycleError(e,n){let s=this.loading.get(n)??0,i=[...this.stack.slice(s),n].map(r=>Vt(r)).join(" -> "),t=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw f("E0406",`circular import: ${i}`,t,1,"remove one import from the cycle")}resolveModuleExport(e,n,s,i){let t=e.imports.get(n);if(!t)throw f("E0406",`unknown module alias \`${n}\``,i,n.length,"add `import name` at the top of the file");let r=t.module.exports.get(s);if(!r)throw f("E0406",`module \`${n}\` has no export \`${s}\``,i,n.length,"all top-level functions, structs and enums in that file are exported");return r}resolveEnumName(e,n,s){if(e.includes("::")){let i=e.split("::"),t=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(s,t,r,n);if(a.kind!=="enum")throw f("E0406",`module \`${t}\` export \`${r}\` is not an enum`,n,t.length);return a.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,n){if(e.name==="fn")return{...e,args:e.args.map(i=>this.rewriteType(i,n)),fnReturn:e.fnReturn?this.rewriteType(e.fnReturn,n):e.fnReturn};let s=e.name;if(s.includes("::")){let i=s.split("::"),t=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(n,t,r,e.pos);if(a.kind==="fn")throw f("E0406",`module \`${t}\` export \`${r}\` is a function, not a type`,e.pos,t.length);s=a.canonical}else if(n.own.has(s)){let i=n.own.get(s);i.kind!=="fn"&&(s=i.canonical)}else if(s==="Node"){for(let i of n.imports.values())if(i.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(i=>this.rewriteType(i,n))}}collectLocalFns(e){let n=new Set,s=t=>{for(let r of t.stmts)r.kind==="nested_fn"?(n.add(r.decl.name.name),s(r.decl.body)):i(r)},i=t=>{t.kind==="if"?(s(t.then),t.else&&("stmts"in t.else?s(t.else):i(t.else))):(t.kind==="while"||t.kind==="for")&&s(t.body)};return s(e.body),n}rewriteFn(e,n){let s=this.collectLocalFns(e),i=n.localFns;n.localFns=s,e.receiver&&(e.receiver.type=this.rewriteType(e.receiver.type,n));for(let t of e.params)t.type=this.rewriteType(t.type,n);e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),n.localFns=i}rewriteBlock(e,n){for(let s of e.stmts)this.rewriteStmt(s,n)}rewriteStmt(e,n){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,n)),e.init=this.rewriteExpr(e.init,n);return;case"assign":e.target=this.rewriteExpr(e.target,n),e.value=this.rewriteExpr(e.value,n);return;case"if":this.rewriteIf(e,n);return;case"while":e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.body,n);return;case"for":e.iterable=this.rewriteExpr(e.iterable,n),this.rewriteBlock(e.body,n);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,n);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,n)),this.rewriteBlock(e.decl.body,n);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,n));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,n);return}}rewriteIf(e,n){e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.then,n),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,n):this.rewriteIf(e.else,n))}rewritePattern(e,n){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,n)}rewriteExpr(e,n){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(!n.localFns.has(e.callee)){let s=n.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,n)),e}case"method_call":return e.base=this.rewriteExpr(e.base,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;case"unary":return e.operand=this.rewriteExpr(e.operand,n),e;case"binary":return e.left=this.rewriteExpr(e.left,n),e.right=this.rewriteExpr(e.right,n),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let i=s.split("::"),t=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(n,t,r,e.namePos);if(a.kind!=="struct")throw f("E0406",`module \`${t}\` export \`${r}\` is not a struct`,e.namePos,t.length);s=a.canonical}else{let i=n.own.get(s);i&&i.kind==="struct"&&(s=i.canonical)}return e.structName=s,e.fields=e.fields.map(i=>({...i,value:this.rewriteExpr(i.value,n)})),e}case"field":return e.base=this.rewriteExpr(e.base,n),e;case"variant":{let s=e.enumName;if(n.imports.has(s)){let i=this.resolveModuleExport(n,s,e.variant.name,e.enumPos);if(i.kind!=="fn")throw f("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return{kind:"call",callee:i.canonical,args:e.args.map(r=>this.rewriteExpr(r,n)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}}return e.enumName=this.resolveEnumName(s,e.enumPos,n),e.args=e.args.map(i=>this.rewriteExpr(i,n)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,n);for(let s of e.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"index":return e.base=this.rewriteExpr(e.base,n),e.index=this.rewriteExpr(e.index,n),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,n),e.thenExpr=this.rewriteExpr(e.thenExpr,n),e.elseExpr=this.rewriteExpr(e.elseExpr,n),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),e;case"try":return e.expr=this.rewriteExpr(e.expr,n),e}}};function gn(o,e,n={}){return new ke(n).loadRoot(o,e)}var xn=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]},{id:"collections",name:"Map and Set",description:"Counts words in a Map, lists keys in insertion order and removes duplicates with a Set.",entry:"main.vel",files:[{name:"main.vel",source:`fn main() {
    let counts: Map<String, Int> = Map::new()
    let words: List<String> = ["red", "blue", "red", "green", "blue", "red"]
    for word in words {
        let old = counts.get_or(word, 0)
        counts.insert(word, old + 1)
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
}
`}]}];var we={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
// Works on C and Wasm. See docs/spec/14-cli-packages-and-native-stdlib.md.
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

fn is_digit(ch: String) -> Bool {
    return len(ch) == 1 && contains("0123456789", ch)
}

fn is_hex(ch: String) -> Bool {
    return len(ch) == 1 && contains("0123456789abcdef", lower(ch))
}

fn hex_value(ch: String) -> Int {
    return index_of("0123456789abcdef", lower(ch))
}

fn skip_ws(s: String, st: List<Int>) {
    var i = st[0]
    while i < len(s) {
        let ch = char_at(s, i)
        if ch == " " || ch == "\\t" || ch == "\\n" || ch == "\\r" {
            i = i + 1
        } else {
            break
        }
    }
    set_pos(st, i)
}

fn parse_hex4(s: String, at: Int) -> Result<Int, String> {
    if at + 4 > len(s) {
        return Result::Err("short \\\\u escape at byte " + from_int(at))
    }
    var value = 0
    var i = 0
    while i < 4 {
        let ch = char_at(s, at + i)
        if !is_hex(ch) {
            return Result::Err("bad hex digit in \\\\u escape at byte " + from_int(at + i))
        }
        value = value * 16 + hex_value(ch)
        i = i + 1
    }
    return Result::Ok(value)
}

fn parse_escape(s: String, st: List<Int>) -> Result<String, String> {
    // The caller consumed the backslash and put st at the escape letter.
    if st[0] >= len(s) {
        return Result::Err("unterminated escape in string")
    }
    let esc = char_at(s, st[0])
    set_pos(st, st[0] + 1)
    if esc == "\\"" {
        return Result::Ok("\\"")
    }
    if esc == "\\\\" {
        return Result::Ok("\\\\")
    }
    if esc == "/" {
        return Result::Ok("/")
    }
    if esc == "b" {
        return Result::Ok(from_codepoint(8))
    }
    if esc == "f" {
        return Result::Ok(from_codepoint(12))
    }
    if esc == "n" {
        return Result::Ok("\\n")
    }
    if esc == "r" {
        return Result::Ok("\\r")
    }
    if esc == "t" {
        return Result::Ok("\\t")
    }
    if esc == "u" {
        var code = parse_hex4(s, st[0])?
        set_pos(st, st[0] + 4)
        if code >= 55296 && code <= 56319 {
            if st[0] + 2 > len(s) || char_at(s, st[0]) != "\\\\" || char_at(s, st[0] + 1) != "u" {
                return Result::Err(
                    "high surrogate must be followed by a low surrogate at byte " + from_int(st[0]),
                )
            }
            let low = parse_hex4(s, st[0] + 2)?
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
    return Result::Err("unknown string escape \\\\" + esc + " at byte " + from_int(st[0] - 1))
}

fn parse_string(s: String, st: List<Int>) -> Result<String, String> {
    // Caller saw the opening quote at st[0]; consume it.
    set_pos(st, st[0] + 1)
    let parts: List<String> = []
    while true {
        if st[0] >= len(s) {
            return Result::Err("unterminated string")
        }
        let ch = char_at(s, st[0])
        if ch == "\\"" {
            set_pos(st, st[0] + 1)
            return Result::Ok(join(parts, ""))
        }
        if ch == "\\\\" {
            set_pos(st, st[0] + 1)
            push(parts, parse_escape(s, st)?)
        } else {
            push(parts, ch)
            set_pos(st, st[0] + len(ch))
        }
    }
    return Result::Ok("")
}

fn parse_literal(s: String, st: List<Int>, word: String, kind: Int) -> Result<Json, String> {
    let end = st[0] + len(word)
    if end > len(s) || slice(s, st[0], end) != word {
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

fn parse_number(s: String, st: List<Int>) -> Result<Json, String> {
    let start = st[0]
    var i = start
    if char_at(s, i) == "-" {
        i = i + 1
    }
    if i >= len(s) || !is_digit(char_at(s, i)) {
        return Result::Err("expected digits in number at byte " + from_int(start))
    }
    let first_digit = i
    while i < len(s) && is_digit(char_at(s, i)) {
        i = i + 1
    }
    let int_digits = i - first_digit
    if int_digits > 1 && char_at(s, first_digit) == "0" {
        return Result::Err("number cannot have a leading zero at byte " + from_int(start))
    }
    if i < len(s) && char_at(s, i) == "." {
        i = i + 1
        var frac = 0
        while i < len(s) && is_digit(char_at(s, i)) {
            frac = frac + 1
            i = i + 1
        }
        if frac == 0 {
            return Result::Err("expected digits after decimal point at byte " + from_int(i))
        }
    }
    if i < len(s) && (char_at(s, i) == "e" || char_at(s, i) == "E") {
        i = i + 1
        if i < len(s) && (char_at(s, i) == "+" || char_at(s, i) == "-") {
            i = i + 1
        }
        var exp_digits = 0
        while i < len(s) && is_digit(char_at(s, i)) {
            exp_digits = exp_digits + 1
            i = i + 1
        }
        if exp_digits == 0 {
            return Result::Err("expected digits in exponent at byte " + from_int(i))
        }
    }
    let text = slice(s, start, i)
    set_pos(st, i)
    let value = parse_float(text)?
    return Result::Ok(Json::Number(value))
}

fn parse_array(s: String, st: List<Int>) -> Result<Json, String> {
    set_pos(st, st[0] + 1)
    let items: List<Json> = []
    skip_ws(s, st)
    if st[0] < len(s) && char_at(s, st[0]) == "]" {
        set_pos(st, st[0] + 1)
        return Result::Ok(Json::Array(items))
    }
    while true {
        skip_ws(s, st)
        if st[0] >= len(s) {
            return Result::Err("unterminated array")
        }
        if char_at(s, st[0]) == "]" {
            return Result::Err("trailing comma in array at byte " + from_int(st[0]))
        }
        push(items, parse_value(s, st)?)
        skip_ws(s, st)
        if st[0] >= len(s) {
            return Result::Err("unterminated array")
        }
        let ch = char_at(s, st[0])
        if ch == "," {
            set_pos(st, st[0] + 1)
        } else if ch == "]" {
            set_pos(st, st[0] + 1)
            return Result::Ok(Json::Array(items))
        } else {
            return Result::Err("expected \`,\` or \`]\` in array at byte " + from_int(st[0]))
        }
    }
    return Result::Ok(Json::Array(items))
}

fn parse_object(s: String, st: List<Int>) -> Result<Json, String> {
    set_pos(st, st[0] + 1)
    let fields: List<JsonField> = []
    skip_ws(s, st)
    if st[0] < len(s) && char_at(s, st[0]) == "\\}" {
        set_pos(st, st[0] + 1)
        return Result::Ok(Json::Object(fields))
    }
    while true {
        skip_ws(s, st)
        if st[0] >= len(s) {
            return Result::Err("unterminated object")
        }
        if char_at(s, st[0]) != "\\"" {
            return Result::Err("expected a string key at byte " + from_int(st[0]))
        }
        let key = parse_string(s, st)?
        skip_ws(s, st)
        if st[0] >= len(s) || char_at(s, st[0]) != ":" {
            return Result::Err("expected \`:\` after object key at byte " + from_int(st[0]))
        }
        set_pos(st, st[0] + 1)
        skip_ws(s, st)
        let value = parse_value(s, st)?
        push(fields, JsonField { key: key, value: value })
        skip_ws(s, st)
        if st[0] >= len(s) {
            return Result::Err("unterminated object")
        }
        let ch = char_at(s, st[0])
        if ch == "," {
            set_pos(st, st[0] + 1)
        } else if ch == "\\}" {
            set_pos(st, st[0] + 1)
            return Result::Ok(Json::Object(fields))
        } else {
            return Result::Err("expected \`,\` or \`\\}\` in object at byte " + from_int(st[0]))
        }
    }
    return Result::Ok(Json::Object(fields))
}

fn parse_value(s: String, st: List<Int>) -> Result<Json, String> {
    skip_ws(s, st)
    if st[0] >= len(s) {
        return Result::Err("unexpected end of input")
    }
    let ch = char_at(s, st[0])
    if ch == "\\{" {
        return parse_object(s, st)
    }
    if ch == "[" {
        return parse_array(s, st)
    }
    if ch == "\\"" {
        return Result::Ok(Json::String(parse_string(s, st)?))
    }
    if ch == "t" {
        return parse_literal(s, st, "true", 0)
    }
    if ch == "f" {
        return parse_literal(s, st, "false", 1)
    }
    if ch == "n" {
        return parse_literal(s, st, "null", 2)
    }
    if ch == "-" || is_digit(ch) {
        return parse_number(s, st)
    }
    return Result::Err("unexpected character \`" + ch + "\` at byte " + from_int(st[0]))
}

fn hex_digit(n: Int) -> String {
    let digits = "0123456789abcdef"
    return char_at(digits, n)
}

fn escape_control(ch: String) -> String {
    // Control characters below space are written as \\u00XX.
    if ch == "\\t" {
        return "\\\\t"
    }
    if ch == "\\n" {
        return "\\\\n"
    }
    if ch == "\\r" {
        return "\\\\r"
    }
    if ch == from_codepoint(8) {
        return "\\\\b"
    }
    if ch == from_codepoint(12) {
        return "\\\\f"
    }
    // Other controls: read the single byte value.
    var i = 0
    while i < 32 {
        if ch == from_codepoint(i) {
            return "\\\\u00" + hex_digit(i / 16) + hex_digit(i % 16)
        }
        i = i + 1
    }
    return ch
}

fn quote_string(s: String) -> String {
    let parts: List<String> = []
    push(parts, "\\"")
    var i = 0
    while i < len(s) {
        let ch = char_at(s, i)
        if len(ch) == 0 {
            i = i + 1
        } else if ch == "\\"" {
            push(parts, "\\\\\\"")
            i = i + 1
        } else if ch == "\\\\" {
            push(parts, "\\\\\\\\")
            i = i + 1
        } else if ch == "\\n" || ch == "\\r" || ch == "\\t" || ch == from_codepoint(8) ||
            ch == from_codepoint(12) {
            push(parts, escape_control(ch))
            i = i + 1
        } else {
            push(parts, ch)
            i = i + len(ch)
        }
    }
    push(parts, "\\"")
    return join(parts, "")
}

fn serialize_array(xs: List<Json>) -> String {
    let parts: List<String> = []
    var i = 0
    while i < len(xs) {
        push(parts, serialize(xs[i]))
        i = i + 1
    }
    return "[" + join(parts, ",") + "]"
}

fn serialize_object(fields: List<JsonField>) -> String {
    let parts: List<String> = []
    var i = 0
    while i < len(fields) {
        let f = fields[i]
        push(parts, quote_string(f.key) + ":" + serialize(f.value))
        i = i + 1
    }
    return "\\{" + join(parts, ",") + "\\}"
}

fn bool_text(value: Bool) -> String {
    if value {
        return "true"
    }
    return "false"
}

fn serialize(value: Json) -> String {
    return match value {
        Json::Null => "null",
        Json::Bool(b) => bool_text(b),
        Json::Number(n) => from_float(n),
        Json::String(s) => quote_string(s),
        Json::Array(xs) => serialize_array(xs),
        Json::Object(fields) => serialize_object(fields),
    }
}

fn parse(text: String) -> Result<Json, String> {
    let st: List<Int> = [0]
    skip_ws(text, st)
    if st[0] >= len(text) {
        return Result::Err("unexpected end of input")
    }
    let value = parse_value(text, st)?
    skip_ws(text, st)
    if st[0] < len(text) {
        return Result::Err("unexpected text after value at byte " + from_int(st[0]))
    }
    return Result::Ok(value)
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
    var s = "["
    var i = 0
    while i < len(shape) {
        if i > 0 {
            s = s + ", "
        }
        s = s + str(shape[i])
        i = i + 1
    }
    return s + "]"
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
`};var Wn=xn,qn=new Map(Object.entries(we));function Kn(o,e){return o.startsWith("stdlib/")&&o.endsWith(".vel")?we[o.slice(7,-4)]??"":e.get(o)??""}function zn(o,e,n){if(o instanceof Lt){let t=o.diag,r=Ve(t,Kn(t.pos.file,n));return{ok:!1,diagnostics:[{code:t.code,file:t.pos.file,line:t.pos.line,col:t.pos.col,message:t.message,help:t.help,text:r}],code:t.code,file:t.pos.file,line:t.pos.line,col:t.pos.col,message:t.message,help:t.help,error:r}}let s=o instanceof Error?o.message:String(o),i=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:i}],code:"E0400",file:e,line:1,col:1,message:s,error:i}}function yn(o,e){let n=new Map;for(let i of o)n.set(i.name,i.source);let s=n.get(e);if(s===void 0){let i=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:i,text:`error[E0406]: ${i}`}],code:"E0406",file:e,line:1,col:1,message:i,error:`error[E0406]: ${i}`}}try{let i=gn(e,s,{files:n,stdlib:qn}),t=Qe(i),r=ln(t);return{ok:!0,wasm:on(r)}}catch(i){return zn(i,e,n)}}function Gn(o){return yn([{name:"playground.vel",source:o}],"playground.vel")}return Fn(Xn);})();
