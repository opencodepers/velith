"use strict";var VelithPlayground=(()=>{var le=Object.defineProperty;var Yn=Object.getOwnPropertyDescriptor;var Qn=Object.getOwnPropertyNames;var ts=Object.prototype.hasOwnProperty;var es=(h,t,n)=>t in h?le(h,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):h[t]=n;var ns=(h,t)=>{for(var n in t)le(h,n,{get:t[n],enumerable:!0})},ss=(h,t,n,s)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of Qn(t))!ts.call(h,i)&&i!==n&&le(h,i,{get:()=>t[i],enumerable:!(s=Yn(t,i))||s.enumerable});return h};var is=h=>ss(le({},"__esModule",{value:!0}),h);var F=(h,t,n)=>es(h,typeof t!="symbol"?t+"":t,n);var _s={};ns(_s,{PRESETS:()=>bs,compile:()=>Ts,compileProject:()=>An});var At=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);F(this,"diag");this.name="CompileError",this.diag=n}};function f(h,t,n,s,i){return new At({code:h,message:t,pos:n,length:s,help:i})}function pn(h,t){let s=t.split(`
`)[h.pos.line-1]??"",i=String(h.pos.line),r=" ".repeat(i.length),o=s.replace(/\t/g," "),e=Math.max(1,h.pos.col),p=Math.max(1,h.length??1),d="^".repeat(Math.max(1,Math.min(p,o.length-e+1||p))),c=[];return c.push(`error[${h.code}]: ${h.message}`),c.push(`${r}--> ${h.pos.file}:${h.pos.line}:${e}`),c.push(`${r} |`),c.push(`${i} | ${o}`),c.push(`${r} | ${" ".repeat(e-1)}${d}`),h.help&&c.push(`${r} = help: ${h.help}`),c.join(`
`)}var Ut="__std_tensor__";var rs=`${Ut}Tensor`;function hn(h){return h===rs}var R={kind:"Int"},q={kind:"Float"},U={kind:"Bool"},V={kind:"String"},z={kind:"Unit"},Bt={kind:"Node"},pe={kind:"Error"},cn=1;function G(){return{kind:"Var",id:cn++,instance:null}}function dn(){cn=1}function Ee(h){return{kind:"Struct",name:h}}function gt(h,t=[]){return{kind:"Enum",name:h,args:t}}function et(h){return{kind:"List",elem:h}}function Ht(h,t){return{kind:"Map",key:h,value:t}}function qt(h){return{kind:"Set",elem:h}}function Kt(h){return{kind:"Tuple",elems:h}}function ne(h,t){return{kind:"Param",name:h,index:t}}function L(h){if(h.kind==="Var"&&h.instance){let t=L(h.instance);return h.instance=t,t}return h}function tt(h){let t=L(h);switch(t.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return t;case"Enum":return gt(t.name,t.args.map(tt));case"List":return et(tt(t.elem));case"Map":return Ht(tt(t.key),tt(t.value));case"Set":return qt(tt(t.elem));case"Tuple":return Kt(t.elems.map(tt));case"Fn":return{kind:"Fn",params:t.params.map(tt),ret:tt(t.ret)}}}function un(h){switch(h){case"Int":return R;case"Float":return q;case"Bool":return U;case"String":return V;case"Unit":return z;case"Node":return Bt}}function k(h){switch(h.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return h.name;case"Enum":return h.args.length===0?h.name:`${h.name}<${h.args.map(k).join(", ")}>`;case"Param":return h.name;case"List":return`List<${k(h.elem)}>`;case"Map":return`Map<${k(h.key)}, ${k(h.value)}>`;case"Set":return`Set<${k(h.elem)}>`;case"Tuple":return`(${h.elems.map(k).join(", ")})`;case"Fn":return`fn(${h.params.map(k).join(", ")}) -> ${k(h.ret)}`}}function X(h,t){let n=L(h);switch(n.kind){case"Param":{let s=t.get(n.name);return s?tt(s):n}case"List":return et(X(n.elem,t));case"Map":return Ht(X(n.key,t),X(n.value,t));case"Set":return qt(X(n.elem,t));case"Tuple":return Kt(n.elems.map(s=>X(s,t)));case"Enum":return gt(n.name,n.args.map(s=>X(s,t)));case"Fn":return{kind:"Fn",params:n.params.map(s=>X(s,t)),ret:X(n.ret,t)};default:return n}}var Wt={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},Fs=Object.keys(Wt);function fn(h){return`__io__${h}`}function mn(h){if(!h.startsWith("__io__"))return null;let t=h.slice(6);return Object.prototype.hasOwnProperty.call(Wt,t)?t:null}function gn(h){return h==="io"||h==="std::io"||h==="std/io"?"io":null}var Lt={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"}},Ie=["fetch","set_timeout","set_interval","clear_timeout","clear_interval"],xn=Object.keys(Lt);function yn(h){return`__web__${h}`}function Dt(h){return`web_${h}`}function bn(h){if(!h.startsWith("__web__"))return null;let t=h.slice(7);return Object.prototype.hasOwnProperty.call(Lt,t)?t:null}var he={file:"<builtin>",line:0,col:0,offset:0},se=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),kn=new Set(["Int","Float","Bool","String"]),Le=new Set(["Int","Float","Bool","String","Unit"]);function Tn(h,t={}){return new $e(h,t).run()}var $e=class{constructor(t,n={}){F(this,"program");F(this,"signatures",new Map);F(this,"structs",new Map);F(this,"enums",new Map);F(this,"typeNames",new Map);F(this,"exprTypes",new Map);F(this,"floatLits",new Set);F(this,"constraints",[]);F(this,"scopes",[]);F(this,"captureScopes",null);F(this,"fnScopes",[]);F(this,"blockFns",new WeakMap);F(this,"methods",new Map);F(this,"callTargets",new Map);F(this,"methodCalls",new Map);F(this,"fnRefs",new Map);F(this,"valueCalls",new Map);F(this,"exprOwners",new Map);F(this,"webCalls",new Map);F(this,"ioCalls",new Map);F(this,"tensorShapes",new Map);F(this,"tensorBinary",new Map);F(this,"lambdaSigs",new Map);F(this,"methodRefs",new Map);F(this,"builtinValues",new Map);F(this,"fieldCalls",new Map);F(this,"collectingSignatures",!0);F(this,"pendingKeyChecks",[]);F(this,"lambdaCount",0);F(this,"ctx",null);F(this,"allowNoMain");this.program=t,this.allowNoMain=n.allowNoMain===!0}run(){dn(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[ne("T",0)],pos:he},{name:"Err",fields:[ne("E",1)],pos:he}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[ne("T",0)],pos:he},{name:"None",fields:[],pos:he}]});for(let t of this.program.items){if(t.kind!=="struct"&&t.kind!=="enum")continue;let n=t.name.name,s=t.kind;if(Le.has(n)||n==="List"||n==="Result"||n==="Option"||n==="Map"||n==="Set")throw f(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,t.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw f(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,t.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let t of this.program.items)if(t.kind==="struct"){if(t.fields.length===0)throw f("E0320",`struct \`${t.name.name}\` needs at least one field`,t.name.pos,t.name.name.length,"add fields, for example `x: Float`");let n={name:t.name.name,fields:[]};for(let s of t.fields){if(n.fields.some(i=>i.name===s.name.name))throw f("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${t.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(t.kind==="enum"){if(t.variants.length===0)throw f("E0321",`enum \`${t.name.name}\` needs at least one variant`,t.name.pos,t.name.name.length,"add variants, for example `None`");let n={name:t.name.name,variants:[]};for(let s of t.variants){if(n.variants.some(i=>i.name===s.name.name))throw f("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${t.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(i=>this.resolveTypeExpr(i,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t;if(n.receiver){let i=n.name.name,r=L(this.resolveTypeExpr(n.receiver.type,[]));if(r.kind!=="Struct")throw f("E0320",`method receiver must be a struct, found \`${k(r)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw f("E0323",`method \`${r.name}.${i}\` cannot declare type parameters`,n.name.pos,i.length,"methods cannot be generic yet; use a top-level generic function instead");let o=`${r.name}$${i}`;if(this.signatures.has(o)||this.methods.get(r.name)?.has(i))throw f("E0311",`method \`${i}\` is declared more than once on struct \`${r.name}\``,n.name.pos,i.length,"method names must be unique on a struct");n.name.name=o;let e=this.registerSignature(n,o,n.receiver),p=this.methods.get(r.name);p||(p=new Map,this.methods.set(r.name,p)),p.set(i,e);continue}let s=n.name.name;if(this.signatures.has(s))throw f("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(se.has(s))throw f("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let t of this.program.items)t.kind==="fn"&&this.collectNested(t.body,t.name.name);this.collectingSignatures=!1,this.checkPendingKeyTypes();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let i=0;i<s.paramNames.length;i++)this.scopes[0].set(s.paramNames[i],{type:s.params[i],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let t of this.signatures.values())if(!t.declaredReturn){let n=L(t.returnType);n.kind==="Var"&&(n.instance=z)}for(let t of this.constraints)this.checkConstraint(t);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary,lambdaSigs:this.lambdaSigs,methodRefs:this.methodRefs,builtinValues:this.builtinValues,fieldCalls:this.fieldCalls}}registerSignature(t,n,s){let i=[];for(let c of t.typeParams){if(i.includes(c.name))throw f("E0323",`type parameter \`${c.name}\` is declared more than once`,c.pos,c.name.length);if(Le.has(c.name)||c.name==="List"||c.name==="Map"||c.name==="Set"||this.typeNames.has(c.name))throw f("E0323",`type parameter \`${c.name}\` has the same name as a type`,c.pos,c.name.length,"use a name like `T`");i.push(c.name)}let r=[],o=[];if(s){let c=this.resolveTypeExpr(s.type,i);r.push(c),o.push(s.name.name)}for(let c of t.params){if(o.includes(c.name.name))throw f("E0315",`parameter \`${c.name.name}\` is declared more than once`,c.name.pos,c.name.name.length,"give each parameter a different name");let u=this.resolveTypeExpr(c.type,i);if(u.kind==="Unit")throw f("E0301",`parameter \`${c.name.name}\` cannot have type \`Unit\``,c.type.pos,4,'Unit means "no value"; remove the parameter');r.push(u),o.push(c.name.name)}let e=t.returnType!==null,p=t.returnType?this.resolveTypeExpr(t.returnType,i):G(),d={name:n,typeParams:i,params:r,paramNames:o,returnType:p,declaredReturn:e,decl:t,nested:!1,captures:[],localNames:new Set(o)};return this.signatures.set(n,d),d}collectNested(t,n){let s=new Map;for(let i of t.stmts){if(i.kind!=="nested_fn")continue;let r=i.decl;if(r.receiver)throw f("E0320","a method must be declared at the top level",r.receiver.pos,r.receiver.name.name.length,"move the method out of the block, next to the struct");let o=r.name.name;if(s.has(o))throw f("E0311",`function \`${o}\` is declared more than once in this block`,r.name.pos,o.length,"nested function names must be unique in a block");let e=`${n}$${o}`,p=2;for(;this.signatures.has(e);)e=`${n}$${o}$${p}`,p+=1;if(se.has(o))throw f("E0316",`\`${o}\` is a built-in function and cannot be redefined`,r.name.pos,o.length,"choose another function name");r.name.name=e;let d=this.registerSignature(r,e,null);d.nested=!0,s.set(o,d)}this.blockFns.set(t,s);for(let i of t.stmts)this.collectNestedInStmt(i,n)}collectNestedInStmt(t,n){t.kind==="nested_fn"?this.collectNested(t.decl.body,t.decl.name.name):t.kind==="if"?(this.collectNested(t.then,n),t.else&&("stmts"in t.else?this.collectNested(t.else,n):this.collectNestedInStmt(t.else,n))):t.kind==="while"?this.collectNested(t.body,n):t.kind==="for"&&this.collectNested(t.body,n)}resolveTypeExpr(t,n){let s=t.name;if(s==="fn"){if(!t.fnReturn)throw f("E0323","function type needs a return type",t.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:t.args.map(o=>this.resolveTypeExpr(o,n)),ret:this.resolveTypeExpr(t.fnReturn,n)}}if(s==="tuple"){if(t.args.length<2)throw f("E0329","a tuple type needs at least two element types",t.pos,1,"write `(Int, String)`");let o=t.args.map(e=>this.resolveTypeExpr(e,n));for(let e=0;e<o.length;e++)if(L(o[e]).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",t.args[e].pos,4,'Unit means "no value"; remove the element');return Kt(o)}if(s==="__web__Node"){if(t.args.length>0)throw f("E0323","type `Node` does not take type arguments",t.pos,4);return Bt}let i=n.indexOf(s);if(i>=0){if(t.args.length>0)throw f("E0323",`type parameter \`${s}\` does not take type arguments`,t.pos,s.length);return ne(s,i)}if(Le.has(s)){if(t.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);return un(s)}if(s==="List"){if(t.args.length!==1)throw f("E0323","`List` needs one type argument",t.pos,4,"write `List<Int>`, `List<String>` and so on");return et(this.resolveTypeExpr(t.args[0],n))}if(s==="Result"||s==="Option"){let o=s==="Result"?2:1;if(t.args.length!==o)throw f("E0323",`\`${s}\` needs ${o} type argument${o===1?"":"s"}`,t.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return gt(s,t.args.map(e=>this.resolveTypeExpr(e,n)))}if(s==="Map"){if(t.args.length!==2)throw f("E0323","`Map` needs two type arguments",t.pos,3,"write `Map<String, Int>`");let o=this.resolveTypeExpr(t.args[0],n),e=this.resolveTypeExpr(t.args[1],n);return this.validateKeyType(o,t.args[0].pos,"Map"),Ht(o,e)}if(s==="Set"){if(t.args.length!==1)throw f("E0323","`Set` needs one type argument",t.pos,3,"write `Set<String>`");let o=this.resolveTypeExpr(t.args[0],n);return this.validateKeyType(o,t.args[0].pos,"Set"),qt(o)}if(t.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);let r=this.typeNames.get(s);if(r==="struct")return Ee(s);if(r==="enum")return gt(s);throw f("E0314",`unknown type \`${s}\``,t.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(t,n,s){let i=L(t);if(!(i.kind==="Error"||i.kind==="Var"||i.kind==="IntLit"||i.kind==="Param")&&!(i.kind==="Int"||i.kind==="Float"||i.kind==="String")){if(i.kind==="Struct"){if(this.collectingSignatures){this.pendingKeyChecks.push({t,pos:n,owner:s});return}this.validateStructKey(i.name,n,s);return}throw f("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${k(i)}\``,n,s.length,"use a `String`, `Int` or `Float` key type")}}checkPendingKeyTypes(){let t=this.pendingKeyChecks;this.pendingKeyChecks=[];for(let n of t)this.validateKeyType(n.t,n.pos,n.owner)}validateStructKey(t,n,s){let i=this.methods.get(t),r=s==="Map"?"a Map key":"a Set element",o=`declare \`fn (k: ${t}) hash() -> Int\` and \`fn (k: ${t}) eq(other: ${t}) -> Bool\``,e=`${s} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${t}\` (${r})`,p=i?.get("hash");if(!p)throw f("E0328",`${e}: missing method \`hash\``,n,t.length,o);if(p.params.length!==1||L(p.returnType).kind!=="Int")throw f("E0328",`${e}: method \`hash\` must have signature \`fn (k: ${t}) hash() -> Int\``,n,t.length,o);let d=i?.get("eq");if(!d)throw f("E0328",`${e}: missing method \`eq\``,n,t.length,o);let c=d.params.length===2?L(d.params[1]):null;if(d.params.length!==2||c?.kind!=="Struct"||c.name!==t||L(d.returnType).kind!=="Bool")throw f("E0328",`${e}: method \`eq\` must have signature \`fn (k: ${t}) eq(other: ${t}) -> Bool\``,n,t.length,o)}checkTypeCycles(){let t=new Map,n=i=>{let r=this.structs.get(i);if(r)return r.fields.map(e=>({type:e.type,pos:e.pos}));let o=this.enums.get(i);if(o){let e=[];for(let p of o.variants)for(let d of p.fields)e.push({type:d,pos:p.pos});return e}return[]},s=(i,r)=>{t.set(i,1);for(let o of n(i)){let e=L(o.type);if(e.kind==="Struct"||e.kind==="Enum"){let p=e.name,d=t.get(p);if(d===1)throw f("E0320",`type \`${p}\` contains itself by value`,r??o.pos,p.length,`use \`List<${p}>\` to make a recursive type`);d===void 0&&s(p,r??o.pos)}}t.set(i,2)};for(let i of this.typeNames.keys())t.get(i)===void 0&&s(i)}lookupField(t,n){let s=this.structs.get(t);if(!s)return null;let i=s.fields.find(r=>r.name===n);return i?i.type:null}fieldNames(t){let n=this.structs.get(t);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(t){let n=this.enums.get(t);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s)return s}return null}bind(t,n){this.scopes[this.scopes.length-1].set(t,n),this.ctx&&this.ctx.sig.localNames.add(t)}lookupCapture(t){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(t);if(s){let i=this.ctx.sig;return i.nested&&!i.captures.some(r=>r.name===t)&&i.captures.push({name:t,type:s.type}),s}}return null}propagateCaptures(){let t=!0;for(;t;){t=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,i]of n){let r=this.exprOwners.get(s);if(!(!r||!r.nested||r===i))for(let o of i.captures)r.localNames.has(o.name)||r.captures.some(e=>e.name===o.name)||(r.captures.push({name:o.name,type:o.type}),t=!0)}}}unify(t,n,s,i,r){let o=L(t),e=L(n);if(o===e)return o;if(o.kind==="Error"||e.kind==="Error")return pe;if(o.kind==="Var")return o.instance=e,e;if(e.kind==="Var")return e.instance=o,o;if((o.kind==="Int"||o.kind==="IntLit")&&(e.kind==="Int"||e.kind==="IntLit"))return R;if(o.kind==="Float"&&e.kind==="IntLit")return this.floatLits.add(e.expr),q;if(o.kind==="IntLit"&&e.kind==="Float")return this.floatLits.add(o.expr),q;if(o.kind==="Struct"&&e.kind==="Struct"&&o.name===e.name)return o;if(o.kind==="Enum"&&e.kind==="Enum"&&o.name===e.name){if(o.args.length===0)return o;if(o.args.length!==e.args.length)throw f("E0301",`type mismatch: expected \`${k(o)}\`, found \`${k(e)}\``,s,r,i);let p=o.args.map((d,c)=>this.unify(d,e.args[c],s,i,r));return gt(o.name,p)}if(o.kind==="Param"&&e.kind==="Param"&&o.name===e.name&&o.index===e.index)return o;if(o.kind==="List"&&e.kind==="List"){let p=this.unify(o.elem,e.elem,s,i,r);return et(p)}if(o.kind==="Map"&&e.kind==="Map"){let p=this.unify(o.key,e.key,s,i,r),d=this.unify(o.value,e.value,s,i,r);return Ht(p,d)}if(o.kind==="Set"&&e.kind==="Set"){let p=this.unify(o.elem,e.elem,s,i,r);return qt(p)}if(o.kind==="Tuple"&&e.kind==="Tuple"){if(o.elems.length!==e.elems.length)throw f("E0301",`type mismatch: expected \`${k(o)}\`, found \`${k(e)}\``,s,r,i);let p=o.elems.map((d,c)=>this.unify(d,e.elems[c],s,i,r));return Kt(p)}if(o.kind==="Fn"&&e.kind==="Fn"&&o.params.length===e.params.length){for(let p=0;p<o.params.length;p++)this.unify(o.params[p],e.params[p],s,i,r);return this.unify(o.ret,e.ret,s,i,r),o}throw f("E0301",`type mismatch: expected \`${k(o)}\`, found \`${k(e)}\``,s,r,i)}checkBlock(t){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(t)??new Map);for(let n of t.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(t,n){if(this.lookupCapture(t))throw f("E0318",`captured variable \`${t}\` is read-only inside a nested function`,n,t.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(t,n,s){if(se.has(t))throw f("E0316",`\`${t}\` is a built-in function and cannot be used as ${s}`,n,t.length,"choose another name")}bindPattern(t,n,s,i,r="a variable name"){if(t.kind==="wildcard")return;if(t.kind==="name"){let e=t.name.name;if(this.checkNoBuiltinName(e,t.name.pos,r),i.has(e))throw f("E0315",`binding \`${e}\` is given more than once`,t.name.pos,e.length,"give each tuple slot a different name");i.add(e),this.bind(e,{type:n,mutable:s});return}let o=L(n);if(o.kind==="Error"){for(let e of t.elems)this.bindPattern(e,pe,s,i,r);return}if(o.kind==="Var")throw f("E0329","cannot destructure a value whose type is not known yet",t.pos,1,"add a type annotation, for example `let (a, b): (Int, String) = value`");if(o.kind==="Param")throw f("E0329",`cannot destructure the type parameter \`${o.name}\` with a tuple pattern`,t.pos,1,"a generic function body cannot destructure a type parameter");if(o.kind!=="Tuple")throw f("E0329",`cannot destructure \`${k(o)}\` with a tuple pattern`,t.pos,1,"a tuple pattern needs a tuple value; bind it with a plain name instead");if(o.elems.length!==t.elems.length)throw f("E0329",`tuple pattern has ${t.elems.length} slot${t.elems.length===1?"":"s"}, but \`${k(o)}\` has ${o.elems.length}`,t.pos,1,`write a pattern with ${o.elems.length} slot${o.elems.length===1?"":"s"}, using \`_\` to ignore a slot`);for(let e=0;e<t.elems.length;e++)this.bindPattern(t.elems[e],o.elems[e],s,i,r)}checkStmt(t){switch(t.kind){case"let":case"var":{let n=t.pattern,s=n.kind==="name"?n.name:null;s&&this.checkNoBuiltinName(s.name,s.pos,"a variable name");let i=t.type?this.resolveTypeExpr(t.type,this.ctx.sig.typeParams):null;if(i&&L(i).kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,t.type.pos,4,'Unit means "no value"; remove the annotation'):f("E0301","a bound pattern cannot have type `Unit`",t.type.pos,4,'Unit means "no value"; remove the annotation');let r=this.checkExpr(t.init,i??void 0),o;if(i)o=this.unify(i,r,t.init.pos,`the annotation says \`${k(i)}\`, but the value is \`${k(r)}\``);else{o=r;let e=L(o);if(n.kind!=="wildcard"&&e.kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,s.pos,s.name.length,'Unit means "no value"; remove the binding or use the expression directly'):f("E0301","this value cannot be bound: it has type `Unit`",t.init.pos,1,'Unit means "no value"; remove the binding or use the expression directly');e.kind==="IntLit"&&(o=R),s&&L(o).kind==="Var"&&this.constraints.push({kind:"varUnit",name:s.name,type:o,pos:s.pos})}n.kind==="name"?this.bind(n.name.name,{type:o,mutable:t.kind==="var",staticShape:this.staticShapeOf(t.init),intList:this.staticShapeList(t.init)}):n.kind==="tuple"&&this.bindPattern(n,o,t.kind==="var",new Set);return}case"assign":{let n=t.target;if(n.kind==="field"){this.checkFieldAssign(n,t.value);return}if(n.kind!=="ident")throw f("E0306","this assignment target is not supported",t.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),f("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw f("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let i=this.checkExpr(t.value,s.type);this.unify(s.type,i,t.value.pos,`\`${n.name}\` has type \`${k(s.type)}\``),s.staticShape=this.staticShapeOf(t.value),s.intList=this.staticShapeList(t.value);return}case"if":this.checkIf(t);return;case"while":this.checkCond(t.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(t.iterable),s=L(n);if(s.kind!=="List"){let i=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw f("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${k(n)}\``,t.iterable.pos,1,i)}this.scopes.push(new Map),this.bindPattern(t.pattern,s.elem,!1,new Set,"a loop variable name"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(t.value===null)this.unify(n,z,t.pos,this.returnHelp());else{let s=this.checkExpr(t.value,n);this.unify(n,s,t.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw f("E0310","`break` is only allowed inside a loop",t.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw f("E0310","`continue` is only allowed inside a loop",t.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(t.decl.name.name),s=this.ctx,i=this.scopes,r=this.captureScopes;this.captureScopes=r?[...r,...i]:[...i],this.scopes=[new Map];for(let o=0;o<t.decl.params.length;o++)this.scopes[0].set(n.paramNames[o],{type:n.params[o],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(t.decl.body),this.ctx=s,this.scopes=i,this.captureScopes=r,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(t.expr);return}}checkFieldAssign(t,n){if(t.base.kind!=="ident")throw f("E0306","a field can only be assigned on a variable",t.pos,1,"copy the value to a `var` first");let s=t.base.name,i=this.lookup(s);if(!i)throw this.capturedWrite(s,t.base.pos),f("E0302",`cannot find variable \`${s}\``,t.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(t.base,i.type),!i.mutable)throw f("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,t.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let r=L(i.type),o=t.field.name;if(r.kind==="Struct"){let e=this.lookupField(r.name,o);if(!e)throw f("E0320",`struct \`${r.name}\` has no field \`${o}\``,t.field.pos,o.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`);let p=this.checkExpr(n,e);this.unify(e,p,n.pos,`field \`${o}\` has type \`${k(e)}\``),this.exprTypes.set(t,e);return}if(r.kind==="Var"){let e=this.checkExpr(n),p=G();this.exprTypes.set(t,p),this.constraints.push({kind:"fieldAssign",base:i.type,field:o,result:p,value:e,pos:t.field.pos});return}throw f("E0320",`cannot assign to a field of \`${s}\`: \`${k(r)}\` is not a struct`,t.field.pos,o.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${k(this.ctx.sig.returnType)}\``:void 0}checkIf(t){this.checkCond(t.cond,"if"),this.checkBlock(t.then),t.else&&("stmts"in t.else?this.checkBlock(t.else):this.checkIf(t.else))}checkCond(t,n){let s=this.checkExpr(t,U);this.unify(U,s,t.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${k(s)}\``)}checkExpr(t,n){let s=this.checkExprInner(t,n);return this.exprTypes.set(t,s),s}checkExprInner(t,n){switch(t.kind){case"int":return{kind:"IntLit",expr:t};case"float":return q;case"bool":return U;case"string":return V;case"ident":{let s=this.lookup(t.name);if(s)return s.staticShape&&this.tensorShapes.set(t,s.staticShape),s.type;let i=this.lookupCapture(t.name);if(i)return i.staticShape&&this.tensorShapes.set(t,i.staticShape),i.type;let r=this.lookupFn(t.name)??this.signatures.get(t.name);if(r){if(r.typeParams.length>0)throw f("E0326",`generic function \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(t,r),this.ctx&&this.exprOwners.set(t,this.ctx.sig),{kind:"Fn",params:r.params.slice(),ret:r.returnType}}if(se.has(t.name))return this.checkBuiltinValue(t,n);throw f("E0302",`cannot find value \`${t.name}\` in this scope`,t.pos,t.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(t,n);case"method_call":return this.checkMethodCall(t);case"unary":{let s=this.checkExpr(t.operand,t.op==="-"?n&&L(n).kind==="Float"?q:void 0:U);if(t.op==="!")return this.unify(U,s,t.operand.pos,`\`!\` needs a \`Bool\`, found \`${k(s)}\``),U;let i=L(s);if(i.kind==="IntLit")return i;if(i.kind==="Int"||i.kind==="Float"||i.kind==="Var"||i.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:t.pos}),s;throw f("E0307",`unary \`-\` is not defined for \`${k(s)}\``,t.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(t,n);case"struct_lit":return this.checkStructLit(t);case"field":return this.checkField(t,n);case"tuple":{let s=[];for(let r of t.elems){let o=this.checkExpr(r,(n&&L(n).kind==="Tuple",void 0));if(L(o).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",r.pos,1,'Unit means "no value"; remove the element');s.push(o)}let i=Kt(s);if(n!==void 0){let r=L(n);if(r.kind==="Tuple"&&r.elems.length===t.elems.length){for(let o=0;o<t.elems.length;o++)this.unify(r.elems[o],s[o],t.elems[o].pos,`tuple element ${o+1} has type \`${k(r.elems[o])}\``);return r}}return i}case"fn_expr":return this.checkFnExpr(t);case"variant":return this.checkVariant(t,n);case"match":return this.checkMatch(t);case"try":return this.checkTry(t);case"list":return this.checkList(t,n);case"index":return this.checkIndex(t);case"if_expr":{this.checkCond(t.cond,"if");let s=this.checkExpr(t.thenExpr,n),i=this.checkExpr(t.elseExpr,n??s);return this.unify(s,i,t.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${k(L(s))}\` and the else branch is \`${k(L(i))}\``)}case"interp":{for(let s of t.parts){if(typeof s=="string")continue;let i=this.checkExpr(s),r=L(i);if(r.kind==="Param")throw f("E0324",`cannot put the type parameter \`${r.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(r.kind!=="Int"&&r.kind!=="IntLit"&&r.kind!=="Float"&&r.kind!=="Bool"&&r.kind!=="String"&&r.kind!=="Var"&&r.kind!=="Error"&&!(r.kind==="Tuple"&&this.isPrintableTuple(r)))throw f("E0324",`cannot put \`${k(r)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first")}return V}}}isPrintableTuple(t){return t.elems.every(n=>{let s=L(n);return s.kind==="Int"||s.kind==="IntLit"||s.kind==="Float"||s.kind==="Bool"||s.kind==="String"||s.kind==="Var"||s.kind==="Error"?!0:s.kind==="Tuple"?this.isPrintableTuple(s):!1})}checkFnExpr(t){if(this.ctx&&this.ctx.sig.typeParams.length>0)throw f("E0326","anonymous functions inside generic functions are not supported yet",t.pos,2,"move the anonymous function to a non-generic function, or use a named function");let n=`__vel_lambda_${this.lambdaCount++}`;for(;this.signatures.has(n);)n=`__vel_lambda_${this.lambdaCount++}`;if(t.returnType!==null&&t.body.stmts.length>0){let p=t.body.stmts[t.body.stmts.length-1];p.kind==="expr_stmt"&&(t.body.stmts[t.body.stmts.length-1]={kind:"return",value:p.expr,pos:p.pos})}let s={kind:"fn",name:{name:n,pos:t.pos,endCol:t.endCol},receiver:null,typeParams:[],params:t.params,returnType:t.returnType,body:t.body,pos:t.pos},i=this.registerSignature(s,n,null);i.nested=!0,this.lambdaSigs.set(t,i),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let r=this.ctx,o=this.scopes,e=this.captureScopes;this.captureScopes=e?[...e,...o]:[...o],this.scopes=[new Map];for(let p=0;p<i.params.length;p++)this.scopes[0].set(i.paramNames[p],{type:i.params[p],mutable:!1});return this.ctx={sig:i,loopDepth:0},this.checkBlock(t.body),this.ctx=r,this.scopes=o,this.captureScopes=e,this.constraints.push({kind:"returnPath",sig:i}),{kind:"Fn",params:i.params.slice(),ret:i.returnType}}checkBuiltinValue(t,n){let s=n?L(n):null;if(!s||s.kind!=="Fn")throw f("E0304",`built-in \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,`call it, for example \`${t.name}(x)\`, or pass it where a function type is expected`);let i=new Map,r=[];for(let p=0;p<s.params.length;p++){let d=`__vel_bp_${p}`;i.set(d,{type:s.params[p],mutable:!1}),r.push({kind:"ident",name:d,pos:t.pos,endCol:t.endCol})}let o={kind:"call",callee:t.name,args:r,pos:t.pos,calleePos:t.pos,calleeEndCol:t.endCol};this.scopes.push(i);let e;try{e=this.checkBuiltin(o,s.ret)}finally{this.scopes.pop()}return this.unify(s.ret,e,t.pos,`built-in \`${t.name}\` used as a value returns \`${k(e)}\`, but the expected function returns \`${k(s.ret)}\``),this.builtinValues.set(t,s),s}lookupFn(t){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(t);if(s)return s}return null}checkStructLit(t){let n=t.structName,s=this.typeNames.get(n);if(s===void 0)throw f("E0320",`cannot find struct \`${n}\``,t.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw f("E0320",`\`${n}\` is an enum, not a struct`,t.namePos,n.length,`create a value with \`${n}::Variant\``);let i=this.structs.get(n),r=new Set,o=new Map;for(let e of t.fields){let p=e.name.name;if(r.has(p))throw f("E0320",`field \`${p}\` is given more than once`,e.name.pos,p.length,"give each field one value");r.add(p);let d=this.lookupField(n,p);if(d===null)throw f("E0320",`struct \`${n}\` has no field \`${p}\``,e.name.pos,p.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let c=this.checkExpr(e.value,d);this.unify(d,c,e.value.pos,`field \`${p}\` has type \`${k(d)}\``),o.set(p,e.value)}for(let e of i.fields)if(!r.has(e.name))throw f("E0320",`struct literal for \`${n}\` is missing field \`${e.name}\``,t.namePos,n.length,`add \`${e.name}: ...\`, or check the field name`);return Ee(n)}checkField(t,n){let s=this.checkExpr(t.base),i=L(s),r=t.field.name;if(/^[0-9]+$/.test(r)){let o=Number(r);if(i.kind==="Tuple"){if(o>=i.elems.length)throw f("E0329",`tuple \`${k(i)}\` has ${i.elems.length} fields, so .${o} is out of range`,t.field.pos,r.length,`use .0 to .${i.elems.length-1}`);return i.elems[o]}if(i.kind==="Error")return pe;throw i.kind==="Var"?f("E0329",`cannot access .${o} because the type of the value is not known yet`,t.field.pos,r.length,"add a type annotation to the variable"):i.kind==="Param"?f("E0329",`cannot access .${o} on the type parameter \`${i.name}\``,t.field.pos,r.length,"a generic function body cannot use tuple fields of a type parameter"):f("E0320",`cannot access field .${o} on a value of type \`${k(i)}\``,t.field.pos,r.length,"numeric field access works on tuples only")}if(i.kind==="Struct"){let o=this.lookupField(i.name,r);if(o===null){let e=this.methods.get(i.name)?.get(r);if(e)return this.methodRefs.set(t,e),{kind:"Fn",params:e.params.slice(1),ret:e.returnType};throw f("E0320",`struct \`${i.name}\` has no field \`${r}\``,t.field.pos,r.length,`fields of \`${i.name}\`: ${this.fieldNames(i.name)}`)}return o}if(i.kind==="Var"){let o=G();return this.constraints.push({kind:"fieldRead",base:s,field:r,result:o,pos:t.field.pos}),o}throw i.kind==="Param"?f("E0320",`cannot access a field on the type parameter \`${i.name}\``,t.field.pos,r.length,"a generic function body cannot use fields of a type parameter"):f("E0320",`cannot access field \`${r}\` on a value of type \`${k(i)}\``,t.field.pos,r.length,"field access works on structs only")}checkVariant(t,n){let s=t.enumName;if(s==="Map"||s==="Set"){if(t.variant.name!=="new")throw f("E0321",`\`${s}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(t.args.length!==0)throw f("E0321",`\`${s}::new\` takes no arguments`,t.pos,s.length,`write \`${s}::new()\``);let u=s==="Map"?Ht(G(),G()):qt(G());n!==void 0&&this.unify(n,u,t.pos,`the expected type is \`${k(L(n))}\``,s.length);let g=L(u);return g.kind==="Map"&&this.validateKeyType(g.key,t.pos,"Map"),g.kind==="Set"&&this.validateKeyType(g.elem,t.pos,"Set"),u}let i=this.typeNames.get(s);if(i===void 0)throw f("E0321",`cannot find enum \`${s}\``,t.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(i==="struct")throw f("E0321",`\`${s}\` is a struct, not an enum`,t.enumPos,s.length,`create a value with \`${s} { ... }\``);let r=this.enums.get(s),o=r.variants.find(u=>u.name===t.variant.name);if(!o)throw f("E0321",`enum \`${s}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(t.args.length!==o.fields.length){let u=o.fields.length;throw f("E0321",`variant \`${s}::${o.name}\` takes ${u} ${u===1?"value":"values"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,u===0?`write \`${s}::${o.name}\` without parentheses`:void 0)}let e=r.typeParams??[],p=e.map(()=>G()),d=gt(s,p);n!==void 0&&this.unify(n,d,t.pos,`the expected type is \`${k(L(n))}\``,s.length);let c=new Map;e.forEach((u,g)=>c.set(u,p[g]));for(let u=0;u<t.args.length;u++){let g=t.args[u],x=X(o.fields[u],c),T=this.checkExpr(g,x);this.unify(x,T,g.pos,`value ${u+1} of \`${s}::${o.name}\` has type \`${k(x)}\``)}return d}specializeEnum(t){let n=this.enums.get(t.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((i,r)=>s.set(i,t.args[r]??G())),{name:t.name,variants:n.variants.map(i=>({name:i.name,fields:i.fields.map(r=>X(r,s)),pos:i.pos}))}}checkMatch(t){let n=this.checkExpr(t.scrutinee),s=L(n);if(s.kind==="Var")throw f("E0322","cannot match on a value whose type is not known yet",t.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw f("E0322",`cannot match on the type parameter \`${s.name}\``,t.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw f("E0322",`\`match\` needs an enum value, found \`${k(s)}\``,t.scrutinee.pos,1,"match works on enum values only");let i=this.specializeEnum(s);if(t.arms.length===0)throw f("E0322","`match` needs at least one arm",t.pos,5);let r=new Set,o=G();for(let p of t.arms)this.checkArm(p,s.name,i,r,o);let e=i.variants.filter(p=>!r.has(p.name));if(e.length>0){let p=k(s),d=e.map(c=>`\`${p}::${c.name}\``).join(", ");throw f("E0322",`\`match\` does not cover ${d}`,t.pos,5,`add ${e.length===1?"an arm":"arms"} for ${d}`)}return o}checkTry(t){let n=L(this.checkExpr(t.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw f("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",t.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,i=L(s.returnType),r=k(n),o=n.name==="Result"?`Result<..., ${k(n.args[1])}>`:"Option<...>";if(i.kind!=="Enum"||i.name!==n.name||i.args.length===0){let e=k(s.returnType),p;throw i.kind==="Var"&&!s.declaredReturn?p=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${o}\``:`declare the return type of \`${s.name}\` as \`-> ${o}\`, or handle the error with \`match\``:n.name==="Result"&&i.kind==="Enum"&&i.name==="Option"?p=`change the return type of \`${s.name}\` to \`${o}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&i.kind==="Enum"&&i.name==="Result"?p=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${o}\``:p=`change the return type of \`${s.name}\` to \`${o}\`, or handle the error with \`match\``,f("E0327",`\`?\` on \`${r}\` cannot return from function \`${s.name}\`, which returns \`${e}\``,t.pos,1,p)}return n.name==="Result"&&this.unify(i.args[1],n.args[1],t.pos,`\`?\` returns the error from \`${r}\`; the error type must match the return type \`${k(i)}\``,1),L(n.args[0]??G())}checkArm(t,n,s,i,r){let o=t.pattern;if(o.enumName.name!==n)throw this.typeNames.get(o.enumName.name)===void 0?f("E0322",`cannot find enum \`${o.enumName.name}\``,o.enumName.pos,o.enumName.name.length):f("E0322",`pattern \`${o.enumName.name}::${o.variant.name}\` does not match an enum of type \`${n}\``,o.pos,o.enumName.name.length,`use \`${n}::...\` here`);let e=s.variants.find(d=>d.name===o.variant.name);if(!e)throw f("E0322",`enum \`${n}\` has no variant \`${o.variant.name}\``,o.variant.pos,o.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(i.has(e.name))throw f("E0322",`variant \`${n}::${e.name}\` is already covered by an earlier arm`,o.pos,n.length);if(i.add(e.name),o.bindings.length!==e.fields.length){let d=e.fields.length;throw f("E0322",`pattern \`${n}::${e.name}\` needs ${d} ${d===1?"binding":"bindings"}, but ${o.bindings.length} ${o.bindings.length===1?"was":"were"} given`,o.pos,n.length,d===0?`write \`${n}::${e.name}\` without parentheses`:`write \`${n}::${e.name}(${e.fields.map((c,u)=>`x${u+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let d=0;d<o.bindings.length;d++){let c=o.bindings[d];if(this.checkNoBuiltinName(c.name,c.pos,"a binding name"),o.bindings.slice(0,d).some(u=>u.name===c.name))throw f("E0315",`binding \`${c.name}\` is given more than once`,c.pos,c.name.length,"give each binding a different name");this.bind(c.name,{type:e.fields[d],mutable:!1})}let p=this.checkExpr(t.body,L(r).kind==="Var"?void 0:r);this.scopes.pop(),this.unify(r,p,t.body.pos,"all arms of a `match` must have the same type")}checkList(t,n){let s=n?L(n):null;if(s&&s.kind==="List"){let o=s.elem,e=L(o);for(let p=0;p<t.elems.length;p++){let d=t.elems[p],c=this.checkExpr(d,e.kind==="Var"||e.kind==="IntLit"?o:e);e=this.unify(o,c,d.pos,"all list elements must have the same type")}return et(e)}if(t.elems.length===0)throw f("E0323","cannot infer the type of an empty list",t.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let i=t.elems[0],r=this.checkExpr(i);for(let o=1;o<t.elems.length;o++){let e=t.elems[o],p=this.checkExpr(e);r=this.unify(r,p,e.pos,"all list elements must have the same type")}return et(r)}checkIndex(t){let n=this.checkExpr(t.base),s=this.checkExpr(t.index,R);this.unify(R,s,t.index.pos,`a list index must be \`Int\`, found \`${k(s)}\``);let i=L(n);if(i.kind==="List")return i.elem;if(i.kind==="Var"){let r=G();return this.constraints.push({kind:"indexRead",base:n,result:r,pos:t.index.pos}),r}throw i.kind==="Param"?f("E0323",`cannot index into a value of the type parameter \`${i.name}\``,t.base.pos,1,"indexing works on `List` values only"):f("E0323",`only a \`List\` can be indexed, found \`${k(i)}\``,t.base.pos,1,"indexing works on `List` values only")}expectArgs(t,n){if(t.args.length!==n)throw f("E0303",t.args.length===0?`\`${t.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${t.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${t.args.length} were given`,t.pos,t.callee.length)}methodNames(t){let n=this.methods.get(t);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(t){let n=this.checkExpr(t.base),s=L(n),i=t.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let e=k(s);if(i==="unwrap"||i==="expect"){let p=i==="unwrap"?0:1;if(t.args.length!==p)throw f("E0303",`method \`${e}.${i}\` takes ${p} ${p===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,i==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message');if(i==="expect"){let d=t.args[0],c=this.checkExpr(d,V);this.unify(V,c,d.pos,"the message of `expect` has type `String`")}return s.args[0]??G()}throw f("E0320",`\`${e}\` has no method \`${i}\``,t.method.pos,i.length,"use `unwrap()`, `expect(message)`, or `match` on Result and Option values")}if(s.kind==="List"&&(i==="map"||i==="filter"||i==="fold"))return this.checkListMethod(t,s);if(s.kind==="Map")return this.checkMapMethod(t,s);if(s.kind==="Set")return this.checkSetMethod(t,s);if(s.kind==="Var")throw f("E0320",`cannot call method \`${i}\` because the receiver type is not known yet`,t.method.pos,i.length,"add a type annotation to the variable");if(s.kind==="Param")throw f("E0320",`cannot call method \`${i}\` on the type parameter \`${s.name}\``,t.method.pos,i.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw f("E0320",`cannot call method \`${i}\` on a value of type \`${k(n)}\``,t.method.pos,i.length,"methods work on structs only");let r=this.methods.get(s.name)?.get(i);if(!r){let e=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`,p=this.lookupField(s.name,i);if(p!==null){let d=L(p);if(d.kind==="Fn"){if(t.args.length!==d.params.length)throw f("E0303",`this function field takes ${d.params.length} argument${d.params.length===1?"":"s"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,`the field type is \`${k(p)}\``);for(let c=0;c<t.args.length;c++){let u=t.args[c],g=this.checkExpr(u,d.params[c]);this.unify(d.params[c],g,u.pos,`argument ${c+1} of function field \`${i}\` has type \`${k(d.params[c])}\``)}return this.fieldCalls.set(t,p),this.ctx&&this.exprOwners.set(t,this.ctx.sig),d.ret}throw f("E0320",`struct \`${s.name}\` has no method \`${i}\``,t.method.pos,i.length,`\`${i}\` is a field of type \`${k(p)}\`; call it with value.${i}() only when that type is a function`)}throw f("E0320",`struct \`${s.name}\` has no method \`${i}\``,t.method.pos,i.length,e)}this.methodCalls.set(t,r),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let o=r.params.length-1;if(t.args.length!==o)throw f("E0303",`method \`${s.name}.${i}\` takes ${o} ${o===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,`the signature is \`${i}(${r.params.slice(1).map(k).join(", ")}) -> ${k(r.returnType)}\``);for(let e=0;e<t.args.length;e++){let p=t.args[e],d=r.params[e+1],c=this.checkExpr(p,d);this.unify(d,c,p.pos,`argument ${e+1} of method \`${i}\` has type \`${k(d)}\``)}return r.returnType}checkListMethod(t,n){let s=t.method.name,i=n.elem;if(s==="map"||s==="filter"){if(t.args.length!==1)throw f("E0303",`method \`List.${s}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,`call it as \`list.${s}(function)\``);let c=s==="map"?G():U,u={kind:"Fn",params:[i],ret:c},g=t.args[0],x=this.checkExpr(g,u);return this.unify(u,x,g.pos,s==="map"?`\`List.map\` needs a function from \`${k(i)}\` to a result type`:`\`List.filter\` needs a function \`fn(${k(i)}) -> Bool\``),s==="map"?et(c):et(i)}if(t.args.length!==2)throw f("E0303",`method \`List.fold\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,"call it as `list.fold(initial, function)`");let r=t.args[0],o=t.args[1],e=this.checkExpr(r),p={kind:"Fn",params:[e,i],ret:e},d=this.checkExpr(o,p);return this.unify(p,d,o.pos,`\`List.fold\` needs a function \`fn(${k(e)}, ${k(i)}) -> ${k(e)}\``),e}checkWebCallback(t,n,s,i){let r=this.checkExpr(t),o=L(r),e=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(o.kind!=="Fn")throw f("E0301",`the ${i} callback of \`${s}\` must be \`${e}\`, found \`${k(r)}\``,t.pos,void 0,"pass a named function or a nested function with that signature");let p=o.params.length===n.length;if(p){for(let c=0;c<n.length;c++)if(L(o.params[c]).kind!==n[c]){p=!1;break}}let d=L(o.ret).kind;if(p&&d==="Var"&&(L(o.ret).instance=z),!(p&&(d==="Unit"||d==="Var")))throw f("E0301",`the ${i} callback of \`${s}\` must be \`${e}\`, found \`${k(r)}\``,t.pos,void 0,`the expected type is \`${e}\``)}checkMapMethod(t,n){let s=t.method.name,i=n.key,r=n.value,o=()=>gt("Option",[r]),p={insert:{args:[i,r],ret:()=>z},get:{args:[i],ret:o},get_or:{args:[i,r],ret:()=>r},remove:{args:[i],ret:o},contains:{args:[i],ret:()=>U},length:{args:[],ret:()=>R},is_empty:{args:[],ret:()=>U},clear:{args:[],ret:()=>z},keys:{args:[],ret:()=>et(i)},values:{args:[],ret:()=>et(r)}}[s];if(!p)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,t.method.pos,s.length,"methods of Map: insert, get, get_or, remove, contains, length, is_empty, clear, keys, values");if(t.args.length!==p.args.length){let d=p.args.length;throw f("E0303",`method \`Map.${s}\` takes ${d} ${d===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length)}for(let d=0;d<t.args.length;d++){let c=t.args[d],u=p.args[d],g=this.checkExpr(c,u);this.unify(u,g,c.pos,`argument ${d+1} of \`Map.${s}\` has type \`${k(u)}\``)}return this.validateKeyType(i,t.method.pos,"Map"),p.ret()}checkSetMethod(t,n){let s=t.method.name,i=n.elem,o={add:{args:[i],ret:()=>z},remove:{args:[i],ret:()=>U},contains:{args:[i],ret:()=>U},length:{args:[],ret:()=>R},clear:{args:[],ret:()=>z},to_list:{args:[],ret:()=>et(i)}}[s];if(!o)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,t.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(t.args.length!==o.args.length){let e=o.args.length;throw f("E0303",`method \`Set.${s}\` takes ${e} ${e===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length)}for(let e=0;e<t.args.length;e++){let p=t.args[e],d=o.args[e],c=this.checkExpr(p,d);this.unify(d,c,p.pos,`argument ${e+1} of \`Set.${s}\` has type \`${k(d)}\``)}return this.validateKeyType(i,t.method.pos,"Set"),o.ret()}checkCall(t,n){if(t.calleeExpr){let o=L(this.checkExpr(t.calleeExpr));if(o.kind!=="Fn")throw f("E0301",`this value of type \`${k(o)}\` is not a function and cannot be called`,t.calleeExpr.pos,void 0,"call a value whose type is `fn(...) -> T`");let e=o;if(t.args.length!==e.params.length)throw f("E0303",`this function takes ${e.params.length} argument${e.params.length===1?"":"s"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,void 0,`the function type is \`${k(o)}\``);for(let p=0;p<t.args.length;p++){let d=this.checkExpr(t.args[p],e.params[p]);this.unify(e.params[p],d,t.args[p].pos,`argument ${p+1} of this function call has type \`${k(e.params[p])}\``)}return e.ret}if(se.has(t.callee))return this.checkBuiltin(t,n);let s=bn(t.callee);if(s==="on"){let o="web::on";if(t.args.length!==3)throw f("E0303",`\`${o}\` takes 3 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,o.length,"the signature is `web::on(node, event, handler)`");let e=t.args[0],p=t.args[1],d=t.args[2];this.unify(Bt,this.checkExpr(e,Bt),e.pos,"argument 1 of `web::on` has type `Node`"),this.unify(V,this.checkExpr(p,V),p.pos,"argument 2 of `web::on` has type `String`");let c=this.checkExpr(d),u=L(c);if(u.kind==="String")return this.webCalls.set(t,"on"),z;if(u.kind==="Fn"){let g=u.params.length===0||u.params.length===1&&L(u.params[0]).kind==="Node",x=L(u.ret).kind;if(g&&x==="Var"&&(L(u.ret).instance=z),g&&(x==="Unit"||x==="Var"))return this.webCalls.set(t,"on_closure"),z;throw f("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${k(c)}\``,d.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(V,c,d.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(t,"on"),z}if(s==="fetch"){let o="web::fetch";if(t.args.length<3||t.args.length>4)throw f("E0303",`\`${o}\` takes 3 or 4 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,o.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let e=t.args[0];if(this.unify(V,this.checkExpr(e,V),e.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(t.args[1],["String"],o,"on_done"),this.checkWebCallback(t.args[2],["String"],o,"on_error"),t.args.length===4){let p=t.args[3];this.unify(R,this.checkExpr(p,R),p.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(t,"fetch"),z}if(s==="set_timeout"||s==="set_interval"){let o=`web::${s}`;if(t.args.length!==2)throw f("E0303",`\`${o}\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,o.length,`the signature is \`${o}(delay_ms, callback) -> Int\``);let e=t.args[0];return this.unify(R,this.checkExpr(e,R),e.pos,`argument 1 of \`${o}\` has type \`Int\``),this.checkWebCallback(t.args[1],[],o,"timer"),this.webCalls.set(t,s),R}if(s==="clear_timeout"||s==="clear_interval"){let o=`web::${s}`;if(t.args.length!==1)throw f("E0303",`\`${o}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,o.length,`the signature is \`${o}(id) -> Unit\``);let e=t.args[0];return this.unify(R,this.checkExpr(e,R),e.pos,`argument 1 of \`${o}\` has type \`Int\``),this.webCalls.set(t,s),z}if(s!==null){let o=Lt[s],e=`web::${s}`;if(t.args.length!==o.params.length){let p=o.params.length;throw f("E0303",`\`${e}\` takes ${p} ${p===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(${o.params.join(", ")}) -> ${o.ret}\``)}for(let p=0;p<t.args.length;p++){let d=t.args[p],c=o.params[p],u=c==="Node"?Bt:c==="String"?V:c==="Int"?R:c==="Bool"?U:z,g=this.checkExpr(d,u);this.unify(u,g,d.pos,`argument ${p+1} of \`${e}\` has type \`${c}\``)}return this.webCalls.set(t,s),o.ret==="Node"?Bt:o.ret==="String"?V:o.ret==="Int"?R:o.ret==="Bool"?U:z}let i=mn(t.callee);if(i!==null){let o=Wt[i],e=`io::${i}`;if(t.args.length!==o.params.length){let d=o.params.length;throw f("E0303",`\`${e}\` takes ${d} ${d===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(${o.params.join(", ")}) -> ${o.ret}\``)}let p=d=>d==="String"?V:d==="Int"?R:d==="Bool"?U:d==="Unit"?z:d==="Result<String, String>"?gt("Result",[V,V]):d==="Result<Bool, String>"?gt("Result",[U,V]):et(V);for(let d=0;d<t.args.length;d++){let c=t.args[d],u=o.params[d],g=p(u),x=this.checkExpr(c,g);this.unify(g,x,c.pos,`argument ${d+1} of \`${e}\` has type \`${u}\``)}return this.ioCalls.set(t,i),p(o.ret)}let r=this.lookupFn(t.callee)??this.signatures.get(t.callee);if(!r){let o=this.lookup(t.callee)??this.lookupCapture(t.callee);if(o){let e=L(o.type);if(e.kind!=="Fn")throw f("E0304",`\`${t.callee}\` is not a function`,t.calleePos,t.callee.length,`\`${t.callee}\` is a variable of type \`${k(o.type)}\``);if(t.args.length!==e.params.length){let p=e.params.length;throw f("E0303",`function value \`${t.callee}\` takes ${p} ${p===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the type is \`${k(e)}\``)}this.valueCalls.set(t,o.type),this.ctx&&this.exprOwners.set(t,this.ctx.sig);for(let p=0;p<t.args.length;p++){let d=t.args[p],c=e.params[p],u=this.checkExpr(d,c);this.unify(c,u,d.pos,`argument ${p+1} of \`${t.callee}\` has type \`${k(c)}\``)}return e.ret}throw f("E0302",`cannot find function \`${t.callee}\``,t.calleePos,t.callee.length,`declare it with \`fn ${t.callee}(...) { ... }\``)}if(this.callTargets.set(t,r),this.ctx&&this.exprOwners.set(t,this.ctx.sig),t.args.length!==r.params.length){let o=r.params.length,e=`${r.name}${r.typeParams.length?`<${r.typeParams.join(", ")}>`:""}(${r.params.map(k).join(", ")})`;throw f("E0303",`function \`${r.name}\` takes ${o} ${o===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the signature is \`${e}\``)}if(r.typeParams.length>0){let o=new Map;for(let p of r.typeParams)o.set(p,G());for(let p=0;p<t.args.length;p++){let d=t.args[p],c=X(r.params[p],o),u=this.checkExpr(d,c);this.unify(c,u,d.pos,`argument ${p+1} of \`${r.name}\` has type \`${k(c)}\``)}for(let p of r.typeParams){let d=o.get(p);if(L(d).kind==="Var")throw f("E0323",`cannot infer type parameter \`${p}\` of \`${r.name}\``,t.calleePos,t.callee.length,`use \`${p}\` in a parameter type so it can be inferred from the arguments`)}let e=G();return this.constraints.push({kind:"callReturn",result:e,sig:r,map:o,pos:t.pos}),e}for(let o=0;o<t.args.length;o++){let e=t.args[o],p=r.params[o],d=this.checkExpr(e,p);this.unify(p,d,e.pos,`argument ${o+1} of \`${r.name}\` has type \`${k(p)}\``)}return this.inferTensorCall(t,r.returnType),r.returnType}checkBuiltin(t,n){let s=t.callee;if(s==="panic"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p,V);return this.unify(V,d,p.pos,"the message of `panic` needs a `String`"),n??G()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1];this.unify(V,this.checkExpr(p,V),p.pos,`\`${s}\` needs a \`String\` as its first argument`);let c=s==="parse_int_or"?R:q;return this.unify(c,this.checkExpr(d,c),d.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),c}if(s==="print"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p);return this.constraints.push({kind:"print",arg:d,pos:p.pos}),z}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p),c=s==="to_string"?"str":s;return this.constraints.push({kind:c,arg:d,pos:p.pos}),s==="len"||s==="int"?R:s==="float"?q:V}if(s==="assert"){if(t.args.length<1||t.args.length>2)throw f("E0303",`\`assert\` takes 1 or 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let p=t.args[0],d=this.checkExpr(p,U);if(this.unify(U,d,p.pos,`\`assert\` needs a \`Bool\`, found \`${k(d)}\``),t.args.length===2){let c=t.args[1],u=this.checkExpr(c,V);this.unify(V,u,c.pos,`the \`assert\` message needs a \`String\`, found \`${k(u)}\``)}return z}if(s==="map"||s==="filter"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c);if(u.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(c)}\``,p.pos,1,`call it as \`${s}(list, function)\``);let g=s==="map"?G():U,x={kind:"Fn",params:[u.elem],ret:g},T=this.checkExpr(d,x);return this.unify(x,T,d.pos,s==="map"?`\`map\` needs a function from \`${k(u.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${k(u.elem)}) -> Bool\``),s==="map"?et(g):et(u.elem)}if(s==="fold"){this.expectArgs(t,3);let p=t.args[0],d=t.args[1],c=t.args[2],u=this.checkExpr(p),g=L(u);if(g.kind!=="List")throw f("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${k(u)}\``,p.pos,1,"call it as `fold(list, initial, function)`");let x=this.checkExpr(d),T={kind:"Fn",params:[x,g.elem],ret:x},S=this.checkExpr(c,T);return this.unify(T,S,c.pos,`\`fold\` needs a function \`fn(${k(x)}, ${k(g.elem)}) -> ${k(x)}\``),x}if(s==="split"||s==="replace"){this.expectArgs(t,s==="split"?2:3);for(let p of t.args)this.unify(V,this.checkExpr(p,V),p.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?et(V):V}if(s==="join"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1];return this.unify(et(V),this.checkExpr(p,et(V)),p.pos,"`join` needs a `List<String>` as its first argument"),this.unify(V,this.checkExpr(d,V),d.pos,"the separator of `join` has type `String`"),V}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(t,1);let p=t.args[0];return this.unify(V,this.checkExpr(p,V),p.pos,`\`${s}\` needs a \`String\``),V}if(s==="starts_with"||s==="ends_with"){this.expectArgs(t,2);for(let p of t.args)this.unify(V,this.checkExpr(p,V),p.pos,`\`${s}\` needs \`String\` arguments`);return U}if(s==="parse_int"||s==="parse_float"){this.expectArgs(t,1);let p=t.args[0];return this.unify(V,this.checkExpr(p,V),p.pos,`\`${s}\` needs a \`String\``),gt("Result",[s==="parse_int"?R:q,V])}if(s==="from_int"||s==="from_float"){this.expectArgs(t,1);let p=t.args[0],d=s==="from_int"?R:q;return this.unify(d,this.checkExpr(p,d),p.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),V}if(s==="from_codepoint"){this.expectArgs(t,1);let p=t.args[0];return this.unify(R,this.checkExpr(p,R),p.pos,"`from_codepoint` needs an `Int` code point"),V}if(s==="char_at"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1];return this.unify(V,this.checkExpr(p,V),p.pos,"`char_at` needs a `String` as its first argument"),this.unify(R,this.checkExpr(d,R),d.pos,"the index of `char_at` has type `Int`"),V}if(s==="contains"||s==="index_of"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c);if(u.kind==="String")return this.unify(V,this.checkExpr(d,V),d.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?U:R;if(u.kind==="List"){let g=this.checkExpr(d,u.elem);this.unify(u.elem,g,d.pos,`the list contains \`${k(u.elem)}\``);let x=L(u.elem);if(x.kind!=="Var"&&x.kind!=="IntLit"&&!kn.has(x.kind))throw f("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${k(x)}\``,p.pos,1,"use `find` with a predicate for other element types");return s==="contains"?U:R}throw f("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${k(c)}\``,p.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(t,3);let p=t.args[0],d=t.args[1],c=t.args[2],u=this.checkExpr(p),g=L(u);if(g.kind==="String")return this.unify(R,this.checkExpr(d,R),d.pos,"the start of `slice` has type `Int`"),this.unify(R,this.checkExpr(c,R),c.pos,"the end of `slice` has type `Int`"),V;if(g.kind==="List")return this.unify(R,this.checkExpr(d,R),d.pos,"the start of `slice` has type `Int`"),this.unify(R,this.checkExpr(c,R),c.pos,"the end of `slice` has type `Int`"),u;throw f("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${k(u)}\``,p.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p),c=L(d);if(c.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(d)}\``,p.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return c.elem;if(s==="sort"){let u=L(c.elem);if(u.kind!=="Var"&&u.kind!=="IntLit"&&!kn.has(u.kind))throw f("E0324",`\`sort\` supports Int, Float and String elements, found \`${k(u)}\``,p.pos,1,"use `sort_by` with a comparator for other element types")}return d}if(s==="insert"){this.expectArgs(t,3);let p=t.args[0],d=t.args[1],c=t.args[2],u=this.checkExpr(p),g=L(u);if(g.kind!=="List")throw f("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${k(u)}\``,p.pos,1,"call it as `insert(list, index, value)`");this.unify(R,this.checkExpr(d,R),d.pos,"the index of `insert` has type `Int`");let x=this.checkExpr(c,g.elem);return this.unify(g.elem,x,c.pos,`the list contains \`${k(g.elem)}\``),z}if(s==="remove_at"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c);if(u.kind!=="List")throw f("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${k(c)}\``,p.pos,1,"call it as `remove_at(list, index)`");return this.unify(R,this.checkExpr(d,R),d.pos,"the index of `remove_at` has type `Int`"),u.elem}if(s==="find"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c);if(u.kind!=="List")throw f("E0324",`\`find\` needs a \`List\` as its first argument, found \`${k(c)}\``,p.pos,1,"call it as `find(list, predicate)`");let g={kind:"Fn",params:[u.elem],ret:U},x=this.checkExpr(d,g);return this.unify(g,x,d.pos,`\`find\` needs a function \`fn(${k(u.elem)}) -> Bool\``),R}if(s==="sort_by"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c);if(u.kind!=="List")throw f("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${k(c)}\``,p.pos,1,"call it as `sort_by(list, less)`");let g={kind:"Fn",params:[u.elem,u.elem],ret:U},x=this.checkExpr(d,g);return this.unify(g,x,d.pos,`\`sort_by\` needs a comparator \`fn(${k(u.elem)}, ${k(u.elem)}) -> Bool\``),c}if(s==="abs"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p),c=L(d);if(c.kind==="Int"||c.kind==="IntLit")return R;if(c.kind==="Float")return q;throw f("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${k(d)}\``,p.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(t,1);let p=t.args[0];return this.unify(q,this.checkExpr(p,q),p.pos,`\`${s}\` needs a \`Float\``),q}if(s==="min"||s==="max"){this.expectArgs(t,2);let p=t.args[0],d=t.args[1],c=this.checkExpr(p),u=L(c),g=u.kind==="Float"?q:u.kind==="Int"||u.kind==="IntLit"?void 0:null;if(g===null)throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(c)}\``,p.pos,1,"pass two numbers of the same type");let x=this.checkExpr(d,g??void 0),T=this.unify(c,x,d.pos,`\`${s}\` needs both arguments to have the same numeric type`),S=L(T);if(S.kind==="Float")return q;if(S.kind==="Int"||S.kind==="IntLit")return R;throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(T)}\``,d.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(t,s==="pow"?2:1);for(let p of t.args)this.unify(q,this.checkExpr(p,q),p.pos,`\`${s}\` needs \`Float\` arguments`);return q}if(s==="random"){this.expectArgs(t,1);let p=t.args[0];return this.unify(R,this.checkExpr(p,R),p.pos,"`random` needs an `Int` seed"),q}if(s==="hash"){this.expectArgs(t,1);let p=t.args[0],d=this.checkExpr(p),c=L(d);if(c.kind==="Var"||c.kind==="Error")return R;if(c.kind==="Int"||c.kind==="IntLit"||c.kind==="Float"||c.kind==="Bool"||c.kind==="String"||c.kind==="List"||c.kind==="Map"||c.kind==="Set"||c.kind==="Tuple")return R;if(c.kind==="Struct"){if(this.methods.get(c.name)?.has("hash"))return R;throw f("E0324",`\`hash\` needs a hashable value; struct \`${c.name}\` has no \`hash\` method`,p.pos,1,`declare \`fn (k: ${c.name}) hash() -> Int\` and \`fn (k: ${c.name}) eq(other: ${c.name}) -> Bool\``)}throw c.kind==="Param"?f("E0324",`\`hash\` cannot hash the type parameter \`${c.name}\``,p.pos,1,"a generic function body cannot hash a type parameter"):f("E0324",`\`hash\` needs a hashable value, found \`${k(c)}\``,p.pos,1,"hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method")}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(t,2);let i=t.args[0],r=t.args[1],o=this.checkExpr(i),e=L(o);if(e.kind==="List"){let p=this.checkExpr(r,e.elem);return this.unify(e.elem,p,r.pos,`the list contains \`${k(e.elem)}\``),z}if(e.kind==="Var"){let p=this.checkExpr(r);return this.constraints.push({kind:"push",list:o,value:p,pos:i.pos}),z}throw e.kind==="Param"?f("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${e.name}\``,i.pos,1,"a generic function body can only push to a value typed `List<T>`"):f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(e)}\``,i.pos,1,"call it as `push(list, value)`")}staticShapeOf(t){return this.tensorShapes.get(t)??null}staticShapeList(t){if(t.kind==="list"){let n=[];for(let s of t.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(t.kind==="ident"){let n=this.lookup(t.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(t,n,s){for(let i of t)if(i<=0)throw f("E0325",`tensor \`${n}\` shape mismatch: ${st(t)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(t,n){let s=t.callee;if(!s.startsWith(Ut))return;let i=s.slice(Ut.length),r=t.args;if((i==="zeros"||i==="ones"||i==="filled")&&r.length===1){let o=this.staticShapeList(r[0]);o&&(this.validateStaticShape(o,i,r[0].pos),this.tensorShapes.set(t,o));return}if(i==="variable"&&r.length===3){let o=this.staticShapeList(r[1]);o&&(this.validateStaticShape(o,i,r[1].pos),this.checkStaticElementCount(i,r[0],o,r[0].pos),this.tensorShapes.set(t,o));return}if(i==="from_list"&&r.length===2){let o=this.staticShapeList(r[1]);o&&(this.validateStaticShape(o,i,r[1].pos),this.checkStaticElementCount(i,r[0],o,r[0].pos),this.tensorShapes.set(t,o));return}if((i==="add"||i==="sub"||i==="mul"||i==="div")&&r.length===2){let o=this.staticShapeOf(r[0]),e=this.staticShapeOf(r[1]);if(o&&e&&!vn(o,e))throw f("E0325",`tensor \`${i}\` shape mismatch: ${st(o)} and ${st(e)}`,t.pos,t.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");o?this.tensorShapes.set(t,o):e&&this.tensorShapes.set(t,e);return}if(i==="scale"&&r.length===2){let o=this.staticShapeOf(r[0]);o&&this.tensorShapes.set(t,o);return}if(i==="matmul"&&r.length===2){let o=this.staticShapeOf(r[0]),e=this.staticShapeOf(r[1]);if(o&&e){if(o.length!==2||e.length!==2)throw f("E0325",`tensor \`matmul\` shape mismatch: ${st(o)} and ${st(e)} (both must be rank 2)`,t.pos,t.callee.length,"matmul needs two rank 2 matrices");if(o[1]!==e[0])throw f("E0325",`tensor \`matmul\` shape mismatch: ${st(o)} and ${st(e)} (inner dimensions ${o[1]} and ${e[0]} differ)`,t.pos,t.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(t,[o[0],e[1]])}return}if(i==="transpose"&&r.length===1){let o=this.staticShapeOf(r[0]);if(o){if(o.length!==2)throw f("E0325",`tensor \`transpose\` shape mismatch: ${st(o)} is rank ${o.length}, needs rank 2`,t.pos,t.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(t,[o[1],o[0]])}return}if(i==="reshape"&&r.length===2){let o=this.staticShapeOf(r[0]),e=this.staticShapeList(r[1]);if(e&&this.validateStaticShape(e,i,r[1].pos),o&&e){let p=Se(o),d=Se(e);if(p!==d)throw f("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${st(o)} (${p} elements) to ${st(e)} (${d} elements)`,t.pos,t.callee.length,"reshape needs the same number of elements")}e&&this.tensorShapes.set(t,e);return}if((i==="relu"||i==="sigmoid"||i==="tanh")&&r.length===1){let o=this.staticShapeOf(r[0]);o&&this.tensorShapes.set(t,o);return}if(i==="augment"&&r.length===1){let o=this.staticShapeOf(r[0]);if(o){if(o.length!==2)throw f("E0325",`tensor \`augment\` shape mismatch: ${st(o)} is rank ${o.length}, needs rank 2`,t.pos,t.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(t,[o[0],o[1]+1])}return}if((i==="sum"||i==="mean")&&r.length===1){this.staticShapeOf(r[0])&&this.tensorShapes.set(t,[]);return}}checkStaticElementCount(t,n,s,i){if(n.kind!=="list")return;let r=Se(s);if(n.elems.length!==r)throw f("E0325",`tensor \`${t}\` shape mismatch: list has ${n.elems.length} elements and shape ${st(s)} needs ${r}`,i,t.length,"the list length must equal the product of the shape dimensions")}checkBinary(t,n){let s=t.op,i=n!==void 0&&L(n).kind==="Float";if(s==="&&"||s==="||"){let p=this.checkExpr(t.left,U);this.unify(U,p,t.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(p)}\` on the left`);let d=this.checkExpr(t.right,U);return this.unify(U,d,t.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(d)}\` on the right`),U}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let p=this.checkExpr(t.left,i?q:void 0),d=this.checkExpr(t.right,i?q:void 0),c=wn(p),u=wn(d);if(c||u){if(s==="%")throw f("E0307","`%` is not defined for `Tensor`",t.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(c&&u){let I=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",w=this.staticShapeOf(t.left),$=this.staticShapeOf(t.right);if(w&&$&&!vn(w,$))throw f("E0325",`tensor \`${I}\` shape mismatch: ${st(w)} and ${st($)}`,t.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let _=this.unify(p,d,t.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(t,I),w?this.tensorShapes.set(t,w):$&&this.tensorShapes.set(t,$),_}if(s==="*"){if(c){let w=L(d);if(w.kind==="Float"||w.kind==="IntLit"){w.kind==="IntLit"&&this.unify(q,d,t.right.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale");let $=this.staticShapeOf(t.left);return $&&this.tensorShapes.set(t,$),p}throw f("E0307",`\`*\` between a Tensor and \`${k(d)}\` is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let I=L(p);if(I.kind==="Float"||I.kind==="IntLit"){I.kind==="IntLit"&&this.unify(q,p,t.left.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale_rev");let w=this.staticShapeOf(t.right);return w&&this.tensorShapes.set(t,w),d}throw f("E0307",`\`*\` between \`${k(p)}\` and a Tensor is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let T=c?"left":"right";throw f("E0307",`\`${s}\` is not defined between a Tensor and \`${k(c?d:p)}\` on the ${T}`,t.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}i&&(this.unify(q,p,t.left.pos),this.unify(q,d,t.right.pos));let g=this.unify(p,d,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(p)}\` and the right side is \`${k(d)}\``),x=L(g);if(x.kind==="Param")throw f("E0307",`\`${s}\` is not available for the type parameter \`${x.name}\``,t.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:g,pos:t.opPos}),s==="%"?R:g}let r=this.checkExpr(t.left),o=this.checkExpr(t.right,r),e=this.unify(r,o,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(r)}\` and the right side is \`${k(o)}\``);return this.constraints.push({kind:"binary",op:s,operand:e,pos:t.opPos}),U}checkConstraint(t){switch(t.kind){case"binary":{let n=L(t.operand);if(n.kind==="Error")return;let s=k(n),i=t.op;if(n.kind==="Param")throw f("E0307",`\`${i}\` is not available for the type parameter \`${n.name}\``,t.pos,i.length,"a generic function body cannot use operators on a type parameter");if(i==="+"||i==="-"||i==="*"||i==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||i==="+"&&n.kind==="String")return;let r=i==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${i}\` works on two Int values or two Float values`;throw f("E0307",`\`${i}\` is not defined for \`${s}\``,t.pos,i.length,r)}if(i==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw f("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,t.pos,1,"use `/` for Float, or convert the values to Int first")}if(i==="<"||i==="<="||i===">"||i===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw f("E0307",`\`${i}\` works on \`Int\` or \`Float\`, found \`${s}\``,t.pos,i.length,"compare numbers of the same type")}if(i==="=="||i==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="List"||n.kind==="Map"||n.kind==="Set"||n.kind==="Tuple")return;throw f("E0307",`\`${i}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${s}\``,t.pos,i.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=L(t.operand);if(n.kind==="Param")throw f("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,t.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw f("E0307",`unary \`-\` is not defined for \`${k(n)}\``,t.pos,1,"unary `-` works on Int and Float")}case"print":{let n=L(t.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${k(n)}\``;throw f("E0301",`\`print\` cannot print a value of type ${s}`,t.pos,void 0,"`print` accepts Int, Float, Bool, String and printable tuples")}case"len":{let n=L(t.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,t.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):f("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${k(n)}\``,t.pos,3)}case"str":{let n=L(t.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;throw n.kind==="Param"?f("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `str` on a type parameter"):f("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${k(n)}\``,t.pos,3)}case"int":{let n=L(t.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `int` on a type parameter"):f("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${k(n)}\``,t.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=L(t.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,t.pos,5,"a generic function body cannot use `float` on a type parameter"):f("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${k(n)}\``,t.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=L(t.list);if(n.kind==="List"){this.unify(n.elem,t.value,t.pos,`the list contains \`${k(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(n)}\``,t.pos,1)}case"varUnit":{if(L(t.type).kind==="Unit")throw f("E0301",`variable \`${t.name}\` cannot have type \`Unit\``,t.pos,t.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=L(t.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!ce(t.sig.decl.body))throw f("E0312",`function \`${t.sig.name}\` can finish without returning a value of type \`${k(t.sig.returnType)}\``,t.sig.decl.name.pos,t.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot access field \`${t.field}\` on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot access field \`${t.field}\` on a value of type \`${k(n)}\``,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos);return}case"fieldAssign":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot assign to a field: \`${k(n)}\` is not a struct`,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos),this.unify(s,t.value,t.pos,`field \`${t.field}\` has type \`${k(s)}\``);return}case"indexRead":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0323",`cannot index into a value of the type parameter \`${n.name}\``,t.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw f("E0323",`only a \`List\` can be indexed, found \`${k(n)}\``,t.pos,1,"indexing works on `List` values only");this.unify(t.result,n.elem,t.pos);return}case"callReturn":{let n=X(t.sig.returnType,t.map);this.unify(t.result,n,t.pos);return}}}checkMain(){let t=this.signatures.get("main");if(!t){let i=this.program.items[0];throw f("E0317","this program has no `main` function",{file:i?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(t.typeParams.length>0)throw f("E0317","`main` cannot have type parameters",t.decl.name.pos,4,"write `fn main() { ... }`");if(t.params.length!==0)throw f("E0317","`main` must not take parameters",t.decl.name.pos,4,"write `fn main() { ... }`");let n=L(t.returnType);n.kind==="Var"&&(n.instance=z);let s=L(t.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw f("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${k(t.returnType)}\``,t.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function ce(h){for(let t of h.stmts)if(_n(t))return!0;return!1}function _n(h){return h.kind==="return"?!0:h.kind==="if"&&h.else?"stmts"in h.else?ce(h.then)&&ce(h.else):ce(h.then)&&_n(h.else):!1}function wn(h){let t=L(h);return t.kind==="Struct"&&hn(t.name)}function vn(h,t){if(h.length!==t.length)return!1;for(let n=0;n<h.length;n++)if(h[n]!==t[n])return!1;return!0}function st(h){return"["+h.join(", ")+"]"}function Se(h){let t=1;for(let n of h)t*=n;return t}function En(h){return h.startsWith("List<")}function K(h){return!h.startsWith("List<")||!h.endsWith(">")?null:h.slice(5,-1)}function os(h){let t=[],n=0,s=0;for(let i=0;i<h.length;i++){let r=h[i];r==="<"||r==="("?n++:r===">"||r===")"?n--:r===","&&n===0&&(t.push(h.slice(s,i)),s=i+1)}return t.push(h.slice(s)),t}function xt(h){return h.startsWith("Map<")&&h.endsWith(">")}function bt(h){return h.startsWith("Set<")&&h.endsWith(">")}function St(h){if(!xt(h))return null;let t=os(h.slice(4,-1));return t.length!==2?null:{key:t[0],value:t[1]}}function zt(h){return bt(h)?h.slice(4,-1):null}function In(h){return h==="Int"?0:h==="Float"?1:h==="String"?2:3}function kt(h){return h.startsWith("fn(")}function Mt(h){if(!kt(h))throw new Error(`internal error: ${h} is not a function type`);let t=(e,p)=>{let d=[],c=0,u=0;for(let g=0;g<e.length;g++){let x=e[g];x==="("||x==="<"?c++:x===")"||x===">"?c--:c===0&&e.startsWith(p,g)&&(d.push(e.slice(u,g)),g+=p.length-1,u=g+1)}return d.push(e.slice(u)),d},n=0,s=-1;for(let e=3;e<h.length;e++){let p=h[e];if(p==="("||p==="<")n++;else if(p===")"||p===">"){if(p===")"&&n===0){s=e;break}n--}}if(s<0||!h.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${h}`);let i=h.slice(3,s),r=i===""?[]:t(i,",").map(e=>e.trim()),o=h.slice(s+3).trim();return{params:r,ret:o}}function P(h){switch(h.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return h.type;case"call":return h.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return h.type;case"push":return"Unit"}}var m=127,v=126,ht=124,nt=16,H=8,as={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},Fe={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[v]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,v],results:[m]},from_codepoint:{params:[v],results:[m]},str_slice:{params:[m,v,v],results:[m]},list_index_of:{params:[m,v,m],results:[v]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[ht,ht],results:[ht]},round_f64:{params:[ht],results:[ht]},random_f64:{params:[v],results:[ht]},web_on_closure:{params:[v,m,m,m],results:[]},web_fetch:{params:[m,v,m,m],results:[]},web_set_timeout:{params:[v,m],results:[v]},web_set_interval:{params:[v,m],results:[v]},web_clear_timeout:{params:[v],results:[]},web_clear_interval:{params:[v],results:[]}},ls={Int:{name:"print_i64",params:[v],results:[]},Float:{name:"print_f64",params:[ht],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},Z=class{constructor(){F(this,"bytes",[])}byte(t){this.bytes.push(t&255)}raw(t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let i=Number(s&0x7fn);s>>=7n;let r=(i&64)!==0,o=s===0n&&!r||s===-1n&&r;if(this.byte(o?i:i|128),o)break}}f64(t){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,t,!0);let s=new Uint8Array(n);for(let i of s)this.byte(i)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}str(t){let n=new TextEncoder().encode(t);this.uleb(n.length);for(let s of n)this.byte(s)}vec(t){this.uleb(t.length);for(let n of t)this.raw(n)}},j=class{constructor(){F(this,"b",[])}byte(t){this.b.push(t&255)}op(...t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let i=Number(s&0x7fn);s>>=7n;let r=(i&64)!==0,o=s===0n&&!r||s===-1n&&r;if(this.byte(o?i:i|128),o)break}}i32(t){this.byte(65),this.sleb(BigInt(t),32)}i64(t){this.byte(66),this.sleb(t,64)}lget(t){this.byte(32),this.uleb(t)}lset(t){this.byte(33),this.uleb(t)}gget(t){this.byte(35),this.uleb(t)}gset(t){this.byte(36),this.uleb(t)}call(t){this.byte(16),this.uleb(t)}br(t){this.byte(12),this.uleb(t)}brIf(t){this.byte(13),this.uleb(t)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}load8u(t=0){this.byte(45),this.uleb(0),this.uleb(t)}store8(t=0){this.byte(58),this.uleb(0),this.uleb(t)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(t){this.op(4,t)}elseOp(){this.byte(5)}end(){this.byte(11)}},de=["alloc","free_raw","retain","drop_string","str_hash","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function M(h,t){let n=[],s=0;for(;s<h.length;){let o=h[s],e=1;for(;s+e<h.length&&h[s+e]===o;)e++;let p=new Z;p.uleb(e),p.byte(o),n.push(p.bytes),s+=e}let i=new Z;i.vec(n),i.raw(t.b),i.byte(11);let r=new Z;return r.uleb(i.bytes.length),r.raw(i.bytes),r.bytes}function ps(h,t,n,s,i,r){let o=[];{let e=new j;e.gget(2),e.i32(1),e.op(106),e.gset(2),e.lget(0),e.i32(nt+7),e.op(106),e.i32(-8),e.op(113),e.lset(1),e.i32(0),e.lset(7),e.i32(0),e.lset(8),e.i32(0),e.lset(3),e.gget(1),e.lset(2),e.blockVoid(),e.loopVoid(),e.lget(2),e.op(69),e.brIf(1),e.lget(2),e.load32(4),e.lget(1),e.op(79),e.ifVoid(),e.lget(7),e.op(69),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.elseOp(),e.lget(2),e.load32(4),e.lget(7),e.load32(4),e.op(73),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.end(),e.end(),e.end(),e.lget(2),e.lset(3),e.lget(2),e.load32(12),e.lset(2),e.br(0),e.end(),e.end(),e.lget(7),e.op(69),e.ifVoid(),e.gget(0),e.lset(4),e.lget(4),e.lget(1),e.op(106),e.gset(0),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(75),e.ifVoid(),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(107),e.i32(65535),e.op(106),e.i32(16),e.op(118),e.op(64,0),e.op(26),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.lget(1),e.store32(4),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(0),e.store32(12),e.lget(4),e.i32(nt),e.op(106),e.op(15),e.end(),e.lget(7),e.lset(4),e.lget(7),e.lset(2),e.lget(8),e.lset(3),e.lget(3),e.op(69),e.ifVoid(),e.lget(2),e.load32(12),e.gset(1),e.elseOp(),e.lget(3),e.lget(2),e.load32(12),e.store32(12),e.end(),e.lget(2),e.load32(4),e.lget(1),e.op(107),e.lset(5),e.lget(5),e.i32(32),e.op(79),e.ifVoid(),e.lget(2),e.lget(1),e.store32(4),e.lget(2),e.lget(1),e.op(106),e.lset(6),e.lget(6),e.lget(5),e.store32(4),e.lget(6),e.i32(-1),e.store32(8),e.lget(6),e.gget(1),e.store32(12),e.lget(6),e.gset(1),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(0),e.store32(12),e.lget(4),e.i32(nt),e.op(106),o.push(M([m,m,m,m,m,m,m,m],e))}{let e=new j;e.lget(0),e.i32(nt),e.op(107),e.lset(1),e.lget(1),e.i32(-1),e.store32(8),e.lget(1),e.gget(1),e.store32(12),e.lget(1),e.gset(1),o.push(M([m],e))}{let e=new j;e.lget(0),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.lget(0),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.lget(1),e.i32(1),e.op(106),e.store32(0),e.lget(0),o.push(M([m],e))}{let e=new j;e.lget(0),e.op(69),e.ifVoid(),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.op(15),e.end(),e.lget(1),e.i32(1),e.op(107),e.lset(1),e.lget(0),e.i32(nt),e.op(107),e.lget(1),e.store32(0),e.lget(1),e.op(69),e.ifVoid(),e.lget(0),e.call(h.free_raw),e.end(),o.push(M([m,m],e))}{let e=new j;e.lget(0),e.load32(0),e.op(173),e.lset(2),e.i64(0x14650fb0739d0383n),e.lset(3),e.i64(0n),e.lset(1),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(2),e.op(89),e.brIf(1),e.lget(3),e.lget(0),e.i32(4),e.op(106),e.lget(1),e.op(167),e.op(106),e.load8u(0),e.op(173),e.op(133),e.i64(0x100000001b3n),e.op(126),e.lset(3),e.lget(1),e.i64(1n),e.op(124),e.lset(1),e.br(0),e.end(),e.end(),e.lget(3),o.push(M([v,v,v],e))}{let e=new j;e.i32(0),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(3),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(3),e.op(106),e.lget(1),e.lget(3),e.op(106),e.load8u(0),e.store8(0),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),o.push(M([m],e))}{let e=new j;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(h.alloc),e.lset(4),e.lget(4),e.i32(-8),e.op(106),e.i32(1),e.store32(0),e.lget(4),e.lget(5),e.store32(0),e.lget(4),e.i32(4),e.op(106),e.lget(0),e.i32(4),e.op(106),e.lget(2),e.call(h.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(2),e.op(106),e.lget(1),e.i32(4),e.op(106),e.lget(3),e.call(h.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),o.push(M([m,m,m,m],e))}{let e=new j;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.i32(0),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(4),e.op(106),e.load8u(4),e.lget(1),e.lget(4),e.op(106),e.load8u(4),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(4),e.i32(1),e.op(106),e.lset(4),e.br(0),e.end(),e.end(),e.i32(1),o.push(M([m,m,m],e))}{let e=new j;e.lget(0),e.i64(0n),e.op(83),e.lset(1),e.lget(1),e.ifResult(v),e.i64(0n),e.lget(0),e.op(125),e.op(5),e.lget(0),e.end(),e.lset(2),e.i32(1),e.lset(3),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(7),e.i64(10n),e.op(90),e.op(69),e.brIf(1),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),e.lget(3),e.lget(1),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(h.alloc),e.lset(4),e.lget(4),e.i32(-8),e.op(106),e.i32(1),e.store32(0),e.lget(4),e.lget(5),e.store32(0),e.lget(5),e.i32(3),e.op(106),e.lset(6),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(6),e.op(106),e.lget(7),e.i64(10n),e.op(130),e.op(167),e.i32(48),e.op(106),e.store8(0),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(6),e.i32(1),e.op(107),e.lset(6),e.lget(7),e.op(80),e.op(69),e.brIf(0),e.end(),e.end(),e.lget(1),e.ifVoid(),e.lget(4),e.i32(4),e.op(106),e.i32(45),e.store8(0),e.end(),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),o.push(M([m,v,m,m,m,m,v],e))}{let e=new j;e.lget(0),e.ifResult(m),e.i32(t),e.op(5),e.i32(n),e.end(),o.push(M([],e))}{let e=new j;e.i32(24),e.call(h.alloc),e.lset(1),e.lget(1),e.i32(-8),e.op(106),e.lget(0),e.store32(0),e.lget(1),e.i64(0n),e.store64(0),e.lget(1),e.i64(0n),e.store64(8),e.lget(1),e.i32(0),e.store32(16),e.lget(1),o.push(M([m],e))}{let e=new j;e.lget(0),e.load64(0),e.lset(2),e.lget(0),e.load64(8),e.lset(3),e.lget(2),e.lget(3),e.op(81),e.ifVoid(),e.lget(3),e.i64(0n),e.op(81),e.ifResult(v),e.i64(4n),e.elseOp(),e.lget(3),e.i64(2n),e.op(126),e.end(),e.lset(4),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.call(h.alloc),e.lset(5),e.lget(2),e.i64(0n),e.op(85),e.ifVoid(),e.lget(5),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.call(h.memcpy),e.end(),e.lget(0),e.load32(16),e.op(69),e.op(69),e.ifVoid(),e.lget(0),e.load32(16),e.call(h.free_raw),e.end(),e.lget(0),e.lget(5),e.store32(16),e.lget(0),e.lget(4),e.store64(8),e.end(),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.lget(2),e.i64(1n),e.op(124),e.store64(0),o.push(M([v,v,v,m],e))}{let e=new j;e.lget(0),e.load64(0),o.push(M([],e))}{let e=new j;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(1),e.lget(0),e.load64(0),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),o.push(M([],e))}{let e=new j;e.lget(0),e.load64(0),e.op(80),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load32(16),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),o.push(M([],e))}{let e=new j;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(85),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.i64(0n),e.call(h.list_push),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(4),e.op(83),e.op(69),e.brIf(1),e.lget(0),e.load32(16),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(5),e.i32(8),e.op(107),e.load64(0),e.store64(0),e.lget(4),e.i64(1n),e.op(125),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(2),e.store64(0),o.push(M([v,v,m],e))}{let e=new j;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(4),e.lget(4),e.load64(0),e.lset(2),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.i32(0),e.op(75),e.ifVoid(),e.lget(4),e.lget(4),e.i32(8),e.op(106),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.call(h.memcpy),e.end(),e.lget(0),e.lget(3),e.i64(1n),e.op(125),e.store64(0),e.lget(2),o.push(M([v,v,m],e))}{let e=new j;$n(e),e.lget(0),e.lget(0),e.load32(H),e.op(17),e.uleb(s),e.uleb(0),e.lget(0),e.call(h.free_raw),o.push(M([m],e))}{let e=new j;e.i32(96),e.call(h.alloc),e.lset(4);for(let p of[0,8,16,24,32,40,48,56,64,72,80,88])e.lget(4),e.i64(0n),e.store64(p);e.lget(4),e.i32(-8),e.op(106),e.lget(3),e.store32(0),e.lget(4),e.lget(0),e.store64(48),e.lget(4),e.lget(1),e.store32(80),e.lget(4),e.lget(2),e.store32(84),e.lget(4),o.push(M([m],e))}{let e=new j;e.lget(0),e.load64(48),e.i64(3n),e.op(81),e.ifVoid(),e.lget(1),e.op(167),e.lget(0),e.load32(80),e.op(17),e.uleb(i),e.uleb(0),e.op(15),e.end(),e.lget(0),e.load64(48),e.i64(2n),e.op(81),e.ifVoid(),e.lget(1),e.op(167),e.load32(0),e.op(173),e.lset(5),e.i64(0x14650fb0739d0383n),e.lset(2),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(5),e.op(89),e.brIf(1),e.lget(2),e.lget(1),e.op(167),e.lget(4),e.op(167),e.op(106),e.load8u(0),e.op(173),e.op(133),e.i64(0x100000001b3n),e.op(126),e.lset(2),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(2),e.op(15),e.end(),e.lget(1),e.lset(2),e.lget(0),e.load64(48),e.i64(1n),e.op(81),e.ifVoid(),e.lget(2),e.i64(-9223372036854775808n),e.op(81),e.ifVoid(),e.i64(0n),e.lset(2),e.end(),e.end(),e.lget(2),e.lget(2),e.i64(30n),e.op(136),e.op(133),e.lset(2),e.lget(2),e.i64(0xbf58476d1ce4e5b9n),e.op(126),e.lset(2),e.lget(2),e.lget(2),e.i64(27n),e.op(136),e.op(133),e.lset(2),e.lget(2),e.i64(0x94d049bb133111ebn),e.op(126),e.lset(2),e.lget(2),e.lget(2),e.i64(31n),e.op(136),e.op(133),e.lset(2),e.lget(2),o.push(M([v,v,v,v],e))}{let e=new j,p=(d,c)=>{e.lget(0),e.load64(16),e.op(167),e.lget(d),c&&(e.i64(1n),e.op(125)),e.i64(8n),e.op(126),e.op(167),e.op(106)};e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.load64(40),e.i64(1n),e.op(125),e.lset(2),e.lget(0),e.lget(1),e.call(h.map_hash),e.lget(2),e.op(131),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(3),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(173),e.lset(4),e.lget(4),e.i64(0n),e.op(81),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.load64(48),e.i64(3n),e.op(81),e.ifResult(m),p(4,!0),e.load64(0),e.op(167),e.lget(1),e.op(167),e.lget(0),e.load32(84),e.op(17),e.uleb(r),e.uleb(0),e.elseOp(),e.lget(0),e.load64(48),e.i64(2n),e.op(81),e.ifResult(m),p(4,!0),e.load64(0),e.op(167),e.lget(1),e.op(167),e.call(h.eq),e.elseOp(),e.lget(0),e.load64(48),e.i64(1n),e.op(81),e.ifResult(m),p(4,!0),e.loadF64(0),e.lget(1),e.op(191),e.op(97),e.elseOp(),p(4,!0),e.load64(0),e.lget(1),e.op(81),e.end(),e.end(),e.end(),e.ifVoid(),e.lget(4),e.op(167),e.op(15),e.end(),e.lget(3),e.i64(1n),e.op(124),e.lget(2),e.op(131),e.lset(3),e.br(0),e.end(),e.end(),e.i32(0),o.push(M([v,v,v],e))}{let e=new j;e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.lget(0),e.load64(0),e.i64(1n),e.op(124),e.lget(0),e.load64(40),e.i64(3n),e.op(126),e.i64(4n),e.op(127),e.op(85),e.op(114),e.ifVoid(),e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.ifResult(v),e.i64(8n),e.elseOp(),e.lget(0),e.load64(40),e.i64(2n),e.op(126),e.end(),e.lset(1),e.lget(1),e.i64(4n),e.op(126),e.op(167),e.call(h.alloc),e.lset(2),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(1),e.op(89),e.brIf(1),e.lget(2),e.lget(4),e.op(167),e.i32(4),e.op(108),e.op(106),e.i32(0),e.store32(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(1),e.i64(1n),e.op(125),e.lset(9),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.call(h.map_hash),e.lget(9),e.op(131),e.lset(8),e.blockVoid(),e.loopVoid(),e.lget(2),e.lget(8),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(2),e.lget(8),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(4),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(8),e.i64(1n),e.op(124),e.lget(9),e.op(131),e.lset(8),e.br(1),e.end(),e.end(),e.end(),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load64(32),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(3),e.call(h.free_raw),e.end(),e.lget(0),e.lget(2),e.op(173),e.store64(32),e.lget(0),e.lget(1),e.store64(40),e.end(),e.lget(0),e.load64(0),e.lget(0),e.load64(8),e.op(81),e.ifVoid(),e.lget(0),e.load64(8),e.i64(0n),e.op(81),e.ifResult(v),e.i64(4n),e.elseOp(),e.lget(0),e.load64(8),e.i64(2n),e.op(126),e.end(),e.lset(5),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.call(h.alloc),e.lset(6),e.lget(0),e.load64(16),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(6),e.lget(3),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.call(h.memcpy),e.lget(3),e.call(h.free_raw),e.end(),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.call(h.alloc),e.lset(7),e.lget(0),e.load64(24),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(7),e.lget(3),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.call(h.memcpy),e.lget(3),e.call(h.free_raw),e.end(),e.lget(0),e.lget(6),e.op(173),e.store64(16),e.lget(0),e.lget(7),e.op(173),e.store64(24),e.lget(0),e.lget(5),e.store64(8),e.end(),o.push(M([v,m,m,v,v,m,m,v,v],e))}{let e=new j;e.lget(0),e.call(h.map_grow),e.lget(0),e.lget(1),e.call(h.map_find),e.lset(4),e.lget(4),e.ifVoid(),e.lget(4),e.op(173),e.i64(1n),e.op(125),e.lset(5),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(8),e.lget(0),e.lget(8),e.store64(64),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(2),e.store64(0),e.i32(1),e.op(15),e.elseOp(),e.lget(0),e.load64(0),e.lset(5),e.lget(0),e.load64(16),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(2),e.store64(0),e.lget(0),e.lget(5),e.i64(1n),e.op(124),e.store64(0),e.lget(0),e.load64(40),e.i64(1n),e.op(125),e.lset(7),e.lget(0),e.lget(1),e.call(h.map_hash),e.lget(7),e.op(131),e.lset(6),e.blockVoid(),e.loopVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(6),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(6),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(5),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(6),e.i64(1n),e.op(124),e.lget(7),e.op(131),e.lset(6),e.br(1),e.end(),e.end(),e.end(),e.i32(0),e.op(15),e.end(),e.i32(0),o.push(M([v,m,v,v,v,v],e))}{let e=new j;e.lget(0),e.lget(1),e.call(h.map_find),e.lset(2),e.lget(2),e.ifVoid(),e.lget(2),e.op(173),e.i64(1n),e.op(125),e.lset(3),e.lget(0),e.load64(24),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(4),e.lget(0),e.lget(4),e.store64(72),e.i32(1),e.op(15),e.end(),e.i32(0),o.push(M([m,v,v],e))}{let e=new j;e.lget(0),e.lget(1),e.call(h.map_find),e.lset(2),e.lget(2),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(2),e.op(173),e.i64(1n),e.op(125),e.lset(3),e.lget(0),e.load64(16),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.lget(7),e.store64(56),e.lget(0),e.load64(24),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.lget(7),e.store64(64),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.i64(1n),e.op(124),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(1n),e.op(124),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(7),e.store64(0),e.lget(0),e.load64(24),e.op(167),e.lget(4),e.i64(1n),e.op(124),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.load64(24),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(7),e.store64(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load64(40),e.lset(8),e.lget(8),e.i64(0n),e.op(85),e.ifVoid(),e.lget(8),e.i64(1n),e.op(125),e.lset(6),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(8),e.op(89),e.brIf(1),e.lget(0),e.load64(32),e.op(167),e.lget(4),e.op(167),e.i32(4),e.op(108),e.op(106),e.i32(0),e.store32(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.call(h.map_hash),e.lget(6),e.op(131),e.lset(5),e.blockVoid(),e.loopVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(5),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(5),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(4),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(5),e.i64(1n),e.op(124),e.lget(6),e.op(131),e.lset(5),e.br(1),e.end(),e.end(),e.end(),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.end(),e.i32(1),o.push(M([m,v,v,v,v,v,v],e))}{let e=new j;e.lget(0),e.load64(0),o.push(M([],e))}{let e=new j;e.i32(0),e.call(h.list_new),e.lset(3),e.lget(0),e.load64(0),e.lset(4),e.i64(0n),e.lset(5),e.blockVoid(),e.loopVoid(),e.lget(5),e.lget(4),e.op(89),e.brIf(1),e.lget(1),e.ifResult(v),e.lget(0),e.load64(24),e.elseOp(),e.lget(0),e.load64(16),e.end(),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(6),e.lget(2),e.ifVoid(),e.lget(6),e.i64(0n),e.op(82),e.ifVoid(),e.lget(6),e.op(167),e.call(h.retain),e.op(173),e.lset(6),e.end(),e.end(),e.lget(3),e.lget(6),e.call(h.list_push),e.lget(5),e.i64(1n),e.op(124),e.lset(5),e.br(0),e.end(),e.end(),e.lget(3),o.push(M([m,v,v,v],e))}return o}function pt(h,t){return t.structs.some(n=>n.name===h)}function yt(h,t){return t.enums.some(n=>n.name===h)}function it(h,t){return h==="String"||h.startsWith("List<")||xt(h)||bt(h)||pt(h,t)||yt(h,t)||kt(h)}function Gt(h,t){switch(h){case"Int":return v;case"Float":return ht;case"Bool":return m;case"String":return m;case"Unit":return null;default:return it(h,t)?m:null}}function Tt(h,t){return h.structs.find(n=>n.name===t)??null}function Ot(h,t){return h.enums.find(n=>n.name===t)??null}function Sn(h,t){let n=Tt(h,t);if(!n)throw new Error(`internal error: unknown struct ${t}`);return Math.max(H,n.fields.length*H)}function ie(h,t,n){let s=Tt(h,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let i=s.fields.findIndex(r=>r.name===n);if(i<0)throw new Error(`internal error: unknown field ${t}.${n}`);return i*H}function hs(h,t,n){let s=Tt(h,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let i=s.fields.find(r=>r.name===n);if(!i)throw new Error(`internal error: unknown field ${t}.${n}`);return i.type}function ue(h,t){let n=Ot(h,t);if(!n)throw new Error(`internal error: unknown enum ${t}`);let s=Math.max(0,...n.variants.map(i=>i.fields.length));return H*(1+s)}function re(h,t){if(h==="Int"||h==="Float"||h==="Bool"||h==="Unit"||h==="String")return null;if(h.startsWith("List<")){let n=K(h);return n===null?`the Wasm back end does not support the type \`${h}\``:re(n,t)}if(xt(h)){let n=St(h);return n?re(n.key,t)??re(n.value,t):`the Wasm back end does not support the type \`${h}\``}if(bt(h)){let n=zt(h);return n===null?`the Wasm back end does not support the type \`${h}\``:re(n,t)}return pt(h,t)||yt(h,t)||kt(h)?null:`the Wasm back end does not support \`${h}\``}function cs(h){let t=(r,o)=>{throw f("E0401",o,r,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(r,o)=>{let e=re(r,h);e&&t(o,e)},s=r=>{switch(r.kind){case"string":case"int":case"float":case"bool":return;case"var":n(r.type,r.pos);return;case"call":n(r.type,r.pos);for(let o of r.args)s(o);return;case"closure":n(r.fnType,r.pos),n(r.type,r.pos);for(let o of r.captures)n(o.type,r.pos),s(o.value);return;case"call_fn":n(r.fnType,r.pos),n(r.type,r.pos),s(r.callee);for(let o of r.args)s(o);return;case"map":case"filter":n(r.fnType,r.pos),n(r.elemType,r.pos),n(r.type,r.pos),r.kind==="map"&&n(r.outType,r.pos),s(r.list),s(r.fn);return;case"fold":n(r.fnType,r.pos),n(r.elemType,r.pos),n(r.accType,r.pos),n(r.type,r.pos),s(r.list),s(r.init),s(r.fn);return;case"print":n(r.argType,r.pos),s(r.arg);return;case"unary":n(r.type,r.pos),n(r.operandType,r.pos),s(r.operand);return;case"binary":n(r.type,r.pos),n(r.operandType,r.pos),s(r.left),s(r.right);return;case"builtin":n(r.type,r.pos);for(let o of r.argTypes)n(o,r.pos);for(let o of r.args)s(o);return;case"struct_lit":n(r.type,r.pos);for(let o of r.fields)n(o.type,r.pos),s(o.value);return;case"field":n(r.type,r.pos),s(r.base);return;case"variant":n(r.type,r.pos);for(let o of r.args)s(o);return;case"try":n(r.enumName,r.pos),n(r.type,r.pos),s(r.expr);return;case"match":n(r.scrutineeType,r.pos),n(r.type,r.pos),s(r.scrutinee);for(let o of r.arms){for(let e of o.bindings)n(e.type,r.pos);s(o.body)}return;case"list":n(r.type,r.pos),n(r.elemType,r.pos);for(let o of r.elems)s(o);return;case"index":n(r.baseType,r.pos),n(r.elemType,r.pos),n(r.type,r.pos),s(r.base),s(r.index);return;case"if_expr":n(r.type,r.pos),s(r.cond),s(r.thenExpr),s(r.elseExpr);return;case"push":n(P(r.list),r.pos),n(r.elemType,r.pos),s(r.list),s(r.value);return;case"collection":n(r.type,r.pos),n(r.keyType,r.pos),n(r.valueType,r.pos),r.base&&s(r.base);for(let o of r.args)s(o);return;case"web":n(r.type,r.pos);for(let o of r.args)s(o);return;case"io":throw f("E0401","the `io` module works only in native builds",r.pos,1,"build or run this program with the default native target (std/io reads files and stdin)")}},i=r=>{for(let o of r.stmts)switch(o.kind){case"let":n(o.type,o.pos),s(o.init);break;case"assign":n(o.type,o.pos),s(o.value);break;case"field_assign":n(o.fieldType,o.pos),s(o.target),s(o.value);break;case"if":s(o.cond),i(o.then),o.else&&i(o.else);break;case"while":s(o.cond),i(o.body);break;case"for":n(P(o.iterable),o.pos),s(o.iterable),i(o.body);break;case"return":n(o.valueType,o.pos),o.value&&s(o.value);break;case"expr":s(o.expr);break;default:break}};for(let r of h.functions){n(r.returnType,r.pos);for(let o of r.params)n(o.type,r.pos);i(r.body)}}var Ne=class{constructor(t,n){F(this,"fn");F(this,"w",new Z);F(this,"locals",[]);F(this,"paramCount");F(this,"scopes",[]);F(this,"scopeVars",[]);F(this,"labels",[]);F(this,"ctx");F(this,"mod");this.fn=t;let i=(t.captures?.length??0)>0?1:0;this.paramCount=i+t.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let r=0;r<t.params.length;r++)this.scopes[0].set(t.params[r].name,i+r);if(t.captures)for(let r=0;r<t.captures.length;r++){let o=t.captures[r],e=this.declareTemp(o.type);this.getLocal(0);let p=H*(2+r);o.type==="Int"?this.w.load64(p):o.type==="Float"?this.w.loadF64(p):this.w.load32(p),this.setLocal(e),this.scopes[0].set(o.name,e)}}op(...t){this.w.raw(t)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(t){let n=Gt(t,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${t}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(t,n){let s=Gt(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let i=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(t,i),i}bindVar(t,n){let s=this.bind(t,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s!==void 0)return s}throw new Error(`internal error: variable ${t} not found in Wasm back end`)}labelDepth(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(t){this.op(33),this.w.uleb(t)}getLocal(t){this.op(32),this.w.uleb(t)}i32(t){this.op(65),this.w.sleb(BigInt(t),32)}i64(t){this.op(66),this.w.sleb(t,64)}brIf(t){this.op(13),this.w.uleb(t)}br(t){this.op(12),this.w.uleb(t)}ifResult(t){this.op(4,t)}elseOp(){this.op(5)}isHeap(t){return it(t,this.mod)}callHelper(t){this.op(16),this.w.uleb(this.ctx.helperIndex(t))}dropTop(t){this.isHeap(t)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(t)))}cloneTop(t){this.isHeap(t)&&(pt(t,this.mod)||yt(t,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(t))):this.callHelper("retain"))}releaseVars(t){for(let n=t.length-1;n>=0;n--){let s=t[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let t=this.scopeVars[this.scopeVars.length-1];t&&this.releaseVars(t)}releaseScopesAbove(t){for(let n=this.scopeVars.length-1;n>=t;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let t=this.scopeVars.length-1;t>=0;t--)this.releaseVars(this.scopeVars[t])}block(t){this.pushScope();for(let n of t.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(t){t==="Int"?this.w.load64(0):t==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(t){t==="Int"?this.w.store64(0):t==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=P(t.base);this.w.load32(ie(this.mod,n,t.field));return}throw new Error(`internal error: expression of kind ${t.kind} is not a struct lvalue`)}stampKind(t,n){n&&(this.getLocal(t),this.op(65),this.w.sleb(-8n,32),this.op(106),this.op(65),this.w.sleb(BigInt(n),32),this.w.store32(0))}gcMaybe(){this.op(16),this.w.uleb(this.ctx.gcMaybeIndex())}emitFieldAddress(t){this.emitBaseStructPtr(t.base);let n=P(t.base),s=ie(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(t){return t.kind==="var"?!0:t.kind==="field"?this.isBorrowableBase(t.base):!1}emitBorrowedHeapPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=P(t.base),s=ie(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${t.kind} is not a borrowed heap pointer`)}emitIndexAddress(t,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(t),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(t),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(t){switch(t.kind){case"let":{this.expr(t.init);let n=this.bindVar(t.name,t.type);this.setLocal(n);return}case"assign":{let n=this.lookup(t.name);if(this.isHeap(t.type)){this.expr(t.value);let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.type),this.getLocal(s),this.setLocal(n)}else this.expr(t.value),this.setLocal(n);return}case"field_assign":{if(t.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(t.value);let n=this.declareTemp(t.fieldType);this.setLocal(n),this.emitFieldAddress(t.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(t.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(t.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(t.fieldType);return}case"if":{this.expr(t.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(t.then),t.else&&(this.op(5),this.block(t.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.gcMaybe(),this.expr(t.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(t.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(t.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,P(t.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let i=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:i}),this.op(3,64),this.labels.push({kind:"loop",boundary:i}),this.gcMaybe(),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:i}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let r=t.varType;this.isHeap(r)?(this.w.load32(0),this.cloneTop(r)):this.emitLoadAt(r);let o=this.bindVar(t.varName,t.varType);this.setLocal(o);for(let e of t.body.stmts)this.stmt(e);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(t.value===null)this.releaseAllScopes(),this.op(15);else if(t.valueType==="Unit")this.expr(t.value),this.releaseAllScopes(),this.op(15);else{this.expr(t.value);let n=this.declareTemp(t.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let i=this.labels[s].kind;if(i==="loop"||i==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(t.expr),P(t.expr)!=="Unit"&&(this.isHeap(P(t.expr))?this.dropTop(P(t.expr)):this.op(26));return}}}callImport(t){this.op(16),this.w.uleb(this.ctx.importIndex(t))}binary(t){let n=t.op;if(n==="&&"){this.expr(t.left),this.op(4,m),this.expr(t.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(t.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(t.right),this.op(11);return}let s=t.operandType;if(s==="String"){this.expr(t.left);let i=this.declareTemp("String");this.setLocal(i),this.expr(t.right);let r=this.declareTemp("String");if(this.setLocal(r),this.getLocal(i),this.getLocal(r),n==="+"){this.callHelper("concat");let o=this.declareTemp("String");this.setLocal(o),this.getLocal(i),this.dropTop("String"),this.getLocal(r),this.dropTop("String"),this.getLocal(o);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let o=this.declareTemp("Bool");this.setLocal(o),this.getLocal(i),this.dropTop("String"),this.getLocal(r),this.dropTop("String"),this.getLocal(o);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(t.left),this.expr(t.right),s==="Int"){let i={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(i[n]);return}if(s==="Float"){let i={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(i[n]);return}if(s==="Bool"){let i={"==":70,"!=":71};this.op(i[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(t){this.expr(t.scrutinee);let n=this.declareTemp(t.scrutineeType);this.setLocal(n);let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type)),this.op(2,64);for(let i of t.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(i.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let o=0;o<i.bindings.length;o++){let e=i.bindings[o];this.getLocal(n);let p=H*(1+o);this.isHeap(e.type)?(this.w.load32(p),this.cloneTop(e.type)):(p!==0&&(this.op(65),this.w.sleb(BigInt(p),32),this.op(106)),this.emitLoadAt(e.type));let d=this.bindVar(e.name,e.type);this.setLocal(d)}let r=P(i.body);this.expr(i.body),s===null?(r!=="Unit"&&(this.isHeap(r)?this.dropTop(r):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(t.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(t){let n=t.name,s=t.args,i=t.argTypes,r=c=>{this.expr(s[c]);let u=this.declareTemp("String");return this.setLocal(u),u},o=c=>{this.expr(s[c]);let u=this.declareTemp("Int");return this.setLocal(u),u},e=c=>{this.expr(s[c]);let u=this.declareTemp("Float");return this.setLocal(u),u},p=c=>{this.getLocal(c),this.dropTop("String")},d=(c,u)=>{let g=[];for(let T=0;T<u;T++)g.push(r(T));for(let T of g)this.getLocal(T);this.callImport(c);let x=this.declareTemp(t.type);this.setLocal(x);for(let T=g.length-1;T>=0;T--)p(g[T]);this.getLocal(x)};if(n==="split")return d("str_split",2),!0;if(n==="join"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=r(1);this.getLocal(c),this.getLocal(u),this.callImport("str_join");let g=this.declareTemp("String");return this.setLocal(g),p(u),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="trim"||n==="upper"||n==="lower")return d(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return d("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let c=r(0),u=r(1);this.getLocal(c),this.getLocal(u),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let g=this.declareTemp("Bool");return this.setLocal(g),p(u),p(c),this.getLocal(g),!0}if(n==="parse_int"||n==="parse_float"){let c=n==="parse_int",u=r(0);this.getLocal(u),this.callImport(c?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g);let x=t.type;this.op(65),this.w.sleb(BigInt(ue(this.mod,x)),32),this.callHelper("alloc");let T=this.declareTemp(x);return this.setLocal(T),this.stampKind(T,this.ctx.typeKind(x)),this.getLocal(T),this.getLocal(g),this.op(69),this.w.store32(0),this.getLocal(g),this.ifVoid(),this.getLocal(T),this.i32(H),this.op(106),this.getLocal(u),this.callImport(c?"parse_i64":"parse_f64"),c?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(T),this.i32(H),this.op(106),this.i32(this.ctx.literalPtr(c?"invalid integer":"invalid float")),this.w.store32(0),this.end(),p(u),this.getLocal(T),!0}if(n==="parse_int_or"||n==="parse_float_or"){let c=n==="parse_int_or",u=r(0);this.getLocal(u),this.callImport(c?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g),this.getLocal(g),this.ifResult(c?v:ht),this.getLocal(u),this.callImport(c?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let x=this.declareTemp(c?"Int":"Float");return this.setLocal(x),p(u),this.getLocal(x),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let c=r(0),u=o(1);this.getLocal(c),this.getLocal(u),this.callImport("str_char_at");let g=this.declareTemp("String");return this.setLocal(g),p(c),this.getLocal(g),!0}if(n==="contains"||n==="index_of"){if(i[0]==="String"){let S=r(0),I=r(1);this.getLocal(S),this.getLocal(I),this.callImport(n==="contains"?"str_contains":"str_index_of");let w=n==="contains"?"Bool":"Int",$=this.declareTemp(w);return this.setLocal($),p(I),p(S),this.getLocal($),!0}this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]);this.expr(s[1]);let g=this.declareTemp(u);this.setLocal(g),this.getLocal(c),this.getLocal(g),u==="Float"?this.op(189):(u==="Bool"||this.isHeap(u))&&this.op(173);let x=u==="Int"||u==="IntLit"?0:u==="Float"?1:u==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(x),32),this.callImport("list_index_of");let T=this.declareTemp("Int");return this.setLocal(T),this.isHeap(u)&&(this.getLocal(g),this.dropTop(u)),this.getLocal(c),this.dropTop(i[0]),n==="index_of"?(this.getLocal(T),!0):(this.getLocal(T),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(i[0]==="String"){let w=r(0),$=o(1),_=o(2);this.getLocal(w),this.getLocal($),this.getLocal(_),this.callImport("str_slice");let A=this.declareTemp("String");return this.setLocal(A),p(w),this.getLocal(A),!0}this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]),g=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[1]),this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.expr(s[2]),this.setLocal(x),this.getLocal(g),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(g),this.end(),this.getLocal(x),this.getLocal(c),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(c),this.callHelper("list_len"),this.setLocal(x),this.end(),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(i[0])),32),this.callHelper("list_new");let T=this.declareTemp(i[0]);this.setLocal(T);let S=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(g),this.setLocal(S),this.blockVoid(),this.loopVoid(),this.getLocal(S),this.getLocal(x),this.op(89),this.brIf(1);let I=this.emitLoadListElem(c,S,u);return this.emitPushListElem(T,I,u),this.getLocal(S),this.i64(1n),this.op(124),this.setLocal(S),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(i[0]),this.getLocal(T),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]);if(n==="pop")this.getLocal(c),this.callHelper("list_pop");else{let x=o(1);if(n==="remove_at")this.getLocal(c),this.getLocal(x),this.callHelper("list_remove");else{this.expr(s[2]);let T=this.declareTemp(u);return this.setLocal(T),this.getLocal(c),this.getLocal(x),this.getLocal(T),u==="Float"?this.op(189):(u==="Bool"||this.isHeap(u))&&this.op(173),this.callHelper("list_insert"),this.getLocal(c),this.dropTop(i[0]),!0}}u==="Float"?this.op(191):(u==="Bool"||this.isHeap(u))&&this.op(167);let g=this.declareTemp(u);return this.setLocal(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="reverse"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(i[0])),32),this.callHelper("list_new");let g=this.declareTemp(i[0]);this.setLocal(g);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.getLocal(c),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(x),this.blockVoid(),this.loopVoid(),this.getLocal(x),this.i64(0n),this.op(83),this.brIf(1);let T=this.emitLoadListElem(c,x,u);return this.emitPushListElem(g,T,u),this.getLocal(x),this.i64(1n),this.op(125),this.setLocal(x),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="sort"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]),g=u==="Int"||u==="IntLit"?0:u==="Float"?1:2;this.getLocal(c),this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_sort");let x=this.declareTemp(i[0]);return this.setLocal(x),this.getLocal(c),this.dropTop(i[0]),this.getLocal(x),!0}if(n==="find"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]);this.expr(s[1]);let g=i[1],x=this.declareTemp(g);this.setLocal(x);let T=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(-1n),this.setLocal(T);let S=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(S),this.blockVoid(),this.loopVoid(),this.getLocal(S),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let I=this.emitLoadListElem(c,S,u);this.callClosure(x,g,[{idx:I,type:u}]);let w=this.declareTemp("Bool");return this.setLocal(w),this.isHeap(u)&&(this.getLocal(I),this.dropTop(u)),this.getLocal(w),this.ifVoid(),this.getLocal(S),this.setLocal(T),this.br(2),this.end(),this.getLocal(S),this.i64(1n),this.op(124),this.setLocal(S),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(T),!0}if(n==="sort_by"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let u=K(i[0]);this.expr(s[1]);let g=i[1],x=this.declareTemp(g);this.setLocal(x),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(i[0])),32),this.callHelper("list_new");let T=this.declareTemp(i[0]);this.setLocal(T);let S=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(0n),this.setLocal(S),this.blockVoid(),this.loopVoid(),this.getLocal(S),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let I=this.emitLoadListElem(c,S,u);this.emitPushListElem(T,I,u),this.getLocal(S),this.i64(1n),this.op(124),this.setLocal(S),this.br(0),this.end(),this.end();let w=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.i64(1n),this.setLocal(w);let $=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let _=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let A=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let B=this.declareTemp("Int");this.locals[this.locals.length-1]=v;let ot=this.declareTemp("Bool");this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(T),this.callHelper("list_len"),this.op(89),this.brIf(1),this.getLocal(w),this.setLocal($),this.blockVoid(),this.loopVoid(),this.getLocal($),this.i64(0n),this.op(87),this.brIf(1),this.getLocal(T),this.w.load32(16),this.getLocal($),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(_),this.getLocal(_),this.w.load64(0),this.setLocal(A),this.getLocal(_),this.i32(8),this.op(107),this.w.load64(0),this.setLocal(B);let W=A,rt=B;return u==="Float"?(this.getLocal(A),this.op(191),W=this.declareTemp("Float"),this.setLocal(W),this.getLocal(B),this.op(191),rt=this.declareTemp("Float"),this.setLocal(rt)):(u==="Bool"||this.isHeap(u))&&(this.getLocal(A),this.op(167),W=this.declareTemp(u),this.setLocal(W),this.getLocal(B),this.op(167),rt=this.declareTemp(u),this.setLocal(rt)),this.callClosure(x,g,[{idx:W,type:u},{idx:rt,type:u}]),this.setLocal(ot),this.getLocal(ot),this.op(69),this.brIf(1),this.getLocal(_),this.getLocal(B),this.w.store64(0),this.getLocal(_),this.i32(8),this.op(107),this.getLocal(A),this.w.store64(0),this.getLocal($),this.i64(1n),this.op(125),this.setLocal($),this.br(0),this.end(),this.end(),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(T),!0}if(n==="abs"){if(i[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let c=this.declareTemp("Int");this.setLocal(c),this.getLocal(c),this.i64(0n),this.op(83),this.ifResult(v),this.i64(0n),this.getLocal(c),this.op(125),this.elseOp(),this.getLocal(c),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let c=i[0]==="Float"?"Float":"Int",u=c==="Float"?e(0):o(0),g=c==="Float"?e(1):o(1);return this.getLocal(u),this.getLocal(g),this.getLocal(u),this.getLocal(g),c==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let c=e(0),u=e(1);return this.getLocal(c),this.getLocal(u),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(t){if(t.name==="panic"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(t.name==="eq"){let s=t.argTypes[0];this.expr(t.args[0]);let i=this.declareTemp(s);this.setLocal(i),this.expr(t.args[1]);let r=this.declareTemp(s);this.setLocal(r),this.getLocal(i),this.getLocal(r),s==="Int"?this.op(81):s==="Float"?this.op(97):s==="Bool"?this.op(70):s==="String"?this.callHelper("eq"):s==="Unit"?this.i32(1):(this.op(16),this.w.uleb(this.ctx.eqIndex(s)));let o=this.declareTemp("Bool");this.setLocal(o),this.isHeap(s)&&(this.getLocal(i),this.dropTop(s),this.getLocal(r),this.dropTop(s)),this.getLocal(o);return}if(t.name==="hash"){let s=t.argTypes[0];this.expr(t.args[0]);let i=this.declareTemp(s);this.setLocal(i),s==="Int"?this.getLocal(i):s==="Float"?(this.getLocal(i),this.op(189)):s==="Bool"?(this.getLocal(i),this.op(173)):s==="String"?(this.getLocal(i),this.callHelper("str_hash")):s==="Unit"?this.i64(0n):(this.getLocal(i),this.op(16),this.w.uleb(this.ctx.hashIndex(s)));let r=this.declareTemp("Int");this.setLocal(r),this.isHeap(s)&&(this.getLocal(i),this.dropTop(s)),this.getLocal(r);return}if(this.extendedBuiltin(t))return;let n=t.argTypes[0];if(t.name==="assert"){this.expr(t.args[0]),this.op(69),this.op(4,64),t.args[1]?this.expr(t.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(t.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(t.name==="len"){this.expr(t.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(s),this.dropTop(n),this.getLocal(i);return}if(t.name==="str"){if(n==="String"){this.expr(t.args[0]);return}if(n==="Int"){this.expr(t.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(t.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(t.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(t.name==="float"){if(n==="String"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let i=this.declareTemp("Float");this.setLocal(i),this.getLocal(s),this.dropTop("String"),this.getLocal(i);return}this.expr(t.args[0]),this.op(185);return}if(t.name==="int"){if(n==="String"){this.expr(t.args[0]);let i=this.declareTemp("String");this.setLocal(i),this.getLocal(i),this.callImport("parse_i64");let r=this.declareTemp("Int");this.setLocal(r),this.getLocal(i),this.dropTop("String"),this.getLocal(r);return}let s=this.declareTemp("Float");this.expr(t.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${t.name} reached the Wasm back end`)}callClosure(t,n,s){this.getLocal(t);for(let i of s)this.getLocal(i.idx);this.getLocal(t),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}emitLoadListElem(t,n,s){this.getLocal(t),this.getLocal(n),this.callHelper("list_at");let i=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(i);let r=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(i),this.w.load32(0),this.cloneTop(s)):(this.getLocal(i),this.emitLoadAt(s)),this.setLocal(r),r}emitPushListElem(t,n,s){this.getLocal(t),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(t){this.expr(t.list);let n=this.declareTemp(P(t.list));this.setLocal(n);let s=-1;t.kind==="fold"&&(s=this.declareTemp(t.accType),this.expr(t.init),this.setLocal(s)),this.expr(t.fn);let i=this.declareTemp(t.fnType);if(this.setLocal(i),t.kind==="map"||t.kind==="filter"){this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("list_new");let p=this.declareTemp(t.type);this.setLocal(p);let d=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(d),this.blockVoid(),this.loopVoid(),this.getLocal(d),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let c=this.emitLoadListElem(n,d,t.elemType);if(this.callClosure(i,t.fnType,[{idx:c,type:t.elemType}]),t.kind==="map"){let u=this.declareTemp(t.outType);this.setLocal(u),this.isHeap(t.elemType)&&(this.getLocal(c),this.dropTop(t.elemType)),this.emitPushListElem(p,u,t.outType)}else{let u=this.declareTemp("Bool");this.setLocal(u),this.getLocal(u),this.ifVoid(),this.emitPushListElem(p,c,t.elemType),this.isHeap(t.elemType)&&(this.op(5),this.getLocal(c),this.dropTop(t.elemType)),this.end()}this.getLocal(d),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(d),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(P(t.list)),this.getLocal(p);return}let r=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.op(66),this.w.sleb(0n,64),this.setLocal(r),this.blockVoid(),this.loopVoid(),this.getLocal(r),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let o=this.emitLoadListElem(n,r,t.elemType);this.callClosure(i,t.fnType,[{idx:s,type:t.accType},{idx:o,type:t.elemType}]);let e=this.declareTemp(t.accType);this.setLocal(e),this.isHeap(t.accType)&&(this.getLocal(s),this.dropTop(t.accType)),this.getLocal(e),this.setLocal(s),this.isHeap(t.elemType)&&(this.getLocal(o),this.dropTop(t.elemType)),this.getLocal(r),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(r),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(P(t.list)),this.getLocal(s)}collection(t){let n=t.keyType,s=t.valueType,i=this.isHeap(n),r=this.isHeap(s);if(t.op==="new"){let I=In(n);if(this.i64(BigInt(I)),I===3){let w=this.ctx.keyTablePos(n);if(!w)throw new Error(`internal error: missing key table entry for ${n}`);this.op(65),this.w.sleb(BigInt(w.hashTablePos),32),this.op(65),this.w.sleb(BigInt(w.eqTablePos),32)}else this.op(65),this.w.sleb(0n,32),this.op(65),this.w.sleb(0n,32);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("map_new");return}let o=P(t.base);this.expr(t.base);let e=this.declareTemp(o);this.setLocal(e);let p=(I,w)=>{this.expr(I);let $=this.declareTemp(w==="Unit"?"Int":w);return w==="Unit"&&this.i64(0n),this.setLocal($),$},d=(I,w)=>{w==="Unit"?this.i64(0n):w==="Int"?this.getLocal(I):w==="Float"?(this.getLocal(I),this.op(189)):w==="Bool"||w==="String"||this.isHeap(w)?(w==="Bool"||w==="String"||this.isHeap(w))&&(w==="Bool"?(this.getLocal(I),this.op(173)):(w==="String"||this.isHeap(w))&&(this.getLocal(I),this.op(173))):this.i64(0n)},c=(I,w)=>{let $=p(I,w),_=this.declareTemp("Int");return d($,w),this.setLocal(_),{typed:$,bits:_}},u=(I,w)=>{w!=="Unit"&&this.isHeap(w)&&(this.getLocal(I),this.dropTop(w))},g=(I,w,$)=>{if(w==="Unit"){let A=this.declareTemp("Int");return this.i64(0n),this.setLocal(A),A}let _=this.declareTemp(w);return this.getLocal(e),this.w.load64(I),w==="Int"||(w==="Float"?this.op(191):(w==="Bool"||this.isHeap(w))&&(this.op(167),$&&this.isHeap(w)&&this.cloneTop(w))),this.setLocal(_),_},x=()=>{if(i){let I=this.declareTemp(n);this.getLocal(e),this.w.load64(56),this.op(167),this.setLocal(I),this.getLocal(I),this.dropTop(n)}},T=(I,w,$)=>{let _=this.declareTemp(t.type);this.i32(ue(this.mod,t.type)),this.callHelper("alloc"),this.setLocal(_),this.stampKind(_,this.ctx.typeKind(t.type)),this.getLocal(I),this.ifVoid(),this.getLocal(_),this.i32(0),this.w.store32(0);let A=w();return this.getLocal(_),this.i32(H),this.op(106),$==="Unit"?this.i64(0n):this.getLocal(A),$==="Unit"?this.w.store64(0):this.emitStoreAt($),this.elseOp(),this.getLocal(_),this.i32(1),this.w.store32(0),this.getLocal(_),this.i32(H),this.op(106),this.i64(0n),this.w.store64(0),this.end(),_},S=()=>{this.getLocal(e),this.dropTop(o)};if(t.op==="insert"||t.op==="add"){let I=c(t.args[0],n),w=0,$=0;if(t.op==="insert"){let A=c(t.args[1],s);w=A.bits,$=A.typed}else w=this.declareTemp("Int"),this.i64(1n),this.setLocal(w);this.getLocal(e),this.getLocal(I.bits),this.getLocal(w),this.callHelper("map_insert");let _=this.declareTemp("Bool");if(this.setLocal(_),this.getLocal(_),this.ifVoid(),u(I.typed,n),t.op==="insert"&&r){let A=g(64,s,!1);u(A,s)}this.end(),t.op,S();return}if(t.op==="get"){let I=c(t.args[0],n);this.getLocal(e),this.getLocal(I.bits),this.callHelper("map_get");let w=this.declareTemp("Bool");this.setLocal(w),u(I.typed,n);let $=T(w,()=>g(72,s,!0),s);S(),this.getLocal($);return}if(t.op==="get_or"){let I=c(t.args[0],n),w=p(t.args[1],s);this.getLocal(e),this.getLocal(I.bits),this.callHelper("map_get");let $=this.declareTemp("Bool");this.setLocal($);let _=this.declareTemp(s==="Unit"?"Int":s);this.getLocal($),this.ifVoid();let A=g(72,s,!0);this.getLocal(A),this.setLocal(_),u(w,s),this.elseOp(),this.getLocal(w),this.setLocal(_),this.end(),u(I.typed,n),S(),this.getLocal(_);return}if(t.op==="remove"){let I=c(t.args[0],n);this.getLocal(e),this.getLocal(I.bits),this.callHelper("map_remove");let w=this.declareTemp("Bool");if(this.setLocal(w),u(I.typed,n),t.container==="map"){let $=T(w,()=>(x(),g(64,s,!1)),s);S(),this.getLocal($)}else this.getLocal(w),this.ifVoid(),x(),this.end(),S(),this.getLocal(w);return}if(t.op==="contains"){let I=c(t.args[0],n);this.getLocal(e),this.getLocal(I.bits),this.callHelper("map_find"),this.op(69),this.op(69);let w=this.declareTemp("Bool");this.setLocal(w),u(I.typed,n),S(),this.getLocal(w);return}if(t.op==="length"){this.getLocal(e),this.callHelper("map_len");let I=this.declareTemp("Int");this.setLocal(I),S(),this.getLocal(I);return}if(t.op==="is_empty"){this.getLocal(e),this.callHelper("map_len"),this.i64(0n),this.op(81);let I=this.declareTemp("Bool");this.setLocal(I),S(),this.getLocal(I);return}if(t.op==="clear"){let I=this.declareTemp("Int"),w=this.declareTemp("Int");this.getLocal(e),this.w.load64(0),this.setLocal(I),i&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(I),this.op(89),this.brIf(1),this.getLocal(e),this.w.load64(16),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(n),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end()),t.container==="map"&&r&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(I),this.op(89),this.brIf(1),this.getLocal(e),this.w.load64(24),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end());for(let $ of[16,24,32]){let _=this.declareTemp("Bool");this.getLocal(e),this.w.load64($),this.op(167),this.setLocal(_),this.getLocal(_),this.ifVoid(),this.getLocal(_),this.callHelper("free_raw"),this.end()}for(let $ of[0,8,16,24,32,40])this.getLocal(e),this.i64(0n),this.w.store64($);S();return}if(t.op==="keys"||t.op==="values"||t.op==="to_list"){let I=t.op==="values"?1:0,w=t.op==="values"?s:n;this.getLocal(e),this.i32(I),this.i32(this.isHeap(w)?1:0),this.callHelper("map_collect");let $=this.declareTemp(t.type);this.setLocal($),this.stampKind($,this.ctx.typeKind(t.type)),S(),this.getLocal($);return}throw new Error(`internal error: unknown collection op ${t.op}`)}expr(t){switch(t.kind){case"int":this.op(66),this.w.sleb(t.value,64);return;case"float":this.op(68),this.w.f64(t.value);return;case"bool":this.op(65),this.w.sleb(t.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(t.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(t.name);this.getLocal(n),this.isHeap(t.type)&&this.cloneTop(t.type);return}case"call":{let n=[];for(let i of t.args){let r=P(i);this.expr(i);let o=this.declareTemp(r);this.setLocal(o),n.push({idx:o,type:r})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(t.name));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let r=n[i];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}s!==null&&this.getLocal(s);return}case"print":{if(t.argType==="String"){this.expr(t.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(t.argType);if(!n)throw new Error(`internal error: no print import for ${t.argType}`);this.expr(t.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(t.op==="-"){t.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(t.operand),this.op(125)):(this.expr(t.operand),this.op(154));return}this.expr(t.operand),this.op(69);return}case"binary":this.binary(t);return;case"builtin":this.builtin(t);return;case"collection":this.collection(t);return;case"struct_lit":{let n=Sn(this.mod,t.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.stampKind(s,this.ctx.typeKind(t.type));for(let i of t.fields){let r=i.type;this.expr(i.value);let o=this.declareTemp(r);this.setLocal(o),this.getLocal(s);let e=ie(this.mod,t.name,i.name);e!==0&&(this.op(65),this.w.sleb(BigInt(e),32),this.op(106)),this.getLocal(o),this.emitStoreAt(r)}this.getLocal(s);return}case"field":{let n=P(t.base),s=hs(this.mod,n,t.field),i=ie(this.mod,n,t.field);if(this.isBorrowableBase(t.base)){t.base.kind==="var"?this.getLocal(this.lookup(t.base.name)):this.emitBaseStructPtr(t.base),i!==0&&(this.op(65),this.w.sleb(BigInt(i),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(t.base);let r=this.declareTemp(n);this.setLocal(r),this.isHeap(s)?(this.getLocal(r),this.w.load32(i),this.cloneTop(s)):(this.getLocal(r),s==="Int"?this.w.load64(i):s==="Float"?this.w.loadF64(i):this.w.load32(i));let o=this.declareTemp(s);this.setLocal(o),this.getLocal(r),this.dropTop(n),this.getLocal(o);return}case"variant":{let n=ue(this.mod,t.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.stampKind(s,this.ctx.typeKind(t.type)),this.getLocal(s),this.op(65),this.w.sleb(BigInt(t.variantIndex),32),this.w.store32(0);for(let i=0;i<t.args.length;i++){let r=t.args[i],o=P(r);this.expr(r);let e=this.declareTemp(o);this.setLocal(e),this.getLocal(s);let p=H*(1+i);this.op(65),this.w.sleb(BigInt(p),32),this.op(106),this.getLocal(e),this.emitStoreAt(o)}this.getLocal(s);return}case"match":this.match(t);return;case"try":{this.expr(t.expr);let n=this.declareTemp(t.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(t.type)?(this.getLocal(n),this.w.load32(H),this.cloneTop(t.type)):t.type==="Int"?(this.getLocal(n),this.w.load64(H)):t.type==="Float"?(this.getLocal(n),this.w.loadF64(H)):(this.getLocal(n),this.w.load32(H));let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.enumName),this.getLocal(s);return}case"if_expr":{this.expr(t.cond);let n=t.type==="Int"?v:t.type==="Float"?ht:t.type==="Unit"?64:m;this.op(4,n),this.expr(t.thenExpr),this.op(5),this.expr(t.elseExpr),this.op(11);return}case"list":{this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("list_new");let n=this.declareTemp(t.type);this.setLocal(n);for(let s of t.elems){let i=t.elemType;this.expr(s);let r=this.declareTemp(i);this.setLocal(r),this.getLocal(n),this.getLocal(r),i==="Int"||(i==="Float"?this.op(189):i==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(t.base);n?this.emitBorrowedHeapPtr(t.base):this.expr(t.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(t.index);let i=this.declareTemp("Int");this.locals[this.locals.length-1]=v,this.setLocal(i),this.emitIndexAddress(s,i);let r=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(r),this.isHeap(t.elemType)){this.getLocal(r),this.w.load32(0),this.cloneTop(t.elemType);let o=this.declareTemp(t.elemType);this.setLocal(o),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(o)}else{this.getLocal(r),this.emitLoadAt(t.elemType);let o=this.declareTemp(t.elemType);this.setLocal(o),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(o)}return}case"io":throw new Error("internal error: io call reached the Wasm back end");case"web":{if(t.op==="fetch"){let i=[];for(let r of t.args){let o=P(r);this.expr(r);let e=this.declareTemp(o);this.setLocal(e),i.push({idx:e,type:o})}this.getLocal(i[0].idx),i.length===4?this.getLocal(i[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(i[1].idx),this.getLocal(i[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(i[0].idx),this.dropTop("String");return}if(t.op==="set_timeout"||t.op==="set_interval"){let i=[];for(let o of t.args){let e=P(o);this.expr(o);let p=this.declareTemp(e);this.setLocal(p),i.push({idx:p,type:e})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(Dt(t.op)));let r=this.declareTemp(t.type);this.setLocal(r),this.getLocal(r);return}if(t.op==="on_closure"){let i=[];for(let o of t.args){let e=P(o);this.expr(o);let p=this.declareTemp(e);this.setLocal(p),i.push({idx:p,type:e})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.getLocal(i[2].idx);let r=Mt(i[2].type).params.length;this.op(65),this.w.sleb(BigInt(r),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(i[1].idx),this.dropTop("String");return}let n=[];for(let i of t.args){let r=P(i);this.expr(i);let o=this.declareTemp(r);this.setLocal(o),n.push({idx:o,type:r})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.importIndex(Dt(t.op)));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let r=n[i];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let r of t.captures){this.expr(r.value);let o=this.declareTemp(r.type);this.setLocal(o),n.push({idx:o,type:r.type})}this.op(65),this.w.sleb(BigInt(H*(2+t.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.stampKind(s,this.ctx.closureKind(t.fnName));let i=this.ctx.closureInfo(t.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.drop),32),this.w.store32(H);for(let r=0;r<n.length;r++){let o=t.captures[r];this.getLocal(s);let e=H*(2+r);e!==0&&(this.op(65),this.w.sleb(BigInt(e),32),this.op(106)),this.getLocal(n[r].idx),this.emitStoreAt(o.type)}this.getLocal(s);return}case"call_fn":{this.expr(t.callee);let n=this.declareTemp(t.fnType);this.setLocal(n);let s=[];for(let r of t.args){let o=P(r);this.expr(r);let e=this.declareTemp(o);this.setLocal(e),s.push({idx:e,type:o})}this.callClosure(n,t.fnType,s);let i=null;t.type!=="Unit"&&(i=this.declareTemp(t.type),this.setLocal(i));for(let r=s.length-1;r>=0;r--){let o=s[r];this.isHeap(o.type)&&(this.getLocal(o.idx),this.dropTop(o.type))}this.getLocal(n),this.dropTop(t.fnType),i!==null&&this.getLocal(i);return}case"map":case"filter":case"fold":this.fnBuiltin(t);return;case"push":{let n=P(t.list);this.expr(t.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(t.value);let i=this.declareTemp(t.elemType);this.setLocal(i),this.getLocal(s),this.getLocal(i),t.elemType==="Float"?this.op(189):t.elemType==="Bool"?this.op(173):this.isHeap(t.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let t=[],n=0;for(;n<this.locals.length;){let r=this.locals[n],o=1;for(;n+o<this.locals.length&&this.locals[n+o]===r;)o++;let e=new Z;e.uleb(o),e.byte(r),t.push(e.bytes),n+=o}let s=new Z;s.vec(t),s.raw(this.w.bytes),s.byte(11);let i=new Z;return i.uleb(s.bytes.length),i.raw(s.bytes),i.bytes}};function $n(h){h.lget(0),h.op(69),h.ifVoid(),h.op(15),h.end(),h.lget(0),h.i32(nt),h.op(107),h.load32(0),h.lset(1),h.lget(1),h.i32(0),h.op(72),h.ifVoid(),h.op(15),h.end(),h.lget(1),h.i32(1),h.op(107),h.lset(1),h.lget(0),h.i32(nt),h.op(107),h.lget(1),h.store32(0),h.lget(1),h.ifVoid(),h.op(15),h.end()}function Ln(h,t,n,s,i,r,o,e){n==="Int"||n==="Float"?(h.lget(i),h.lget(s),h.load64(r),h.store64(r)):n==="Bool"?(h.lget(i),h.lget(s),h.load32(r),h.store32(r)):pt(n,t)||yt(n,t)?(h.lget(i),h.lget(s),h.load32(r),h.call(o(n)),h.store32(r)):(n==="String"||n.startsWith("List<")||kt(n))&&(h.lget(i),h.lget(s),h.load32(r),h.call(e),h.store32(r))}function Fn(h){cs(h);let t=new Set,n=!1,s=!1,i=!1,r=!1,o=!1,e=!1,p=!1,d=new Set,c=new Set,u=new Map,g=[],x=16,T=a=>{let l=u.get(a);if(l!==void 0)return l;let E=new TextEncoder().encode(a),y=4+E.length+1,b=x,N=b+nt,O=[];O.push(255,255,255,255),O.push(y&255,y>>>8&255,y>>>16&255,y>>>24&255),O.push(0,0,0,0,0,0,0,0);let J=E.length;O.push(J&255,J>>>8&255,J>>>16&255,J>>>24&255);for(let Q of E)O.push(Q);return O.push(0),u.set(a,N),g.push({ptr:b,bytes:O}),x=b+O.length+7&-8,N},S=T("true"),I=T("false"),w=new Set,$=new Set,_=a=>{if($.has(a))return;$.add(a),it(a,h)&&w.add(a);let l=K(a);if(l!==null&&_(l),xt(a)){let N=St(a);N&&(_(N.key),_(N.value))}let E=zt(a);if(E!==null&&_(E),kt(a)){let N=Mt(a);for(let O of N.params)_(O);_(N.ret)}let y=Tt(h,a);if(y)for(let N of y.fields)_(N.type);let b=Ot(h,a);if(b)for(let N of b.variants)for(let O of N.fields)_(O)},A=new Map,B=a=>{switch(a.kind){case"closure":{let l=h.functions.find(E=>E.name===a.fnName);if(!l)throw new Error(`internal error: closure target ${a.fnName} not found`);A.set(a.fnName,l),_(a.fnType),_(a.type);for(let E of a.captures)_(E.type),B(E.value);return}case"call_fn":_(a.fnType),_(a.type),B(a.callee);for(let l of a.args)B(l);return;case"map":case"filter":_(a.type),_(a.fnType),_(a.elemType),a.kind==="map"&&_(a.outType),B(a.list),B(a.fn);return;case"fold":_(a.type),_(a.fnType),_(a.elemType),_(a.accType),B(a.list),B(a.init),B(a.fn);return;case"string":T(a.value),_("String");return;case"int":_("Int");return;case"float":_("Float");return;case"bool":_("Bool");return;case"var":_(a.type);return;case"print":t.add(a.argType),_(a.argType),B(a.arg);return;case"call":_(a.type),a.args.forEach(B);return;case"unary":_(a.type),_(a.operandType),B(a.operand);return;case"binary":_(a.type),_(a.operandType),B(a.left),B(a.right);return;case"builtin":{a.name==="str"&&a.argTypes[0]==="Float"&&(n=!0),a.name==="int"&&a.argTypes[0]==="String"&&(s=!0),a.name==="float"&&a.argTypes[0]==="String"&&(i=!0),(a.name==="parse_int"||a.name==="parse_int_or")&&(s=!0,r=!0,T("invalid integer")),(a.name==="parse_float"||a.name==="parse_float_or")&&(i=!0,o=!0,T("invalid float")),a.name==="panic"&&(e=!0),a.name==="from_float"&&(n=!0),a.name==="assert"&&(p=!0);let l=as[a.name];l&&d.add(l),a.name==="slice"&&a.argTypes[0]==="String"&&d.add("str_slice"),(a.name==="contains"||a.name==="index_of")&&(a.argTypes[0]==="String"?d.add(a.name==="contains"?"str_contains":"str_index_of"):d.add("list_index_of")),_(a.type);for(let E of a.argTypes)_(E);a.args.forEach(B);return}case"web":c.add(a.op),_(a.type);for(let l of a.args)B(l);return;case"io":_(a.type);for(let l of a.args)B(l);return;case"struct_lit":_(a.type);for(let l of a.fields)_(l.type),B(l.value);return;case"field":_(a.type),B(a.base);return;case"variant":_(a.type);for(let l of a.args)B(l);return;case"try":_(a.enumName),_(a.type),B(a.expr);return;case"match":_(a.scrutineeType),_(a.type),B(a.scrutinee);for(let l of a.arms){for(let E of l.bindings)_(E.type);B(l.body)}return;case"list":_(a.type),_(a.elemType);for(let l of a.elems)B(l);return;case"index":_(a.baseType),_(a.elemType),_(a.type),B(a.base),B(a.index);return;case"if_expr":_(a.type),B(a.cond),B(a.thenExpr),B(a.elseExpr);return;case"push":_(P(a.list)),_(a.elemType),B(a.list),B(a.value);return;case"collection":_(a.type),_(a.keyType),_(a.valueType),a.base&&B(a.base);for(let l of a.args)B(l);return}},ot=a=>{for(let l of a.stmts)switch(l.kind){case"let":_(l.type),B(l.init);break;case"assign":_(l.type),B(l.value);break;case"field_assign":_(l.fieldType),B(l.target),B(l.value);break;case"if":B(l.cond),ot(l.then),l.else&&ot(l.else);break;case"while":B(l.cond),ot(l.body);break;case"for":_(P(l.iterable)),_(l.varType),B(l.iterable),ot(l.body);break;case"return":_(l.valueType),l.value&&B(l.value);break;case"expr":B(l.expr);break;default:break}};for(let a of h.structs)for(let l of a.fields)_(l.type);for(let a of h.enums)for(let l of a.variants)for(let E of l.fields)_(E);for(let a of h.functions){_(a.returnType);for(let l of a.params)_(l.type);if(a.captures)for(let l of a.captures)_(l.type);ot(a.body)}let W=[],rt=new Map,C=(a,l)=>{let E=`${a.join(",")}=>${l.join(",")}`,y=rt.get(E);if(y!==void 0)return y;let b=W.length;return W.push({params:a,results:l}),rt.set(E,b),b},wt=[],Ce=new Map,Ve=new Map,at=(a,l,E)=>{let y=C(l,E);Ve.set(a,wt.length),wt.push({mod:"env",name:a,typeIdx:y})};for(let a of["Int","Float","Bool","String"]){if(!t.has(a))continue;let l=ls[a];at(l.name,l.params,l.results),Ce.set(a,l.name)}n&&at("str_f64",[ht],[m]),s&&at("parse_i64",[m],[v]),i&&at("parse_f64",[m],[ht]),r&&at("parse_i64_ok",[m],[m]),o&&at("parse_f64_ok",[m],[m]),e&&at("panic",[m],[]),p&&at("assert_fail",[m,v],[]);for(let a of d){let l=Fe[a];at(a,l.params,l.results)}let Un=new Set(Ie);for(let a of xn){if(!c.has(a)||Un.has(a))continue;let l=Lt[a],E=N=>N==="String"||N==="Bool"?m:N==="Node"||N==="Int"?v:0,y=l.params.map(E),b=l.ret==="Unit"?[]:[E(l.ret)];at(Dt(a),y,b)}if(c.has("on_closure")){let a=Fe.web_on_closure;at("web_on_closure",a.params,a.results)}for(let a of Ie){if(!c.has(a))continue;let l=Fe[Dt(a)];at(Dt(a),l.params,l.results)}let Re=wt.length,je={alloc:C([m],[m]),free_raw:C([m],[]),retain:C([m],[m]),drop_string:C([m],[]),str_hash:C([m],[v]),memcpy:C([m,m,m],[]),concat:C([m,m],[m]),eq:C([m,m],[m]),from_i64:C([v],[m]),from_bool:C([m],[m]),list_new:C([m],[m]),list_push:C([m,v],[]),list_len:C([m],[v]),list_at:C([m,v],[m]),list_pop:C([m],[v]),list_insert:C([m,v,v],[]),list_remove:C([m,v],[v]),drop_closure:C([m],[]),map_new:C([v,m,m,m],[m]),map_hash:C([m,v],[v]),map_find:C([m,v],[m]),map_grow:C([m],[]),map_insert:C([m,v,v],[m]),map_get:C([m,v],[m]),map_remove:C([m,v],[m]),map_len:C([m],[v]),map_collect:C([m,m,m],[m])},D={};de.forEach((a,l)=>{D[a]=Re+l});let dt=[...w].filter(a=>a!=="String"&&!kt(a)).sort(),Je=Re+de.length,ge=new Map;ge.set("String",D.drop_string),dt.forEach((a,l)=>ge.set(a,Je+l));let Ct=a=>{if(kt(a))return D.drop_closure;let l=ge.get(a);if(l===void 0)throw new Error(`internal error: no drop function for ${a}`);return l},Qt=[...h.structs.map(a=>a.name),...h.enums.map(a=>a.name)],Ae=Je+dt.length,Ue=new Map;Qt.forEach((a,l)=>Ue.set(a,Ae+l));let xe=a=>{let l=Ue.get(a);if(l===void 0)throw new Error(`internal error: no clone function for ${a}`);return l},_t=[...w].filter(a=>a!=="String").sort(),He=Ae+Qt.length,qe=He+_t.length,ye=new Map,be=new Map;_t.forEach((a,l)=>{ye.set(a,He+l),be.set(a,qe+l)});let Hn=C([m,m],[m]),qn=C([m],[v]),oe=qe+_t.length,te=oe+1,Ke=te+1,We=Ke+1,De=We+1,ze=C([m,m],[]),Kn=C([m],[]),Ge=C([],[]),Wn=dt.length+Qt.length+_t.length*2+5,Xe=De+1,Ze=new Map,vt=new Map;for(let a=0;a<h.functions.length;a++){let l=h.functions[a],E=[];(l.captures?.length??0)>0&&E.push(m);for(let b of l.params){let N=Gt(b.type,h);if(N===null)throw new Error(`internal error: bad parameter type in ${l.name}`);E.push(N)}let y=Gt(l.returnType,h);Ze.set(l.name,C(E,y===null?[]:[y])),vt.set(l.name,Xe+a)}let $t=[],Ye=new Map,Qe=new Map,lt=[],Et=Xe+h.functions.length,Dn=C([m],[]);for(let a of A.values()){let l=`fn(${a.params.map(mt=>mt.type).join(",")})->${a.returnType}`,E=[m];for(let mt of a.params){let Jt=Gt(mt.type,h);if(Jt===null)throw new Error(`internal error: bad closure parameter type in ${a.name}`);E.push(Jt)}let y=Gt(a.returnType,h);Qe.set(l,C(E,y===null?[]:[y]));let b=null,N=null;(a.captures?.length??0)===0&&(b=Et++,N=C(E,y===null?[]:[y]));let O=Et++,J=(a.captures?.length??0)>0?vt.get(a.name):b,Q=lt.length;lt.push(J);let ft=lt.length;lt.push(O),Ye.set(a.name,{call:Q,drop:ft}),$t.push({target:a,wrapperIdx:b,dropIdx:O,wrapperTypeIdx:N,fnType:l})}let zn=c.has("on_closure"),Ft=c.has("fetch"),Vt=zn||Ft||c.has("set_timeout")||c.has("set_interval"),ke=-1,we=-1,tn=null,en=null;Vt&&(ke=C([m],[]),we=C([m,v],[]),tn=Et++,en=Et++);let ve=-1,Te=-1,nn=null,sn=null;Ft&&(ve=C([m,v,m],[]),Te=C([m,m],[]),nn=Et++,sn=Et++);let rn=C([m],[v]),on=C([m,m],[m]),Nt=[];for(let a of w){let l=St(a),E=l?l.key:zt(a);E!=null&&pt(E,h)&&!Nt.includes(E)&&Nt.push(E)}Nt.sort();let an=new Map;for(let a of Nt){let l=Et++,E=Et++,y=lt.length;lt.push(l);let b=lt.length;lt.push(E),an.set(a,{hashTablePos:y,eqTablePos:b,hashIdx:l,eqIdx:E})}let Pt=new Map;Pt.set("String",1),dt.forEach((a,l)=>Pt.set(a,2+l));let ln=new Map;$t.forEach((a,l)=>ln.set(a.target.name,2+dt.length+l));let Gn=a=>Pt.get(a)??0,_e=x+7&-8,Xn=Math.max(1,Math.ceil((_e+4096)/65536)),ut=[];{let a=new Z;a.uleb(W.length);for(let l of W){a.byte(96),a.uleb(l.params.length);for(let E of l.params)a.byte(E);a.uleb(l.results.length);for(let E of l.results)a.byte(E)}ut.push({id:1,data:a.bytes})}if(wt.length>0){let a=new Z;a.uleb(wt.length);for(let l of wt)a.str(l.mod),a.str(l.name),a.byte(0),a.uleb(l.typeIdx);ut.push({id:2,data:a.bytes})}{let a=new Z,l=$t.reduce((b,N)=>b+(N.wrapperIdx!==null?1:0)+1,0);a.uleb(de.length+Wn+h.functions.length+l+(Vt?2:0)+(Ft?2:0)+Nt.length*2);for(let b of de)a.uleb(je[b]);let E=C([m],[]);for(let b=0;b<dt.length;b++)a.uleb(E);let y=C([m],[m]);for(let b=0;b<Qt.length;b++)a.uleb(y);for(let b=0;b<_t.length;b++)a.uleb(Hn);for(let b=0;b<_t.length;b++)a.uleb(qn);a.uleb(ze),a.uleb(ze),a.uleb(Kn),a.uleb(Ge),a.uleb(Ge);for(let b of h.functions)a.uleb(Ze.get(b.name));for(let b of $t)b.wrapperIdx!==null&&a.uleb(b.wrapperTypeIdx),a.uleb(E);Vt&&(a.uleb(ke),a.uleb(we)),Ft&&(a.uleb(ve),a.uleb(Te));for(let b=0;b<Nt.length;b++)a.uleb(rn),a.uleb(on);ut.push({id:3,data:a.bytes})}{let a=new Z;a.uleb(1),a.byte(112),a.byte(0),a.uleb(lt.length),ut.push({id:4,data:a.bytes})}{let a=new Z;a.uleb(1),a.byte(0),a.uleb(Xn),ut.push({id:5,data:a.bytes})}{let a=new Z;a.uleb(4),a.byte(m),a.byte(1),a.byte(65),a.sleb(BigInt(_e),32),a.byte(11);for(let l=1;l<=2;l++)a.byte(m),a.byte(1),a.byte(65),a.sleb(0n,32),a.byte(11);a.byte(m),a.byte(1),a.byte(65),a.sleb(1024n,32),a.byte(11),ut.push({id:6,data:a.bytes})}{let a=h.functions.filter(E=>!E.name.includes("$")&&!E.name.startsWith("__mod")),l=new Z;l.uleb(a.length+2+(Vt?3:0)+(Ft?2:0));for(let E of a)l.str(E.name),l.byte(0),l.uleb(vt.get(E.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(D.alloc),Vt&&(l.str("__vel_drop_closure"),l.byte(0),l.uleb(D.drop_closure),l.str("__vel_call_closure0"),l.byte(0),l.uleb(tn),l.str("__vel_call_closure1"),l.byte(0),l.uleb(en)),Ft&&(l.str("__vel_call_closure2is"),l.byte(0),l.uleb(nn),l.str("__vel_call_closure1s"),l.byte(0),l.uleb(sn)),ut.push({id:7,data:l.bytes})}if(lt.length>0){let a=new Z;a.uleb(1),a.uleb(0),a.byte(65),a.sleb(0n,32),a.byte(11),a.uleb(lt.length);for(let l of lt)a.uleb(l);ut.push({id:9,data:a.bytes})}let Y=[];for(let a of dt){let l=new j;if($n(l),pt(a,h))Tt(h,a).fields.forEach((J,Q)=>{it(J.type,h)&&(l.lget(0),l.load32(Q*H),l.call(Ct(J.type)))}),l.lget(0),l.call(D.free_raw);else if(yt(a,h)){let O=Ot(h,a);l.lget(0),l.load32(0),l.lset(2),O.variants.forEach((J,Q)=>{J.fields.length!==0&&(l.lget(2),l.i32(Q),l.op(70),l.ifVoid(),J.fields.forEach((ft,mt)=>{it(ft,h)&&(l.lget(0),l.load32(H*(1+mt)),l.call(Ct(ft)))}),l.end())}),l.lget(0),l.call(D.free_raw)}else if(xt(a)||bt(a)){let O=St(a),J=O?O.key:zt(a),Q=O?O.value:null,ft=(mt,Jt)=>{it(Jt,h)&&(l.i64(0n),l.lset(2),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(0),l.load64(0),l.op(89),l.brIf(1),l.lget(0),l.load64(mt),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.op(167),l.call(Ct(Jt)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end())};ft(16,J),Q!==null&&ft(24,Q);for(let mt of[16,24,32])l.lget(0),l.load64(mt),l.op(167),l.lset(3),l.lget(3),l.ifVoid(),l.lget(3),l.call(D.free_raw),l.end();l.lget(0),l.call(D.free_raw)}else{let O=K(a);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),it(O,h)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(Ct(O)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(D.free_raw),l.end(),l.lget(0),l.call(D.free_raw)}let E=yt(a,h),y=xt(a)||bt(a),b=!pt(a,h)&&!yt(a,h)&&!y,N=[m];E&&N.push(m),y&&N.push(v,m),b&&N.push(v,m,v),Y.push(M(N,l))}for(let a of Qt){let l=new j;if(pt(a,h)){let E=Tt(h,a);l.i32(Sn(h,a)),l.call(D.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(Pt.get(a)),l.store32(0),E.fields.forEach((y,b)=>{Ln(l,h,y.type,0,1,b*H,xe,D.retain)}),l.lget(1),Y.push(M([m],l))}else{let E=Ot(h,a);l.i32(ue(h,a)),l.call(D.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(Pt.get(a)),l.store32(0),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),E.variants.forEach((y,b)=>{y.fields.length!==0&&(l.lget(2),l.i32(b),l.op(70),l.ifVoid(),y.fields.forEach((N,O)=>{Ln(l,h,N,0,1,H*(1+O),xe,D.retain)}),l.end())}),l.lget(1),Y.push(M([m,m],l))}}let Rt=(a,l,E,y)=>{a.lget(E),l==="Int"?a.load64(y):l==="Float"?a.loadF64(y):a.load32(y)},Zn=(a,l,E,y)=>{E(),y(),l==="Int"?a.op(81):l==="Float"?a.op(97):l==="Bool"?a.op(70):l==="String"?a.call(D.eq):a.call(ye.get(l))},It=(a,l,E,y)=>{Zn(a,l,E,y),a.op(69),a.ifVoid(),a.i32(0),a.op(15),a.end()},ae=(a,l,E,y)=>{a.lget(E),l==="Int"?a.load64(y):l==="Float"?(a.loadF64(y),a.op(189)):l==="Bool"?(a.load32(y),a.op(173)):l==="String"?(a.load32(y),a.call(D.str_hash)):l==="Unit"?(a.op(26),a.i64(0n)):(a.load32(y),a.call(be.get(l)))},ee=(a,l)=>{a.lget(1),l(),a.op(133),a.i64(0x100000001b3n),a.op(126),a.lset(1)};for(let a of _t){let l=new j;if(pt(a,h)){let E=Tt(h,a),y=vt.get(`${a}$eq`);y!==void 0?(l.lget(0),l.lget(1),l.call(y)):(E.fields.forEach((b,N)=>{let O=N*H;It(l,b.type,()=>Rt(l,b.type,0,O),()=>Rt(l,b.type,1,O))}),l.i32(1)),Y.push(M([],l))}else if(yt(a,h)){let E=Ot(h,a);l.lget(0),l.load32(0),l.lget(1),l.load32(0),l.op(70),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),E.variants.forEach((y,b)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(b),l.op(70),l.ifVoid(),y.fields.forEach((N,O)=>{let J=H*(1+O);It(l,N,()=>Rt(l,N,0,J),()=>Rt(l,N,1,J))}),l.end())}),l.i32(1),Y.push(M([],l))}else if(xt(a)||bt(a)){let E=St(a),y=E?E.value:"Bool";l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(1),l.lget(4),l.call(D.map_find),l.lset(5),l.lget(5),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),l.lget(1),l.load64(24),l.op(167),l.lget(5),l.i32(1),l.op(107),l.op(173),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(7),y==="Int"?It(l,"Int",()=>{l.lget(6),l.load64(0)},()=>{l.lget(7),l.load64(0)}):y==="Float"?It(l,"Float",()=>{l.lget(6),l.loadF64(0)},()=>{l.lget(7),l.loadF64(0)}):y==="Bool"?It(l,"Bool",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):y==="String"?It(l,"String",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):It(l,y,()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),Y.push(M([v,v,v,m,m,m],l))}else if(kt(a))l.lget(0),l.lget(1),l.op(70),Y.push(M([],l));else{let E=K(a);l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.lget(1),l.load32(16),l.lset(5),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),It(l,E,()=>Rt(l,E,4,0),()=>Rt(l,E,5,0)),l.lget(4),l.i32(8),l.op(106),l.lset(4),l.lget(5),l.i32(8),l.op(106),l.lset(5),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),Y.push(M([v,v,m,m],l))}}for(let a of _t){let l=new j;if(pt(a,h)){let E=Tt(h,a),y=vt.get(`${a}$hash`);y!==void 0?(l.lget(0),l.call(y)):(l.i64(0x14650fb0739d0383n),l.lset(1),E.fields.forEach((b,N)=>{ee(l,()=>ae(l,b.type,0,N*H))}),l.lget(1)),Y.push(M([v],l))}else if(yt(a,h)){let E=Ot(h,a);l.i64(0x14650fb0739d0383n),l.lset(1),ee(l,()=>{l.lget(0),l.load32(0),l.op(173)}),E.variants.forEach((y,b)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(b),l.op(70),l.ifVoid(),y.fields.forEach((N,O)=>{ee(l,()=>ae(l,N,0,H*(1+O)))}),l.end())}),l.lget(1),Y.push(M([v],l))}else if(xt(a)||bt(a)){let E=St(a),y=E?E.value:"Bool";l.i64(0n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),ae(l,y,6,0),l.lset(5),l.lget(1),l.lget(0),l.lget(4),l.call(D.map_hash),l.lget(5),l.i64(0x9e3779b97f4a7c15n),l.op(126),l.op(133),l.op(124),l.lset(1),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.lget(1),l.lget(3),l.op(133),Y.push(M([v,v,v,v,v,m],l))}else if(kt(a))l.lget(0),l.op(173),Y.push(M([],l));else{let E=K(a);l.i64(0x14650fb0739d0383n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(4),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(5),ee(l,()=>ae(l,E,5,0)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),ee(l,()=>l.lget(3)),l.lget(1),Y.push(M([v,v,v,m,m],l))}}{{let a=new j;a.lget(0),a.op(69),a.ifVoid(),a.op(15),a.end(),a.lget(0),a.i32(-nt),a.op(106),a.lset(2),a.lget(2),a.load32(0),a.lset(3),a.lget(3),a.i32(0),a.op(72),a.ifVoid(),a.op(15),a.end(),a.lget(2),a.load32(8),a.lset(4),a.lget(4),a.i32(0),a.op(76),a.ifVoid(),a.op(15),a.end(),a.lget(1),a.i32(0),a.op(70),a.ifVoid(),a.lget(2),a.lget(2),a.load32(12),a.i32(1),a.op(107),a.store32(12),a.end(),a.lget(1),a.i32(1),a.op(70),a.ifVoid(),a.lget(2),a.load32(12),a.i32(-2147483648),a.op(113),a.op(69),a.ifVoid(),a.lget(2),a.lget(2),a.load32(12),a.i32(-2147483648),a.op(114),a.store32(12),a.lget(0),a.i32(1),a.call(te),a.end(),a.end(),a.lget(1),a.i32(2),a.op(70),a.ifVoid(),a.lget(2),a.load32(12),a.i32(-2147483648),a.op(113),a.ifVoid(),a.lget(2),a.lget(2),a.load32(0),a.i32(1),a.op(107),a.store32(0),a.end(),a.end(),Y.push(M([m,m,m],a))}{let a=new j,l=(y,b)=>{a.lget(0),a.i32(-8),a.op(106),a.load32(0),a.i32(y),a.op(70),a.ifVoid(),b(),a.op(15),a.end()},E=(y,b,N=!1)=>{a.lget(y),b&&(a.i32(b),a.op(106)),N?(a.load64(0),a.op(167)):a.load32(0),a.lget(1),a.call(oe)};l(1,()=>{});for(let y of dt){let b=Pt.get(y);if(pt(y,h)){let N=Tt(h,y);l(b,()=>{N.fields.forEach((O,J)=>{it(O.type,h)&&E(0,J*H)})})}else if(yt(y,h)){let N=Ot(h,y);l(b,()=>{a.lget(0),a.load32(0),a.lset(2),N.variants.forEach((O,J)=>{O.fields.every(Q=>!it(Q,h))||(a.lget(2),a.i32(J),a.op(70),a.ifVoid(),O.fields.forEach((Q,ft)=>{it(Q,h)&&E(0,H*(1+ft))}),a.end())})})}else if(xt(y)||bt(y)){let N=St(y),O=N?N.key:zt(y),J=N?N.value:null;l(b,()=>{a.i64(0n),a.lset(3),a.blockVoid(),a.loopVoid(),a.lget(3),a.lget(0),a.load64(0),a.op(89),a.brIf(1);let Q=(ft,mt)=>{it(mt,h)&&(a.lget(0),a.load64(ft),a.op(167),a.lset(4),a.lget(4),a.lget(3),a.i64(8n),a.op(126),a.op(167),a.op(106),a.load32(0),a.lget(1),a.call(oe))};Q(16,O),J!==null&&Q(24,J),a.lget(3),a.i64(1n),a.op(124),a.lset(3),a.br(0),a.end(),a.end()})}else{let N=K(y);l(b,()=>{a.lget(0),a.load64(0),a.lset(5),a.lget(0),a.load32(16),a.lset(6),it(N,h)&&(a.i64(0n),a.lset(3),a.blockVoid(),a.loopVoid(),a.lget(3),a.lget(5),a.op(89),a.brIf(1),a.lget(6),a.lget(3),a.i64(8n),a.op(126),a.op(167),a.op(106),a.load32(0),a.lget(1),a.call(oe),a.lget(3),a.i64(1n),a.op(124),a.lset(3),a.br(0),a.end(),a.end())})}}$t.forEach((y,b)=>{let N=2+dt.length+b;l(N,()=>{(y.target.captures??[]).forEach((J,Q)=>{it(J.type,h)&&E(0,H*(2+Q))})})}),Y.push(M([m,v,m,v,m],a))}{let a=new j;a.lget(0),a.i32(-8),a.op(106),a.load32(0),a.lset(1);let l=y=>{a.lget(y),a.call(D.free_raw)},E=(y,b)=>{a.lget(1),a.i32(y),a.op(70),a.ifVoid(),b(),a.op(15),a.end()};E(1,()=>l(0));for(let y of dt){let b=Pt.get(y);pt(y,h)||yt(y,h)?E(b,()=>l(0)):xt(y)||bt(y)?E(b,()=>{for(let N of[16,24,32])a.lget(0),a.load64(N),a.op(167),a.lset(2),a.lget(2),a.ifVoid(),l(2),a.end();l(0)}):E(b,()=>{a.lget(0),a.load32(16),a.lset(2),a.lget(2),a.ifVoid(),l(2),a.end(),l(0)})}$t.forEach((y,b)=>{E(2+dt.length+b,()=>l(0))}),l(0),Y.push(M([m,m],a))}{let a=new j,l=E=>{a.i32(_e),a.lset(0),a.blockVoid(),a.loopVoid(),a.lget(0),a.gget(0),a.op(79),a.brIf(1),a.lget(0),a.lset(1),a.lget(1),a.load32(4),a.lset(1),a.lget(1),a.op(69),a.brIf(1),a.lget(0),a.load32(8),a.lset(2),a.lget(2),a.i32(0),a.op(74),a.ifVoid(),a.lget(0),a.load32(0),a.lset(3),a.lget(3),a.i32(0),a.op(78),a.ifVoid(),E(),a.end(),a.end(),a.lget(0),a.lget(1),a.op(106),a.lset(0),a.br(0),a.end(),a.end()};l(()=>{a.lget(0),a.lget(3),a.store32(12)}),l(()=>{a.lget(0),a.i32(nt),a.op(106),a.i32(0),a.call(te)}),l(()=>{a.lget(0),a.load32(12),a.lset(3),a.lget(3),a.i32(0),a.op(74),a.ifVoid(),a.lget(0),a.lget(3),a.i32(-2147483648),a.op(114),a.store32(12),a.lget(0),a.i32(nt),a.op(106),a.i32(1),a.call(te),a.end()}),l(()=>{a.lget(0),a.load32(12),a.lset(3),a.lget(3),a.i32(-2147483648),a.op(113),a.op(69),a.ifVoid(),a.lget(0),a.i32(nt),a.op(106),a.i32(2),a.call(te),a.end()}),l(()=>{a.lget(0),a.load32(12),a.lset(3),a.lget(3),a.i32(-2147483648),a.op(113),a.op(69),a.ifVoid(),a.lget(0),a.i32(nt),a.op(106),a.call(Ke),a.end()}),a.i32(0),a.gset(2),a.i32(1024),a.gset(3),Y.push(M([m,m,m,m],a))}{let a=new j;a.gget(2),a.gget(3),a.op(78),a.ifVoid(),a.call(We),a.end(),Y.push(M([],a))}}{let a=new Z,l=[];l.push(...ps(D,S,I,je.free_raw,rn,on)),l.push(...Y);let E={mod:h,fnIndex:y=>{let b=vt.get(y);if(b===void 0)throw new Error(`internal error: unknown function ${y}`);return b},importIndex:y=>{let b=Ve.get(y);if(b===void 0)throw new Error(`internal error: missing import ${y}`);return b},helperIndex:y=>D[y],dropIndex:Ct,cloneIndex:xe,literalPtr:y=>{let b=u.get(y);if(b===void 0)throw new Error("internal error: missing string literal");return b},importNames:Ce,fnTypeIndex:y=>{let b=Qe.get(y);if(b===void 0)throw new Error(`internal error: no closure type for ${y}`);return b},closureInfo:y=>{let b=Ye.get(y);if(!b)throw new Error(`internal error: no closure entry for ${y}`);return b},eqIndex:y=>{let b=ye.get(y);if(b===void 0)throw new Error(`internal error: no eq helper for ${y}`);return b},hashIndex:y=>{let b=be.get(y);if(b===void 0)throw new Error(`internal error: no hash helper for ${y}`);return b},keyTablePos:y=>{let b=an.get(y);return b?{hashTablePos:b.hashTablePos,eqTablePos:b.eqTablePos}:null},typeKind:Gn,closureKind:y=>ln.get(y)??0,gcMaybeIndex:()=>De};for(let y of h.functions){let b=new Ne(y,E);b.gcMaybe(),b.block(y.body),l.push(b.finish())}for(let y of $t){if(y.wrapperIdx!==null){let O=new j;for(let J=0;J<y.target.params.length;J++)O.lget(1+J);O.call(vt.get(y.target.name)),l.push(M([],O))}let b=new j,N=y.target.captures??[];for(let O=0;O<N.length;O++){let J=N[O];it(J.type,h)&&(b.lget(0),b.load32(H*(2+O)),b.call(Ct(J.type)))}l.push(M([],b))}if(Vt){let y=new j;y.lget(0),y.lget(0),y.load32(0),y.op(17),y.uleb(ke),y.uleb(0),l.push(M([],y));let b=new j;b.lget(0),b.lget(1),b.lget(0),b.load32(0),b.op(17),b.uleb(we),b.uleb(0),l.push(M([],b))}if(Ft){let y=new j;y.lget(0),y.lget(1),y.lget(2),y.lget(0),y.load32(0),y.op(17),y.uleb(ve),y.uleb(0),y.lget(2),y.call(D.drop_string),l.push(M([],y));let b=new j;b.lget(0),b.lget(1),b.lget(0),b.load32(0),b.op(17),b.uleb(Te),b.uleb(0),b.lget(1),b.call(D.drop_string),l.push(M([],b))}for(let y of Nt){let b=new j;b.lget(0),b.call(vt.get(`${y}$hash`)),l.push(M([],b));let N=new j;N.lget(0),N.lget(1),N.call(vt.get(`${y}$eq`)),l.push(M([],N))}a.vec(l),ut.push({id:10,data:a.bytes})}{let a=new Z;a.uleb(g.length);for(let l of g)a.byte(0),a.byte(65),a.sleb(BigInt(l.ptr),32),a.byte(11),a.vec(l.bytes.map(E=>[E]));ut.push({id:11,data:a.bytes})}let jt=new Z;jt.raw([0,97,115,109]),jt.raw([1,0,0,0]);for(let a of ut)jt.byte(a.id),jt.uleb(a.data.length),jt.raw(a.data);return new Uint8Array(jt.bytes)}var ds=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),Pe=class{constructor(t){F(this,"res");F(this,"functions",[]);F(this,"instances",new Set);F(this,"extraEnums",[]);F(this,"enumNames",new Map);F(this,"enumShapes",new Map);F(this,"extraStructs",new Map);F(this,"tupleParts",new Map);F(this,"tupleStrFns",new Map);F(this,"builtinWrapperCount",0);F(this,"methodRefCount",0);F(this,"freshBind",0);this.res=t}irTypeFrom(t){let n=tt(t);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Map":return`Map<${this.irTypeFrom(n.key)},${this.irTypeFrom(n.value)}>`;case"Set":return`Set<${this.irTypeFrom(n.elem)}>`;case"Tuple":{let s=n.elems.map(r=>this.irTypeFrom(r)),i=`__Tuple_${s.map(r=>r.replace(/[^A-Za-z0-9]/g,"_")).join("__")}`;if(!this.extraStructs.has(i)){this.tupleParts.set(i,s);let r={name:i,fields:s.map((o,e)=>({name:`_${e}`,type:o}))};this.extraStructs.set(i,r)}return i}case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${k(n)} to IR`)}}irType(t,n){if(!t)throw new Error("internal error: missing type for expression");return this.irTypeFrom(X(t,n))}typeKey(t){return k(tt(t))}mangleType(t){let n=tt(t);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Map"?`Map_${this.mangleType(n.key)}_${this.mangleType(n.value)}`:n.kind==="Set"?`Set_${this.mangleType(n.elem)}`:n.kind==="Tuple"?`Tuple_${n.elems.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:k(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(t){if(t.args.length===0)return t.name;let n=this.typeKey(t),s=this.enumNames.get(n);if(s)return s;let i=`${t.name}__${t.args.map(p=>this.mangleType(p)).join("__")}`;this.enumNames.set(n,i);let r=this.res.enums.get(t.name);if(!r||!r.typeParams)throw new Error(`internal error: cannot specialize enum ${t.name}`);let o=new Map;r.typeParams.forEach((p,d)=>o.set(p,t.args[d]??G()));let e=r.variants.map(p=>({name:p.name,fields:p.fields.map(d=>X(d,o))}));return this.enumShapes.set(i,{base:t.name,variants:e}),this.extraEnums.push({name:i,variants:e.map(p=>({name:p.name,fields:p.fields.map(d=>this.irTypeFrom(d))}))}),i}enumShape(t){let n=this.enumShapes.get(t);if(n)return n;let s=this.res.enums.get(t);if(!s)throw new Error(`internal error: unknown enum ${t}`);return{base:s.name,variants:s.variants.map(i=>({name:i.name,fields:i.fields}))}}matchPattern(t,n,s){let i=L(t),r=tt(n);if(i.kind==="Param"){s.set(i.name,r);return}if(i.kind==="List"&&r.kind==="List"&&this.matchPattern(i.elem,r.elem,s),i.kind==="Map"&&r.kind==="Map"&&(this.matchPattern(i.key,r.key,s),this.matchPattern(i.value,r.value,s)),i.kind==="Set"&&r.kind==="Set"&&this.matchPattern(i.elem,r.elem,s),i.kind==="Tuple"&&r.kind==="Tuple")for(let o=0;o<i.elems.length&&o<r.elems.length;o++)this.matchPattern(i.elems[o],r.elems[o],s);if(i.kind==="Fn"&&r.kind==="Fn"){for(let o=0;o<i.params.length&&o<r.params.length;o++)this.matchPattern(i.params[o],r.params[o],s);this.matchPattern(i.ret,r.ret,s)}}build(){let t=[];for(let s of this.res.structs.values())t.push({name:s.name,fields:s.fields.map(i=>({name:i.name,type:this.irTypeFrom(i.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(i=>({name:i.name,fields:i.fields.map(r=>this.irTypeFrom(r))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return t.push(...this.extraStructs.values()),{functions:this.functions,structs:t,enums:[...n,...this.extraEnums]}}buildFunction(t,n,s){let i=t.params.map((p,d)=>({name:t.paramNames[d],type:this.irType(p,s)})),r=this.irType(t.returnType,s),o=this.block(t.decl.body,s),e={name:n,params:i,returnType:r,body:o,pos:t.decl.name.pos};return t.captures.length>0&&(e.captures=t.captures.map(p=>({name:p.name,type:this.irType(p.type,s)}))),e}instantiate(t,n,s){let i=`${t.name}$${n.map(e=>this.typeKey(e)).join("$")}`;if(this.instances.has(i))return i;this.instances.add(i);let r=new Map;t.typeParams.forEach((e,p)=>r.set(e,tt(n[p])));let o={name:i,params:[],returnType:"Unit",body:{stmts:[]},pos:t.decl.name.pos};return this.functions.push(o),Object.assign(o,this.buildFunction(t,i,r)),i}block(t,n){let s=[];for(let i of t.stmts)i.kind!=="nested_fn"&&s.push(...this.stmt(i,n));return{stmts:s}}ifStmt(t,n){let s=null;return t.else&&("stmts"in t.else?s=this.block(t.else,n):s={stmts:[...this.stmt(t.else,n)]}),{kind:"if",cond:this.expr(t.cond,n),then:this.block(t.then,n),else:s,pos:t.pos}}destructurePattern(t,n,s,i){if(t.kind==="wildcard")return[];if(t.kind==="name")return[{kind:"let",name:t.name.name,mutable:s,type:P(n),init:n,pos:t.name.pos}];let r=P(n),o=this.tupleParts.get(r);if(!o)throw new Error(`internal error: cannot destructure non-tuple IR type ${r}`);let e=[];for(let p=0;p<t.elems.length;p++){let d={kind:"field",base:n,field:`_${p}`,type:o[p],pos:i};if(t.elems[p].kind==="tuple"){let c=`__pat_${this.freshBind++}`;e.push({kind:"let",name:c,mutable:!1,type:o[p],init:d,pos:i}),e.push(...this.destructurePattern(t.elems[p],{kind:"var",name:c,type:o[p],pos:i},s,i))}else e.push(...this.destructurePattern(t.elems[p],d,s,i))}return e}stmt(t,n){switch(t.kind){case"let":case"var":{let s=this.expr(t.init,n),i=t.kind==="var";if(t.pattern.kind==="name")return[{kind:"let",name:t.pattern.name.name,mutable:i,type:P(s),init:s,pos:t.pattern.name.pos}];if(t.pattern.kind==="wildcard")return[{kind:"expr",expr:s,pos:t.pos}];let r=`__pat_${this.freshBind++}`,o={kind:"let",name:r,mutable:!1,type:P(s),init:s,pos:t.pos},e={kind:"var",name:r,type:P(s),pos:t.pos};return[o,...this.destructurePattern(t.pattern,e,i,t.pos)]}case"assign":{let s=this.expr(t.value,n),i=t.target;if(i.kind==="field"){let r=this.expr(i,n);return[{kind:"field_assign",target:r,field:i.field.name,fieldType:P(r),value:s,pos:t.pos}]}if(i.kind!=="ident")throw new Error("internal error: bad assignment target");return[{kind:"assign",name:i.name,type:P(s),value:s,pos:t.pos}]}case"if":return[this.ifStmt(t,n)];case"while":return[{kind:"while",cond:this.expr(t.cond,n),body:this.block(t.body,n),pos:t.pos}];case"for":{let s=this.expr(t.iterable,n),i=K(P(s));if(i===null)throw new Error("internal error: for loop over a non-list");let r=this.block(t.body,n);if(t.pattern.kind==="name")return[{kind:"for",varName:t.pattern.name.name,varType:i,iterable:s,body:r,pos:t.pos}];let o=`__for_${this.freshBind++}`,e={kind:"var",name:o,type:i,pos:t.pos},p=t.pattern.kind==="tuple"?this.destructurePattern(t.pattern,e,!1,t.pos):[];return[{kind:"for",varName:o,varType:i,iterable:s,body:{stmts:[...p,...r.stmts]},pos:t.pos}]}case"return":{if(!t.value)return[{kind:"return",value:null,valueType:"Unit",pos:t.pos}];let s=this.expr(t.value,n);return[{kind:"return",value:s,valueType:P(s),pos:t.pos}]}case"break":return[{kind:"break",pos:t.pos}];case"continue":return[{kind:"continue",pos:t.pos}];case"expr_stmt":return[{kind:"expr",expr:this.expr(t.expr,n),pos:t.pos}];case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(t,n){return this.irType(this.res.exprTypes.get(t),n)}instantiateCall(t,n,s){let i=this.res.callTargets.get(t),r=new Map;for(let e=0;e<i.params.length;e++){let p=X(this.res.exprTypes.get(t.args[e]),s);this.matchPattern(i.params[e],p,r)}let o=i.typeParams.map(e=>{let p=r.get(e);if(!p)throw new Error(`internal error: cannot infer type parameter ${e} of ${i.name}`);return tt(p)});return this.instantiate(i,o,t.pos)}makeClosure(t,n,s,i){let r=t.captures.map(o=>{let e=this.irType(o.type,i);return{name:o.name,type:e,value:{kind:"var",name:o.name,type:e,pos:s}}});return{kind:"closure",fnName:t.name,fnType:n,captures:r,type:n,pos:s}}concatExpr(t,n,s){return{kind:"binary",op:"+",left:t,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(t,n,s){let i=this.expr(t.base,s),r=this.exprType(t,s),o=t.method.name,e=` at ${t.method.pos.file}:${t.method.pos.line}`,p=n.name==="Option",d=`__unwrap_${this.freshBind++}`,c={kind:"var",name:d,type:r,pos:t.pos},u;if(o==="unwrap")if(p)u={kind:"string",value:`called unwrap on Option::None${e}`,pos:t.pos};else if(this.irTypeFrom(n.args[1]??G())==="String"){let w={kind:"var",name:d,type:"String",pos:t.pos};u=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:t.pos},w,t.pos),{kind:"string",value:e,pos:t.pos},t.pos)}else u={kind:"string",value:`called unwrap on Result::Err${e}`,pos:t.pos};else{let I=this.expr(t.args[0],s);if(p)u=this.concatExpr(I,{kind:"string",value:e,pos:t.pos},t.pos);else if(this.irTypeFrom(n.args[1]??G())==="String"){let $={kind:"var",name:d,type:"String",pos:t.pos},_=this.concatExpr(I,{kind:"string",value:": ",pos:t.pos},t.pos);u=this.concatExpr(this.concatExpr(_,$,t.pos),{kind:"string",value:e,pos:t.pos},t.pos)}else u=this.concatExpr(I,{kind:"string",value:e,pos:t.pos},t.pos)}let g={kind:"builtin",name:"panic",args:[u],argTypes:["String"],type:r,pos:t.method.pos},x=p?"Some":"Ok",T=p?"None":"Err",S=p?"String":this.irTypeFrom(n.args[1]??G());return{kind:"match",scrutinee:i,scrutineeType:P(i),arms:[{variant:x,variantIndex:0,bindings:[{name:d,type:r}],body:c},{variant:T,variantIndex:1,bindings:p?[]:[{name:d,type:S}],body:g}],type:r,pos:t.pos}}tupleStrFn(t,n){let s=this.tupleStrFns.get(t);if(s)return s;let i=this.tupleParts.get(t);if(!i)throw new Error(`internal error: ${t} is not a tuple struct`);let r=`__vel_tuple_str_${this.tupleStrFns.size}`;this.tupleStrFns.set(t,r);let o={kind:"var",name:"__t",type:t,pos:n},e=[{kind:"string",value:"(",pos:n}];for(let c=0;c<i.length;c++){c>0&&e.push({kind:"string",value:", ",pos:n});let u={kind:"field",base:o,field:`_${c}`,type:i[c],pos:n};this.tupleParts.has(i[c])?e.push(this.tupleStrCall(u,n)):e.push({kind:"builtin",name:"str",args:[u],argTypes:[i[c]],type:"String",pos:n})}e.push({kind:"string",value:")",pos:n});let p=e[0];for(let c=1;c<e.length;c++)p=this.concatExpr(p,e[c],n);let d={name:r,params:[{name:"__t",type:t}],returnType:"String",body:{stmts:[{kind:"return",value:p,valueType:"String",pos:n}]},pos:n};return this.functions.push(d),r}tupleStrCall(t,n){let s=P(t);return{kind:"call",name:this.tupleStrFn(s,n),args:[t],type:"String",pos:n}}makeBuiltinClosure(t,n,s){let{params:i,ret:r}=Mt(n),o=i.map((u,g)=>`__bp${g}`),e=i.map((u,g)=>({kind:"var",name:o[g],type:u,pos:s})),p=`__vel_builtin_${t}_${this.builtinWrapperCount++}`,d;if(t==="print")d={kind:"print",arg:e[0],argType:i[0],pos:s};else if(t==="push"){let u=K(i[0]);if(u===null)throw new Error("internal error: push builtin value without a list");d={kind:"push",list:e[0],value:e[1],elemType:u,pos:s}}else if(t==="map"||t==="filter"){let u=K(i[0]);if(u===null)throw new Error(`internal error: ${t} builtin value without a list`);let g=i[1];if(t==="map"){let x=K(r);if(x===null)throw new Error("internal error: map builtin value without a list result");d={kind:"map",list:e[0],fn:e[1],fnType:g,elemType:u,outType:x,type:r,pos:s}}else d={kind:"filter",list:e[0],fn:e[1],fnType:g,elemType:u,type:r,pos:s}}else if(t==="fold"){let u=K(i[0]);if(u===null)throw new Error("internal error: fold builtin value without a list");d={kind:"fold",list:e[0],init:e[1],fn:e[2],fnType:i[2],elemType:u,accType:i[1],type:r,pos:s}}else d={kind:"builtin",name:t==="to_string"?"str":t,args:e,argTypes:i,type:r,pos:s};let c=r==="Unit"?[{kind:"expr",expr:d,pos:s}]:[{kind:"return",value:d,valueType:r,pos:s}];return this.functions.push({name:p,params:i.map((u,g)=>({name:o[g],type:u})),returnType:r,body:{stmts:c},pos:s}),{kind:"closure",fnName:p,fnType:n,captures:[],type:n,pos:s}}makeMethodRefClosure(t,n,s){let i=this.exprType(t,s),r=this.expr(t.base,s),o=P(r),e=n.params.slice(1).map((x,T)=>({name:`__mp${T}`,type:this.irType(x,s)})),p=this.irType(n.returnType,s),d=`__vel_mref_${this.methodRefCount++}`,c={kind:"var",name:"__self",type:o,pos:t.pos},u=e.map(x=>({kind:"var",name:x.name,type:x.type,pos:t.pos})),g={kind:"call",name:n.name,args:[c,...u],type:p,pos:t.pos};return this.functions.push({name:d,params:e,returnType:p,body:{stmts:[{kind:"return",value:g,valueType:p,pos:t.pos}]},captures:[{name:"__self",type:o}],pos:t.pos}),{kind:"closure",fnName:d,fnType:i,captures:[{name:"__self",type:o,value:r}],type:i,pos:t.pos}}expr(t,n){switch(t.kind){case"int":return this.res.floatLits.has(t)?{kind:"float",value:Number(t.value),pos:t.pos}:{kind:"int",value:t.value,pos:t.pos};case"float":return{kind:"float",value:t.value,pos:t.pos};case"bool":return{kind:"bool",value:t.value,pos:t.pos};case"string":return{kind:"string",value:t.value,pos:t.pos};case"ident":{if(this.res.builtinValues.get(t))return this.makeBuiltinClosure(t.name,this.exprType(t,n),t.pos);let i=this.res.fnRefs.get(t);return i?this.makeClosure(i,this.exprType(t,n),t.pos,n):{kind:"var",name:t.name,type:this.exprType(t,n),pos:t.pos}}case"method_call":{let s=this.res.fieldCalls.get(t);if(s){let c={kind:"field",base:this.expr(t.base,n),field:t.method.name,type:this.irType(s,n),pos:t.method.pos},u=t.args.map(g=>this.expr(g,n));return{kind:"call_fn",callee:c,fnType:P(c),args:u,type:this.exprType(t,n),pos:t.pos}}let i=L(this.res.exprTypes.get(t.base));if(i.kind==="Enum"&&(i.name==="Result"||i.name==="Option"))return this.unwrapExpr(t,i,n);let r=tt(X(this.res.exprTypes.get(t.base),n));if(r.kind==="List"&&(t.method.name==="map"||t.method.name==="filter"||t.method.name==="fold")){let d=this.expr(t.base,n),c=this.irTypeFrom(r.elem),u=this.exprType(t,n);if(t.method.name==="fold"){let T=this.expr(t.args[0],n),S=this.expr(t.args[1],n);return{kind:"fold",list:d,init:T,fn:S,fnType:P(S),elemType:c,accType:P(T),type:u,pos:t.pos}}let g=this.expr(t.args[0],n),x=P(g);if(t.method.name==="map"){let T=Mt(x).ret;return{kind:"map",list:d,fn:g,fnType:x,elemType:c,outType:T,type:u,pos:t.pos}}return{kind:"filter",list:d,fn:g,fnType:x,elemType:c,type:u,pos:t.pos}}if(r.kind==="Map"||r.kind==="Set"){let d=r.kind==="Map"?"map":"set",c=r.kind==="Map"?this.irTypeFrom(r.key):this.irTypeFrom(r.elem),u=r.kind==="Map"?this.irTypeFrom(r.value):"Bool",g=t.method.name;return{kind:"collection",container:d,op:g,base:this.expr(t.base,n),args:t.args.map(x=>this.expr(x,n)),keyType:c,valueType:u,type:this.exprType(t,n),pos:t.pos}}let o=this.res.methodCalls.get(t),e=this.expr(t.base,n),p=t.args.map(d=>this.expr(d,n));return{kind:"call",name:o.name,args:[e,...p],type:this.exprType(t,n),pos:t.pos}}case"call":{if(t.calleeExpr){let d=t.args.map(g=>this.expr(g,n)),c=this.expr(t.calleeExpr,n),u=P(c);return{kind:"call_fn",callee:c,fnType:u,args:d,type:this.exprType(t,n),pos:t.pos}}if(t.callee==="print"){let d=this.expr(t.args[0],n);return this.tupleParts.has(P(d))?{kind:"print",arg:this.tupleStrCall(d,t.pos),argType:"String",pos:t.pos}:{kind:"print",arg:d,argType:P(d),pos:t.pos}}if((t.callee==="str"||t.callee==="to_string")&&t.args.length===1){let d=this.expr(t.args[0],n);if(this.tupleParts.has(P(d)))return this.tupleStrCall(d,t.pos)}if(t.callee==="push"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),u=K(P(d));if(u===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:d,value:c,elemType:u,pos:t.pos}}if(ds.has(t.callee)){let d=t.args.map(c=>this.expr(c,n));return{kind:"builtin",name:t.callee==="to_string"?"str":t.callee,args:d,argTypes:d.map(c=>P(c)),type:this.exprType(t,n),pos:t.pos}}if(t.callee==="map"||t.callee==="filter"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),u=P(c),g=K(P(d));if(g===null)throw new Error("internal error: map/filter over a non-list");let x=this.exprType(t,n);if(t.callee==="map"){let T=Mt(u).ret;return{kind:"map",list:d,fn:c,fnType:u,elemType:g,outType:T,type:x,pos:t.pos}}return{kind:"filter",list:d,fn:c,fnType:u,elemType:g,type:x,pos:t.pos}}if(t.callee==="fold"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),u=this.expr(t.args[2],n),g=P(u),x=K(P(d));if(x===null)throw new Error("internal error: fold over a non-list");let T=P(c);return{kind:"fold",list:d,init:c,fn:u,fnType:g,elemType:x,accType:T,type:this.exprType(t,n),pos:t.pos}}let s=t.args.map(d=>this.expr(d,n)),i=this.res.webCalls.get(t);if(i!==void 0)return{kind:"web",op:i,args:s,type:this.exprType(t,n),pos:t.pos};let r=this.res.ioCalls.get(t);if(r!==void 0)return{kind:"io",op:r,args:s,type:this.exprType(t,n),pos:t.pos};let o=this.res.valueCalls.get(t);if(o!==void 0){let d=this.irType(o,n);return{kind:"call_fn",callee:{kind:"var",name:t.callee,type:d,pos:t.calleePos},fnType:d,args:s,type:this.exprType(t,n),pos:t.pos}}let e=this.res.callTargets.get(t);if(e.captures.length>0){let d=this.irType({kind:"Fn",params:e.params,ret:e.returnType},n);return{kind:"call_fn",callee:this.makeClosure(e,d,t.calleePos,n),fnType:d,args:s,type:this.exprType(t,n),pos:t.pos}}return{kind:"call",name:e.typeParams.length>0?this.instantiateCall(t,s,n):e.name,args:s,type:this.exprType(t,n),pos:t.pos}}case"unary":{let s=this.expr(t.operand,n);return{kind:"unary",op:t.op,operand:s,type:this.exprType(t,n),operandType:P(s),pos:t.pos}}case"binary":{let s=this.expr(t.left,n),i=this.expr(t.right,n),r=this.res.tensorBinary.get(t);if(r!==void 0){let o=r==="scale_rev";return{kind:"call",name:Ut+(o?"scale":r),args:o?[i,s]:[s,i],type:this.exprType(t,n),pos:t.pos}}if(t.op==="=="||t.op==="!="){let o=tt(X(this.res.exprTypes.get(t.left),n));if(o.kind==="List"||o.kind==="Map"||o.kind==="Set"||o.kind==="Tuple"){let e={kind:"builtin",name:"eq",args:[s,i],argTypes:[P(s),P(i)],type:"Bool",pos:t.pos};return t.op==="=="?e:{kind:"unary",op:"!",operand:e,type:"Bool",operandType:"Bool",pos:t.pos}}}return{kind:"binary",op:t.op,left:s,right:i,type:this.exprType(t,n),operandType:P(s),pos:t.pos}}case"struct_lit":{let s=this.res.structs.get(t.structName),i=t.fields.map(r=>{let o=s.fields.find(e=>e.name===r.name.name);return{name:r.name.name,type:this.irType(o.type,n),value:this.expr(r.value,n)}});return{kind:"struct_lit",name:t.structName,fields:i,type:t.structName,pos:t.pos}}case"field":{let s=this.res.methodRefs.get(t);if(s)return this.makeMethodRefClosure(t,s,n);let i=this.expr(t.base,n),r=/^[0-9]+$/.test(t.field.name)?`_${t.field.name}`:t.field.name;return{kind:"field",base:i,field:r,type:this.exprType(t,n),pos:t.pos}}case"tuple":{let s=this.exprType(t,n),i=this.tupleParts.get(s);if(!i)throw new Error(`internal error: tuple expression has non-tuple type ${s}`);let r=t.elems.map((o,e)=>({name:`_${e}`,type:i[e],value:this.expr(o,n)}));return{kind:"struct_lit",name:s,fields:r,type:s,pos:t.pos}}case"fn_expr":{let s=this.res.lambdaSigs.get(t);if(!s)throw new Error("internal error: anonymous function has no signature");let i=this.exprType(t,n);return this.makeClosure(s,i,t.pos,n)}case"variant":{let s=tt(X(this.res.exprTypes.get(t),n));if(s.kind==="Map"||s.kind==="Set"){let p=s.kind==="Map"?"map":"set",d=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),c=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:p,op:"new",base:null,args:[],keyType:d,valueType:c,type:this.irTypeFrom(s),pos:t.pos}}let i=this.exprType(t,n),o=this.enumShape(i).variants.findIndex(p=>p.name===t.variant.name),e=t.args.map(p=>this.expr(p,n));return{kind:"variant",enumName:i,variant:t.variant.name,variantIndex:o,args:e,type:i,pos:t.pos}}case"match":{let s=this.expr(t.scrutinee,n),i=P(s),r=this.enumShape(i),o=t.arms.map(e=>{let p=r.variants.findIndex(u=>u.name===e.pattern.variant.name),d=r.variants[p],c=e.pattern.bindings.map((u,g)=>({name:u.name,type:this.irType(d.fields[g],n)}));return{variant:d.name,variantIndex:p,bindings:c,body:this.expr(e.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:i,arms:o,type:this.exprType(t,n),pos:t.pos}}case"try":{let s=this.expr(t.expr,n),i=P(s),r=L(this.res.exprTypes.get(t.expr));if(r.kind!=="Enum"||r.name!=="Result"&&r.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:i,enumKind:r.name==="Result"?"result":"option",type:this.exprType(t,n),pos:t.pos}}case"list":{let s=this.exprType(t,n),i=K(s);if(i===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:t.elems.map(r=>this.expr(r,n)),elemType:i,type:s,pos:t.pos}}case"index":{let s=this.expr(t.base,n),i=this.expr(t.index,n),r=P(s),o=K(r);if(o===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:i,baseType:r,elemType:o,type:this.exprType(t,n),pos:t.pos}}case"if_expr":{let s=this.expr(t.cond,n),i=this.expr(t.thenExpr,n),r=this.expr(t.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:i,elseExpr:r,type:this.exprType(t,n),pos:t.pos}}case"interp":{let s=[];for(let r of t.parts)if(typeof r=="string")s.push({kind:"string",value:r,pos:t.pos});else{let o=this.expr(r,n);P(o)==="String"?s.push(o):this.tupleParts.has(P(o))?s.push(this.tupleStrCall(o,r.pos)):s.push({kind:"builtin",name:"str",args:[o],argTypes:[P(o)],type:"String",pos:r.pos})}if(s.length===0)return{kind:"string",value:"",pos:t.pos};let i=s[0];for(let r=1;r<s.length;r++){let o=s[r];i={kind:"binary",op:"+",left:i,right:o,type:"String",operandType:"String",pos:t.pos}}return i}}}};function Nn(h){return new Pe(h).build()}function fe(h){return!1}function Pn(h){throw new Error("file imports are not available in the browser playground")}function Xt(...h){let t="";for(let s of h)s&&(s.startsWith("/")?t=s:t=t===""?s:`${t.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of t.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(t.startsWith("/")?"/":"")+n.join("/")}function Zt(h){let t=h.lastIndexOf("/");return t<0?".":t===0?"/":h.slice(0,t)}function Yt(h){let t=h.lastIndexOf("/");return t<0?h:h.slice(t+1)}function Bn(h){return String(h).replace(/^file:\/\//,"")}var us={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function fs(h){return us[h]}function Mn(h,t){let n=[],s=t.length,i=0,r=1,o=1,e=()=>({file:h,line:r,col:o,offset:i}),p=()=>{let c=t[i];return i+=1,c===`
`?(r+=1,o=1):o+=1,c},d=(c,u,g,x,T)=>{let S={kind:c,text:t.slice(x,i),line:u,col:g,offset:x,endOffset:i,endCol:o};T!==void 0&&(S.str=T),n.push(S)};for(;i<s;){let c=t[i];if(c===" "||c==="	"||c==="\r"){p();continue}if(c===`
`){let T=r,S=o,I=i;p(),d("newline",T,S,I);continue}if(c==="/"&&t[i+1]==="/"){for(;i<s&&t[i]!==`
`;)p();continue}if(c==="/"&&t[i+1]==="*"){let T=e();p(),p();let S=!1;for(;i<s;){if(t[i]==="*"&&t[i+1]==="/"){p(),p(),S=!0;break}p()}if(!S)throw f("E0104","unterminated block comment",T,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(c)){let T=r,S=o,I=i;for(;i<s&&/[A-Za-z0-9_]/.test(t[i]);)p();let w=t.slice(I,i),$=fs(w);d($??"ident",T,S,I);continue}if(/[0-9]/.test(c)){let T=r,S=o,I=i;if(n[n.length-1]?.kind==="."){for(;i<s&&/[0-9_]/.test(t[i]);)p();d("int",T,S,I);continue}let w=!1,$=()=>{for(;i<s&&/[0-9_]/.test(t[i]);)p()};if($(),t[i]==="."&&/[0-9]/.test(t[i+1]??"")&&(w=!0,p(),$()),t[i]==="e"||t[i]==="E"){let A=t[i+1]??"",B=t[i+2]??"";(/[0-9]/.test(A)||(A==="+"||A==="-")&&/[0-9]/.test(B))&&(w=!0,p(),(t[i]==="+"||t[i]==="-")&&p(),$())}if(i<s&&/[A-Za-z_]/.test(t[i]))throw f("E0105","invalid number literal",{file:h,line:T,col:S,offset:I},i-I,"numbers cannot contain letters; use `_` to separate digits");let _=t.slice(I,i);if(/__|^_|_$|_\.|\._/.test(_))throw f("E0105","invalid number literal",{file:h,line:T,col:S,offset:I},_.length,"`_` can only separate digits");d(w?"float":"int",T,S,I);continue}if(c==='"'){let T=r,S=o,I=i;p();let w="",$=!1;for(;i<s;){let _=t[i];if(_==='"'){p(),$=!0;break}if(_===`
`)break;if(_==="\\"){let A=r,B=o,ot=i;if(p(),i>=s)break;let W=p();switch(W){case"{":w+="\uE001";break;case"}":w+="\uE002";break;case"n":w+=`
`;break;case"t":w+="	";break;case"r":w+="\r";break;case"\\":w+="\\";break;case'"':w+='"';break;case"0":w+="\0";break;default:throw f("E0103",`invalid escape sequence \`\\${W}\``,{file:h,line:A,col:B,offset:ot},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}w+=p()}if(!$)throw f("E0102","unterminated string literal",{file:h,line:T,col:S,offset:I},1,'add a closing `"` on the same line');d("string",T,S,I,w);continue}let u=t.slice(i,i+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(u)){let T=r,S=o,I=i;p(),p(),d(u,T,S,I);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(c)){let T=r,S=o,I=i;p(),d(c,T,S,I);continue}throw f("E0101",`unexpected character \`${c}\``,e(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:r,col:o,offset:i,endOffset:i,endCol:o}),n}var On=["pub"],Cn={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function ct(h,t){return h==="eof"?"end of file":h==="newline"?"end of line":h==="string"?"a string":h==="ident"?`\`${t}\``:`\`${t}\``}var me=class{constructor(t,n){F(this,"tokens");F(this,"i",0);F(this,"file");F(this,"noStructLit",!1);this.file=t,this.tokens=Mn(t,n)}peek(t=0){return this.tokens[Math.min(this.i+t,this.tokens.length-1)]}advance(){let t=this.peek();return t.kind!=="eof"&&(this.i+=1),t}check(t){return this.peek().kind===t}match(t){return this.check(t)?this.advance():null}posOf(t){return{file:this.file,line:t.line,col:t.col,offset:t.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(t,n,s){let i=this.peek();if(i.kind===t)return this.advance();throw f("E0201",`expected ${n}, found ${ct(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length),s)}expectIdent(t){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw On.includes(n.kind)||n.kind==="match"?f("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):f("E0201",`expected ${t}, found ${ct(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let t=[],n=[];for(this.skipSeparators();this.check("import");){if(t.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw f("E0202",`expected a newline after the import, found ${ct(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,i=null;for(;this.check("#");){let o=this.advance();i=this.posOf(o),this.expect("[","`[` after `#`");let e=this.peek();if(e.kind!=="ident"||e.text!=="test")throw f("E0202",`unknown attribute \`${e.text}\``,this.posOf(e),Math.max(1,e.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let r=this.peek();if(r.kind==="fn"){let o=this.parseFn();s&&(o.test=!0),n.push(o)}else if(r.kind==="struct"){if(s)throw f("E0202","`#[test]` can only mark a function",i??this.posOf(r),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(r.kind==="enum"){if(s)throw f("E0202","`#[test]` can only mark a function",i??this.posOf(r),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?f("E0202","`#[test]` can only mark a function",i??this.posOf(r),4,"put `#[test]` above a top-level `fn`"):r.kind==="import"?f("E0203","imports must come before other items",this.posOf(r),r.text.length,"move all `import` lines to the top of the file"):r.kind==="as"?f("E0203","`as` is only used in `import name as alias`",this.posOf(r),r.text.length):On.includes(r.kind)?f("E0203",`\`${r.text}\` declarations are planned and not supported yet`,this.posOf(r),r.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):f("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(r),Math.max(1,r.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let o=this.peek();throw f("E0202",`expected a newline after the declaration, found ${ct(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}this.skipSeparators()}return{imports:t,items:n}}parseImport(){let t=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let r=this.check("::")?"::":"/";this.advance();let o=this.expectIdent("a module name part after `::`");s+=r+o.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let i=null;return this.check("as")&&(this.advance(),i=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:i,pos:this.posOf(t)}}parseStruct(){let t=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let r=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let o=this.parseType();if(s.push({name:r,type:o,pos:r.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let e=this.peek();throw f("E0202",`expected \`,\` or a newline after the field, found ${ct(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}let i=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:i.offset}}parseEnum(){let t=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let r=this.expectIdent("a variant name"),o=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),o.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:r,fields:o,pos:r.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let e=this.peek();throw f("E0202",`expected \`,\` or a newline after the variant, found ${ct(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}let i=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:i.offset}}parseFn(){let t=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let p=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let d=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:p,type:d,pos:p.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let r=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let p=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let d=this.parseType();if(r.push({name:p,type:d,pos:p.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let o=null;this.match("->")&&(this.skipNewlines(),o=this.parseType()),this.skipNewlines();let e=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:i,params:r,returnType:o,body:e,pos:this.posOf(t),endCol:e.endCol}}parseType(){let t=this.peek();if(t.kind==="("){let r=this.advance(),o=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),o.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let e=this.expect(")","`)` to close the tuple type");if(o.length<2)throw f("E0329","a tuple type needs at least two element types",this.posOf(r),1,"write `(Int, String)`; a single type in parentheses is just that type");return{name:"tuple",args:o,pos:this.posOf(r),endCol:e.endCol}}if(t.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let r=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let o=this.parseType();return{name:"fn",args:r,fnReturn:o,pos:this.posOf(t),endCol:t.endCol}}if(t.kind!=="ident")throw f("E0201",`expected a type, found ${ct(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[t.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:i,pos:this.posOf(t),endCol:t.endCol}}parseBlock(){let t=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: this block is not closed",this.posOf(t),1,"add a `}` to close the block");let i=this.parseStmt();if(n.push(i),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let r=this.peek();throw f("E0202",`expected a newline or \`;\` after the statement, found ${ct(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(t),endCol:t.endCol,endOffset:s.offset}}parseStmt(){let t=this.peek();switch(t.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(t),endCol:t.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(t)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(t)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw f("E0203",`\`${t.text}\` is reserved for a planned feature and not supported yet`,this.posOf(t),t.text.length,"see docs/spec/02-syntax.md");case"import":throw f("E0203","`import` is only allowed at the top of a file",this.posOf(t),t.text.length,"move the import to the top of the file");default:break}if(t.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let i=this.parseExpr();return{kind:"assign",target:s,value:i,pos:this.posOf(t)}}if(t.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let i=this.advance(),r={name:i.text,pos:this.posOf(i),endCol:i.endCol};this.advance();let o={kind:"field",base:s,field:r,pos:this.posOf(t)},e=this.parseExpr();return{kind:"assign",target:o,value:e,pos:this.posOf(t)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let t=this.expect("for","`for`"),n=this.parseBindPattern("a loop variable or tuple pattern");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let i;try{i=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let r=this.parseBlock();return{kind:"for",pattern:n,iterable:i,body:r,pos:this.posOf(t),endCol:t.endCol}}parseBindPattern(t){if(this.peek().kind==="("){let i=this.advance(),r=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),r.push(this.parseBindPattern("a binding name or nested tuple pattern")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let o=this.expect(")","`)` to close the tuple pattern");if(r.length<2)throw f("E0329","a tuple pattern needs at least two slots",this.posOf(i),1,"write `(a, b)`; use a plain name to bind one value");return{kind:"tuple",elems:r,pos:this.posOf(i)}}let s=this.expectIdent(t);return s.name==="_"?{kind:"wildcard",pos:s.pos}:{kind:"name",name:s,pos:s.pos}}parseLet(){let t=this.advance(),n=this.peek(),s=this.parseBindPattern("a variable name or tuple pattern"),i=null;this.match(":")&&(this.skipNewlines(),i=this.parseType());let r=s.kind==="name"?" "+s.name.name:" this pattern";this.expect("=",`\`=\` and a value after \`${t.text}${r}\``,`write \`${t.text}${r} = <value>\``);let o=this.parseExpr();return{kind:t.kind==="var"?"var":"let",pattern:s,type:i,init:o,pos:this.posOf(t)}}parseCond(){let t=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=t}}parseIf(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),i=null,r=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?i=this.parseIf():i=this.parseBlock()):this.i=r,{kind:"if",cond:n,then:s,else:i,pos:this.posOf(t),endCol:s.endCol}}parseWhile(){let t=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(t),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let t=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();t=this.binary("||",t,s,n)}return t}parseAnd(){let t=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();t=this.binary("&&",t,s,n)}return t}parseEquality(){let t=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();t=this.binary(n.text,t,s,n)}return t}parseComparison(){let t=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();t=this.binary(n.text,t,s,n)}return t}parseAdditive(){let t=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();t=this.binary(n.text,t,s,n)}return t}parseMultiplicative(){let t=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();t=this.binary(n.text,t,s,n)}return t}binary(t,n,s,i){return{kind:"binary",op:t,left:n,right:s,pos:n.pos,opPos:this.posOf(i)}}parseUnary(){let t=this.peek();if(t.kind==="-"||t.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:t.kind,operand:n,pos:this.posOf(t)}}return this.parsePostfix()}parsePostfix(){let t=this.parsePrimary();for(;;){if(this.check("(")){this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let i=t,r=i.kind==="ident"?Cn[i.name]:void 0;r&&i.kind==="ident"?t={kind:"variant",enumName:r,enumPos:i.pos,variant:{name:i.name,pos:i.pos,endCol:i.endCol},args:n,pos:i.pos}:i.kind==="ident"?t={kind:"call",callee:i.name,args:n,pos:i.pos,calleePos:i.pos,calleeEndCol:i.endCol}:t={kind:"call",callee:"",calleeExpr:i,args:n,pos:i.pos,calleePos:i.pos};continue}if(this.check(".")){this.advance();let n;if(this.check("int")){let s=this.advance();n={name:s.text.replace(/_/g,""),pos:this.posOf(s),endCol:s.endCol}}else n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=i}this.expect(")","`)` to close the method argument list"),t={kind:"method_call",base:t,method:n,args:s,pos:t.pos};continue}t={kind:"field",base:t,field:n,pos:t.pos};continue}if(this.check("?")){let n=this.advance();t={kind:"try",expr:t,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),t={kind:"index",base:t,index:s,pos:t.pos};continue}break}return t}parsePattern(){let t=this.expectIdent("an enum name"),n=t,s,i=Cn[t.name];if(this.check("::")||!i){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let o=this.expectIdent("a variant name"),e=[t.name,o.name];for(;this.check("::");)this.advance(),o=this.expectIdent("a variant name"),e.push(o.name);n=o,s={name:e.slice(0,-1).join("::"),pos:t.pos,endCol:t.endCol}}else s={name:i,pos:t.pos,endCol:t.endCol};let r=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:r,pos:s.pos}}parseMatch(){let t=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the match is not closed",this.posOf(t),5,"add a `}` after the last arm");let r=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let o=this.parseExpr();if(s.push({pattern:r,body:o,pos:r.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let e=this.peek();throw f("E0202",`expected \`,\` or a newline after the match arm, found ${ct(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}let i=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(t),closeOffset:i.offset}}parseStructLit(t){return this.parseStructLitName(t.text,this.posOf(t),t.endCol)}parseStructLitName(t,n,s){this.expect("{","`{` to start the struct literal");let i=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let o=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let e=this.parseExpr();if(i.push({name:o,value:e}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=r}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:t,namePos:n,fields:i,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let t=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),t}parseIfExpr(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),i=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=i,f("E0202","an `if` expression needs an `else` branch",this.posOf(t),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let r;return this.check("if")?r=this.parseIfExpr():r=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:r,pos:this.posOf(t)}}parseIfExprBranch(){let t=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw f("E0202","an `if` expression branch needs one expression",this.posOf(t),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw f("E0202",`an \`if\` expression branch holds one expression, found ${ct(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(t){let n=t.str??"",s=this.posOf(t),i=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:t.endCol};let r=[],o="",e=0,p=()=>{o.length>0&&(r.push(o),o="")};for(;e<n.length;){let d=n[e];if(d==="\uE001"){o+="{",e+=1;continue}if(d==="\uE002"){o+="}",e+=1;continue}if(d==="{"){p();let c=e;e+=1;let u=1,g=null,x=!1;for(;e<n.length&&u>0;){let I=n[e];if(g!==null)x?x=!1:I==="\\"?x=!0:I===g&&(g=null);else if(I==='"'||I==="'")g=I;else if(I==="{")u+=1;else if(I==="}"&&(u-=1,u===0))break;e+=1}if(u!==0)throw f("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let T=n.slice(c+1,e);if(T.trim().length===0)throw f("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let S=ms(t.line,t.col,T);r.push(S),e+=1;continue}if(d==="}"){o+="}",e+=1;continue}o+=d,e+=1}return p(),r.length===1&&typeof r[0]=="string"?{kind:"string",value:r[0],pos:s,endCol:t.endCol}:{kind:"interp",parts:r,pos:s,endCol:t.endCol}}parsePrimary(){let t=this.peek();switch(t.kind){case"int":{this.advance();let n=t.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw f("E0105",`invalid integer literal \`${t.text}\``,this.posOf(t),t.text.length)}if(s>9223372036854775807n)throw f("E0105",`integer literal \`${t.text}\` is too large for Int (64-bit)`,this.posOf(t),t.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"float":{this.advance();let n=Number(t.text.replace(/_/g,""));if(!Number.isFinite(n))throw f("E0105",`float literal \`${t.text}\` is not a finite number`,this.posOf(t),t.text.length);return{kind:"float",value:n,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:t.kind==="true",pos:this.posOf(t),endCol:t.endCol};case"string":return this.advance(),this.parseInterpolatedString(t);case"ident":{this.advance();let n=[t];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw f("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(p=>p.text),i=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),i,n[n.length-1].endCol);let r=this.check("("),o=r?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:i,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:o,called:r,pos:i};let e=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:i,variant:{name:e.text,pos:this.posOf(e),endCol:e.endCol},args:o,called:r,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(t):t.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(t),variant:{name:"None",pos:this.posOf(t),endCol:t.endCol},args:[],pos:this.posOf(t)}:{kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(t)}}case"fn":{let n=this.advance();this.expect("(","`(` after `fn` in an anonymous function");let s=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let o=this.expectIdent("a parameter name");this.expect(":","`:` and a parameter type","write a parameter as `x: Int`"),this.skipNewlines();let e=this.parseType();if(s.push({name:o,type:e,pos:o.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the anonymous function parameters");let i=null;this.skipNewlines(),this.match("->")&&(this.skipNewlines(),i=this.parseType()),this.skipNewlines();let r=this.parseBlock();return{kind:"fn_expr",params:s,returnType:i,body:r,pos:this.posOf(n),endCol:n.endCol}}case"(":{let n=this.advance(),s=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let i=this.parseExpr();if(this.skipNewlines(),this.check(",")){let r=[i];for(;this.match(",")&&(this.skipNewlines(),!this.check(")"));)r.push(this.parseExpr()),this.skipNewlines();let o=this.expect(")","`)` to close the tuple");return{kind:"tuple",elems:r,pos:this.posOf(n),endCol:o.endCol}}return this.expect(")","`)` to close the expression"),i}finally{this.noStructLit=s}}default:throw f("E0202",`expected an expression, found ${ct(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}}};function Be(h,t){return new me(h,t).parseProgram()}function ms(h,t,n){let s=new me("<interpolation>",n);s.skipNewlines();let i=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let r=s.peek();throw f("E0202",`unexpected ${ct(r.kind,r.text)} in an interpolated expression`,{file:"<interpolation>",line:h,col:t,offset:0},Math.max(1,r.text.length))}return i}var Vn=Xt(Zt(Bn("file:///velith/compiler/src/modules.ts")),"../../stdlib"),Rn=new Set(["tensor","nn","json"]);function gs(h){return h.startsWith("std::")?h.slice(5):h.startsWith("std/")?h.slice(4):h}function xs(h){let t=Math.max(h.lastIndexOf("::"),h.lastIndexOf("/"));return t>=0?h.slice(t+(h[t]===":"?2:1)):h}function ys(h,t){return h==="."||h===""||h==="/"?t:`${h.replace(/\/+$/,"")}/${t}`}var Me=class{constructor(t={}){F(this,"cache",new Map);F(this,"loading",new Map);F(this,"stack",[]);F(this,"completed",[]);F(this,"counter",0);F(this,"rootPath","");F(this,"builtinWeb",null);F(this,"builtinIo",null);F(this,"options");this.options=t}get virtual(){return this.options.files!==void 0}virtualSource(t){let n=this.options.files;if(n){let s=n.get(t);if(s!==void 0)return s;if(t.startsWith("stdlib/")&&t.endsWith(".vel"))return this.options.stdlib?.get(t.slice(7,-4))}}fileExists(t){return this.virtual?this.virtualSource(t)!==void 0:fe(t)}stdlibNameForPath(t){let n=Yt(t);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?Zt(t)!=="stdlib"&&!t.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:Zt(t)!==Vn?null:Rn.has(s)?s:null}loadRoot(t,n){let s=this.virtual?t:Xt(t);this.rootPath=s;let i=Be(t,n);this.loadModule(i,s,t,!0);let r=[];for(let o of this.completed)r.push(...o.items);return{imports:[],items:r}}loadModule(t,n,s,i){let r=this.cache.get(n);if(r)return r;this.loading.has(n)&&this.cycleError(t,n);let o=this.stdlibNameForPath(n),e=i?"":o!==null?`__std_${o}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let p=new Map;for(let x of t.imports){let T=x.module.name,S=x.alias?x.alias.name:xs(T);if(p.has(S))throw f("E0406",`module alias \`${S}\` is imported more than once`,x.alias?x.alias.pos:x.module.pos,S.length,"give each import a different alias");let I=W=>{p.set(S,{alias:S,pos:x.pos,module:W}),T!==S&&!p.has(T)&&p.set(T,{alias:T,pos:x.pos,module:W})};if(T==="web"){I(this.webModule());continue}if(gn(T)!==null){I(this.ioModule());continue}let w=gs(T),$=this.virtual?ys(Zt(n),`${T}.vel`):Xt(Zt(n),`${T}.vel`);if(!this.fileExists($)){let W=this.options.packages?.get(T)??this.options.packages?.get(T.replace(/_/g,"-"));if(W&&!this.virtual&&this.fileExists(W.entry))$=W.entry;else{let rt=!1;if(!this.virtual)for(let C of this.options.searchDirs??[]){let wt=Xt(C,`${T}.vel`);if(fe(wt)){$=wt,rt=!0;break}}if(!rt)if(this.virtual)this.options.stdlib?.has(w)&&($=`stdlib/${w}.vel`);else{let C=Xt(Vn,`${w}.vel`);Rn.has(w)&&fe(C)&&($=C)}}}let _=this.loading.get($);if(_!==void 0){let W=[...this.stack.slice(_),$].map(rt=>Yt(rt)).join(" -> ");throw f("E0406",`circular import: ${W}`,x.module.pos,T.length,"remove one import from the cycle")}if(!this.fileExists($)){let W=this.options.packages&&this.options.packages.size>0?`looked next to \`${Yt(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${Yt(s)}\` and in stdlib/`;throw f("E0406",`cannot find module file \`${T}.vel\``,x.module.pos,T.length,`${W}; create the file or fix the import name`)}let A;try{A=this.virtual?this.virtualSource($)??"":Pn($,"utf8")}catch{throw f("E0406",`cannot read module file \`${$}\``,x.module.pos,T.length)}let B=Be($,A),ot=this.loadModule(B,$,$,!1);I(ot)}let d=new Map;for(let x of t.items){if(x.kind==="fn"&&x.receiver)continue;let T=x.name.name;if(d.has(T))continue;let S=e+T;d.set(T,{canonical:S,kind:x.kind,arity:x.kind==="fn"?x.params.length:void 0})}let c={path:n,prefix:e,isRoot:i,own:d,imports:p,localFns:new Set},u=[];for(let x of t.items)if(x.kind==="fn")x.receiver||(x.name.name=c.own.get(x.name.name)?.canonical??x.name.name),this.rewriteFn(x,c),u.push(x);else if(x.kind==="struct"){x.name.name=c.own.get(x.name.name)?.canonical??x.name.name;for(let T of x.fields)T.type=this.rewriteType(T.type,c);u.push(x)}else{x.name.name=c.own.get(x.name.name)?.canonical??x.name.name;for(let T of x.variants)T.fields=T.fields.map(S=>this.rewriteType(S,c));u.push(x)}let g={path:n,prefix:e,exports:d,items:u};return this.cache.set(n,g),this.loading.delete(n),this.stack.pop(),this.completed.push(g),g}webModule(){if(this.builtinWeb)return this.builtinWeb;let t=new Map;t.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(Lt))t.set(n,{canonical:yn(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:t,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let t=new Map;for(let n of Object.keys(Wt))t.set(n,{canonical:fn(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:t,items:[]},this.builtinIo}cycleError(t,n){let s=this.loading.get(n)??0,i=[...this.stack.slice(s),n].map(o=>Yt(o)).join(" -> "),r=t.items[0]?.pos??t.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw f("E0406",`circular import: ${i}`,r,1,"remove one import from the cycle")}resolveModuleExport(t,n,s,i){let r=t.imports.get(n);if(!r)throw f("E0406",`unknown module alias \`${n}\``,i,n.length,"add `import name` at the top of the file");let o=r.module.exports.get(s);if(!o)throw f("E0406",`module \`${n}\` has no export \`${s}\``,i,n.length,"all top-level functions, structs and enums in that file are exported");return o}resolveEnumName(t,n,s){if(t.includes("::")){let i=t.split("::"),r=i[0],o=i.slice(1).join("::"),e=this.resolveModuleExport(s,r,o,n);if(e.kind!=="enum")throw f("E0406",`module \`${r}\` export \`${o}\` is not an enum`,n,r.length);return e.canonical}return s.own.get(t)?.canonical??t}rewriteType(t,n){if(t.name==="fn")return{...t,args:t.args.map(i=>this.rewriteType(i,n)),fnReturn:t.fnReturn?this.rewriteType(t.fnReturn,n):t.fnReturn};let s=t.name;if(s.includes("::")){let i=s.split("::"),r=i[0],o=i.slice(1).join("::"),e=this.resolveModuleExport(n,r,o,t.pos);if(e.kind==="fn")throw f("E0406",`module \`${r}\` export \`${o}\` is a function, not a type`,t.pos,r.length);s=e.canonical}else if(n.own.has(s)){let i=n.own.get(s);i.kind!=="fn"&&(s=i.canonical)}else if(s==="Node"){for(let i of n.imports.values())if(i.module.path==="<builtin:web>"){s="__web__Node";break}}return{...t,name:s,args:t.args.map(i=>this.rewriteType(i,n))}}collectLocalFns(t){let n=new Set,s=r=>{for(let o of r.stmts)o.kind==="nested_fn"?(n.add(o.decl.name.name),s(o.decl.body)):i(o)},i=r=>{r.kind==="if"?(s(r.then),r.else&&("stmts"in r.else?s(r.else):i(r.else))):(r.kind==="while"||r.kind==="for")&&s(r.body)};return s(t.body),n}rewriteFn(t,n){let s=this.collectLocalFns(t),i=n.localFns;n.localFns=s,t.receiver&&(t.receiver.type=this.rewriteType(t.receiver.type,n));for(let r of t.params)r.type=this.rewriteType(r.type,n);t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),n.localFns=i}rewriteBlock(t,n){for(let s of t.stmts)this.rewriteStmt(s,n)}rewriteStmt(t,n){switch(t.kind){case"let":case"var":t.type&&(t.type=this.rewriteType(t.type,n)),t.init=this.rewriteExpr(t.init,n);return;case"assign":t.target=this.rewriteExpr(t.target,n),t.value=this.rewriteExpr(t.value,n);return;case"if":this.rewriteIf(t,n);return;case"while":t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.body,n);return;case"for":t.iterable=this.rewriteExpr(t.iterable,n),this.rewriteBlock(t.body,n);return;case"nested_fn":for(let s of t.decl.params)s.type=this.rewriteType(s.type,n);t.decl.returnType&&(t.decl.returnType=this.rewriteType(t.decl.returnType,n)),this.rewriteBlock(t.decl.body,n);return;case"return":t.value&&(t.value=this.rewriteExpr(t.value,n));return;case"break":case"continue":return;case"expr_stmt":t.expr=this.rewriteExpr(t.expr,n);return}}rewriteIf(t,n){t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.then,n),t.else&&("stmts"in t.else?this.rewriteBlock(t.else,n):this.rewriteIf(t.else,n))}rewritePattern(t,n){t.enumName.name=this.resolveEnumName(t.enumName.name,t.enumName.pos,n)}rewriteExpr(t,n){switch(t.kind){case"int":case"float":case"bool":case"string":case"ident":return t;case"call":{if(t.calleeExpr)return t.calleeExpr=this.rewriteExpr(t.calleeExpr,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;if(!n.localFns.has(t.callee)){let s=n.own.get(t.callee);s&&s.kind==="fn"&&(t.callee=s.canonical)}return t.args=t.args.map(s=>this.rewriteExpr(s,n)),t}case"method_call":return t.base=this.rewriteExpr(t.base,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;case"unary":return t.operand=this.rewriteExpr(t.operand,n),t;case"binary":return t.left=this.rewriteExpr(t.left,n),t.right=this.rewriteExpr(t.right,n),t;case"struct_lit":{let s=t.structName;if(s.includes("::")){let i=s.split("::"),r=i[0],o=i.slice(1).join("::"),e=this.resolveModuleExport(n,r,o,t.namePos);if(e.kind!=="struct")throw f("E0406",`module \`${r}\` export \`${o}\` is not a struct`,t.namePos,r.length);s=e.canonical}else{let i=n.own.get(s);i&&i.kind==="struct"&&(s=i.canonical)}return t.structName=s,t.fields=t.fields.map(i=>({...i,value:this.rewriteExpr(i.value,n)})),t}case"field":return t.base=this.rewriteExpr(t.base,n),t;case"variant":{let s=t.enumName;if(n.imports.has(s)){let i=this.resolveModuleExport(n,s,t.variant.name,t.enumPos);if(i.kind!=="fn")throw f("E0406",`module \`${s}\` export \`${t.variant.name}\` is not a function`,t.variant.pos,t.variant.name.length);return t.called===!0||t.args.length>0||i.arity===void 0||i.arity===0?{kind:"call",callee:i.canonical,args:t.args.map(o=>this.rewriteExpr(o,n)),calleePos:t.enumPos,calleeEndCol:t.variant.endCol,pos:t.pos}:{kind:"ident",name:i.canonical,pos:t.pos,endCol:t.variant.endCol}}return t.enumName=this.resolveEnumName(s,t.enumPos,n),t.args=t.args.map(i=>this.rewriteExpr(i,n)),t}case"match":t.scrutinee=this.rewriteExpr(t.scrutinee,n);for(let s of t.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return t;case"list":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"index":return t.base=this.rewriteExpr(t.base,n),t.index=this.rewriteExpr(t.index,n),t;case"if_expr":return t.cond=this.rewriteExpr(t.cond,n),t.thenExpr=this.rewriteExpr(t.thenExpr,n),t.elseExpr=this.rewriteExpr(t.elseExpr,n),t;case"tuple":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"fn_expr":for(let s of t.params)s.type=this.rewriteType(s.type,n);return t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),t;case"interp":return t.parts=t.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),t;case"try":return t.expr=this.rewriteExpr(t.expr,n),t}}};function jn(h,t,n={}){return new Me(n).loadRoot(h,t)}var Jn=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
    // v0.19: user-defined struct keys with hash and eq methods.
    let by_word: Map<WordKey, Int> = Map::new()
    for word in words {
        let key = WordKey { text: word }
        by_word.insert(key, by_word.get_or(key, 0) + 1)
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
    let bump = fn (n: Int) -> Int { n + 1 }
    print("next red: " + from_int(bump(counts.get_or("red", 0))))
}
`}]}];var Oe={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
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
`};var bs=Jn,ks=new Map(Object.entries(Oe));function ws(h,t){return h.startsWith("stdlib/")&&h.endsWith(".vel")?Oe[h.slice(7,-4)]??"":t.get(h)??""}function vs(h,t,n){if(h instanceof At){let r=h.diag,o=pn(r,ws(r.pos.file,n));return{ok:!1,diagnostics:[{code:r.code,file:r.pos.file,line:r.pos.line,col:r.pos.col,message:r.message,help:r.help,text:o}],code:r.code,file:r.pos.file,line:r.pos.line,col:r.pos.col,message:r.message,help:r.help,error:o}}let s=h instanceof Error?h.message:String(h),i=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:t,line:1,col:1,message:s,text:i}],code:"E0400",file:t,line:1,col:1,message:s,error:i}}function An(h,t){let n=new Map;for(let i of h)n.set(i.name,i.source);let s=n.get(t);if(s===void 0){let i=`entry file \`${t}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:t,line:1,col:1,message:i,text:`error[E0406]: ${i}`}],code:"E0406",file:t,line:1,col:1,message:i,error:`error[E0406]: ${i}`}}try{let i=jn(t,s,{files:n,stdlib:ks}),r=Tn(i),o=Nn(r);return{ok:!0,wasm:Fn(o)}}catch(i){return vs(i,t,n)}}function Ts(h){return An([{name:"playground.vel",source:h}],"playground.vel")}return is(_s);})();
