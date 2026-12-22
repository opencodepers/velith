"use strict";var VelithPlayground=(()=>{var kt=Object.defineProperty;var us=Object.getOwnPropertyDescriptor;var ds=Object.getOwnPropertyNames;var fs=Object.prototype.hasOwnProperty;var ms=(p,e,n)=>e in p?kt(p,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):p[e]=n;var gs=(p,e)=>{for(var n in e)kt(p,n,{get:e[n],enumerable:!0})},xs=(p,e,n,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of ds(e))!fs.call(p,r)&&r!==n&&kt(p,r,{get:()=>e[r],enumerable:!(s=us(e,r))||s.enumerable});return p};var ys=p=>xs(kt({},"__esModule",{value:!0}),p);var $=(p,e,n)=>ms(p,typeof e!="symbol"?e+"":e,n);var Hs={};gs(Hs,{PRESETS:()=>Os,compile:()=>Js,compileProject:()=>ns});var Ge=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);$(this,"diag");this.name="CompileError",this.diag=n}};function f(p,e,n,s,r){return new Ge({code:p,message:e,pos:n,length:s,help:r})}function _n(p,e){let s=e.split(`
`)[p.pos.line-1]??"",r=String(p.pos.line),i=" ".repeat(r.length),a=s.replace(/\t/g," "),t=Math.max(1,p.pos.col),c=Math.max(1,p.length??1),u="^".repeat(Math.max(1,Math.min(c,a.length-t+1||c))),h=[];return h.push(`error[${p.code}]: ${p.message}`),h.push(`${i}--> ${p.pos.file}:${p.pos.line}:${t}`),h.push(`${i} |`),h.push(`${r} | ${a}`),h.push(`${i} | ${" ".repeat(t-1)}${u}`),p.help&&h.push(`${i} = help: ${p.help}`),h.join(`
`)}var Xe="__std_tensor__";var bs=`${Xe}Tensor`;function wn(p){return p===bs}var O={kind:"Int"},D={kind:"Float"},q={kind:"Bool"},A={kind:"String"},G={kind:"Unit"},je={kind:"Node"},_t={kind:"Error"},vn=1;function Q(){return{kind:"Var",id:vn++,instance:null}}function Tn(){vn=1}function At(p){return{kind:"Struct",name:p}}function ke(p,e=[]){return{kind:"Enum",name:p,args:e}}function ie(p){return{kind:"List",elem:p}}function Ze(p,e){return{kind:"Map",key:p,value:e}}function Qe(p){return{kind:"Set",elem:p}}function Ye(p){return{kind:"Tuple",elems:p}}function ct(p,e){return{kind:"Param",name:p,index:e}}function S(p){if(p.kind==="Var"&&p.instance){let e=S(p.instance);return p.instance=e,e}return p}function se(p){let e=S(p);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return e;case"Enum":return ke(e.name,e.args.map(se));case"List":return ie(se(e.elem));case"Map":return Ze(se(e.key),se(e.value));case"Set":return Qe(se(e.elem));case"Tuple":return Ye(e.elems.map(se));case"Fn":return{kind:"Fn",params:e.params.map(se),ret:se(e.ret)}}}function En(p){switch(p){case"Int":return O;case"Float":return D;case"Bool":return q;case"String":return A;case"Unit":return G;case"Node":return je}}function k(p){switch(p.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return p.name;case"Enum":return p.args.length===0?p.name:`${p.name}<${p.args.map(k).join(", ")}>`;case"Param":return p.name;case"List":return`List<${k(p.elem)}>`;case"Map":return`Map<${k(p.key)}, ${k(p.value)}>`;case"Set":return`Set<${k(p.elem)}>`;case"Tuple":return`(${p.elems.map(k).join(", ")})`;case"Fn":return`fn(${p.params.map(k).join(", ")}) -> ${k(p.ret)}`}}function Y(p,e){let n=S(p);switch(n.kind){case"Param":{let s=e.get(n.name);return s?se(s):n}case"List":return ie(Y(n.elem,e));case"Map":return Ze(Y(n.key,e),Y(n.value,e));case"Set":return Qe(Y(n.elem,e));case"Tuple":return Ye(n.elems.map(s=>Y(s,e)));case"Enum":return ke(n.name,n.args.map(s=>Y(s,e)));case"Fn":return{kind:"Fn",params:n.params.map(s=>Y(s,e)),ret:Y(n.ret,e)};default:return n}}var et={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},Gs=Object.keys(et);function In(p){return`__io__${p}`}function Sn(p){if(!p.startsWith("__io__"))return null;let e=p.slice(6);return Object.prototype.hasOwnProperty.call(et,e)?e:null}function Ln(p){return p==="io"||p==="std::io"||p==="std/io"?"io":null}var Ce={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"},event_key:{params:[],ret:"String"},event_shift:{params:[],ret:"Bool"},event_ctrl:{params:[],ret:"Bool"},event_alt:{params:[],ret:"Bool"},prevent_default:{params:[],ret:"Unit"},focus:{params:["Node"],ret:"Unit"},select:{params:["Node"],ret:"Unit"},copy_text:{params:["String"],ret:"Bool"},download:{params:["String","String"],ret:"Bool"},paste_text:{params:["String"],ret:"Unit"},event_x:{params:[],ret:"Int"},event_y:{params:[],ret:"Int"},capture:{params:["Node"],ret:"Unit"},element_at:{params:["Int","Int"],ret:"Node"}},Ut=["fetch","set_timeout","set_interval","clear_timeout","clear_interval","paste_text"],$n=Object.keys(Ce);function Vn(p){return`__web__${p}`}function tt(p){return`web_${p}`}function Fn(p){if(!p.startsWith("__web__"))return null;let e=p.slice(7);return Object.prototype.hasOwnProperty.call(Ce,e)?e:null}var wt={file:"<builtin>",line:0,col:0,offset:0},ht=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),Nn=new Set(["Int","Float","Bool","String"]),jt=new Set(["Int","Float","Bool","String","Unit"]);function Pn(p,e={}){return new Ht(p,e).run()}var Ht=class{constructor(e,n={}){$(this,"program");$(this,"signatures",new Map);$(this,"structs",new Map);$(this,"enums",new Map);$(this,"typeNames",new Map);$(this,"exprTypes",new Map);$(this,"floatLits",new Set);$(this,"constraints",[]);$(this,"scopes",[]);$(this,"captureScopes",null);$(this,"fnScopes",[]);$(this,"blockFns",new WeakMap);$(this,"methods",new Map);$(this,"callTargets",new Map);$(this,"methodCalls",new Map);$(this,"fnRefs",new Map);$(this,"valueCalls",new Map);$(this,"exprOwners",new Map);$(this,"webCalls",new Map);$(this,"ioCalls",new Map);$(this,"tensorShapes",new Map);$(this,"tensorBinary",new Map);$(this,"lambdaSigs",new Map);$(this,"methodRefs",new Map);$(this,"builtinValues",new Map);$(this,"fieldCalls",new Map);$(this,"collectingSignatures",!0);$(this,"pendingKeyChecks",[]);$(this,"lambdaCount",0);$(this,"ctx",null);$(this,"allowNoMain");this.program=e,this.allowNoMain=n.allowNoMain===!0}run(){Tn(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[ct("T",0)],pos:wt},{name:"Err",fields:[ct("E",1)],pos:wt}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[ct("T",0)],pos:wt},{name:"None",fields:[],pos:wt}]});for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let n=e.name.name,s=e.kind;if(jt.has(n)||n==="List"||n==="Result"||n==="Option"||n==="Map"||n==="Set")throw f(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,e.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw f(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,e.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw f("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let n={name:e.name.name,fields:[]};for(let s of e.fields){if(n.fields.some(r=>r.name===s.name.name))throw f("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(e.kind==="enum"){if(e.variants.length===0)throw f("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let n={name:e.name.name,variants:[]};for(let s of e.variants){if(n.variants.some(r=>r.name===s.name.name))throw f("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e;if(n.receiver){let r=n.name.name,i=S(this.resolveTypeExpr(n.receiver.type,[]));if(i.kind!=="Struct")throw f("E0320",`method receiver must be a struct, found \`${k(i)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw f("E0323",`method \`${i.name}.${r}\` cannot declare type parameters`,n.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let a=`${i.name}$${r}`;if(this.signatures.has(a)||this.methods.get(i.name)?.has(r))throw f("E0311",`method \`${r}\` is declared more than once on struct \`${i.name}\``,n.name.pos,r.length,"method names must be unique on a struct");n.name.name=a;let t=this.registerSignature(n,a,n.receiver),c=this.methods.get(i.name);c||(c=new Map,this.methods.set(i.name,c)),c.set(r,t);continue}let s=n.name.name;if(this.signatures.has(s))throw f("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(ht.has(s))throw f("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);this.collectingSignatures=!1,this.checkPendingKeyTypes();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let n=S(e.returnType);n.kind==="Var"&&(n.instance=G)}for(let e of this.constraints)this.checkConstraint(e);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary,lambdaSigs:this.lambdaSigs,methodRefs:this.methodRefs,builtinValues:this.builtinValues,fieldCalls:this.fieldCalls}}registerSignature(e,n,s){let r=[];for(let h of e.typeParams){if(r.includes(h.name))throw f("E0323",`type parameter \`${h.name}\` is declared more than once`,h.pos,h.name.length);if(jt.has(h.name)||h.name==="List"||h.name==="Map"||h.name==="Set"||this.typeNames.has(h.name))throw f("E0323",`type parameter \`${h.name}\` has the same name as a type`,h.pos,h.name.length,"use a name like `T`");r.push(h.name)}let i=[],a=[];if(s){let h=this.resolveTypeExpr(s.type,r);i.push(h),a.push(s.name.name)}for(let h of e.params){if(a.includes(h.name.name))throw f("E0315",`parameter \`${h.name.name}\` is declared more than once`,h.name.pos,h.name.name.length,"give each parameter a different name");let d=this.resolveTypeExpr(h.type,r);if(d.kind==="Unit")throw f("E0301",`parameter \`${h.name.name}\` cannot have type \`Unit\``,h.type.pos,4,'Unit means "no value"; remove the parameter');i.push(d),a.push(h.name.name)}let t=e.returnType!==null,c=e.returnType?this.resolveTypeExpr(e.returnType,r):Q(),u={name:n,typeParams:r,params:i,paramNames:a,returnType:c,declaredReturn:t,decl:e,nested:!1,captures:[],localNames:new Set(a)};return this.signatures.set(n,u),u}collectNested(e,n){let s=new Map;for(let r of e.stmts){if(r.kind!=="nested_fn")continue;let i=r.decl;if(i.receiver)throw f("E0320","a method must be declared at the top level",i.receiver.pos,i.receiver.name.name.length,"move the method out of the block, next to the struct");let a=i.name.name;if(s.has(a))throw f("E0311",`function \`${a}\` is declared more than once in this block`,i.name.pos,a.length,"nested function names must be unique in a block");let t=`${n}$${a}`,c=2;for(;this.signatures.has(t);)t=`${n}$${a}$${c}`,c+=1;if(ht.has(a))throw f("E0316",`\`${a}\` is a built-in function and cannot be redefined`,i.name.pos,a.length,"choose another function name");i.name.name=t;let u=this.registerSignature(i,t,null);u.nested=!0,s.set(a,u)}this.blockFns.set(e,s);for(let r of e.stmts)this.collectNestedInStmt(r,n)}collectNestedInStmt(e,n){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,n),e.else&&("stmts"in e.else?this.collectNested(e.else,n):this.collectNestedInStmt(e.else,n))):e.kind==="while"?this.collectNested(e.body,n):e.kind==="for"&&this.collectNested(e.body,n)}resolveTypeExpr(e,n){let s=e.name;if(s==="fn"){if(!e.fnReturn)throw f("E0323","function type needs a return type",e.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:e.args.map(a=>this.resolveTypeExpr(a,n)),ret:this.resolveTypeExpr(e.fnReturn,n)}}if(s==="tuple"){if(e.args.length<2)throw f("E0329","a tuple type needs at least two element types",e.pos,1,"write `(Int, String)`");let a=e.args.map(t=>this.resolveTypeExpr(t,n));for(let t=0;t<a.length;t++)if(S(a[t]).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",e.args[t].pos,4,'Unit means "no value"; remove the element');return Ye(a)}if(s==="__web__Node"){if(e.args.length>0)throw f("E0323","type `Node` does not take type arguments",e.pos,4);return je}let r=n.indexOf(s);if(r>=0){if(e.args.length>0)throw f("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return ct(s,r)}if(jt.has(s)){if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return En(s)}if(s==="List"){if(e.args.length!==1)throw f("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return ie(this.resolveTypeExpr(e.args[0],n))}if(s==="Result"||s==="Option"){let a=s==="Result"?2:1;if(e.args.length!==a)throw f("E0323",`\`${s}\` needs ${a} type argument${a===1?"":"s"}`,e.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return ke(s,e.args.map(t=>this.resolveTypeExpr(t,n)))}if(s==="Map"){if(e.args.length!==2)throw f("E0323","`Map` needs two type arguments",e.pos,3,"write `Map<String, Int>`");let a=this.resolveTypeExpr(e.args[0],n),t=this.resolveTypeExpr(e.args[1],n);return this.validateKeyType(a,e.args[0].pos,"Map"),Ze(a,t)}if(s==="Set"){if(e.args.length!==1)throw f("E0323","`Set` needs one type argument",e.pos,3,"write `Set<String>`");let a=this.resolveTypeExpr(e.args[0],n);return this.validateKeyType(a,e.args[0].pos,"Set"),Qe(a)}if(e.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let i=this.typeNames.get(s);if(i==="struct")return At(s);if(i==="enum")return ke(s);throw f("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(e,n,s){let r=S(e);if(!(r.kind==="Error"||r.kind==="Var"||r.kind==="IntLit"||r.kind==="Param")&&!(r.kind==="Int"||r.kind==="Float"||r.kind==="String")){if(r.kind==="Struct"){if(this.collectingSignatures){this.pendingKeyChecks.push({t:e,pos:n,owner:s});return}this.validateStructKey(r.name,n,s);return}throw f("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${k(r)}\``,n,s.length,"use a `String`, `Int` or `Float` key type")}}checkPendingKeyTypes(){let e=this.pendingKeyChecks;this.pendingKeyChecks=[];for(let n of e)this.validateKeyType(n.t,n.pos,n.owner)}validateStructKey(e,n,s){let r=this.methods.get(e),i=s==="Map"?"a Map key":"a Set element",a=`declare \`fn (k: ${e}) hash() -> Int\` and \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,t=`${s} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${e}\` (${i})`,c=r?.get("hash");if(!c)throw f("E0328",`${t}: missing method \`hash\``,n,e.length,a);if(c.params.length!==1||S(c.returnType).kind!=="Int")throw f("E0328",`${t}: method \`hash\` must have signature \`fn (k: ${e}) hash() -> Int\``,n,e.length,a);let u=r?.get("eq");if(!u)throw f("E0328",`${t}: missing method \`eq\``,n,e.length,a);let h=u.params.length===2?S(u.params[1]):null;if(u.params.length!==2||h?.kind!=="Struct"||h.name!==e||S(u.returnType).kind!=="Bool")throw f("E0328",`${t}: method \`eq\` must have signature \`fn (k: ${e}) eq(other: ${e}) -> Bool\``,n,e.length,a)}checkTypeCycles(){let e=new Map,n=r=>{let i=this.structs.get(r);if(i)return i.fields.map(t=>({type:t.type,pos:t.pos}));let a=this.enums.get(r);if(a){let t=[];for(let c of a.variants)for(let u of c.fields)t.push({type:u,pos:c.pos});return t}return[]},s=(r,i)=>{e.set(r,1);for(let a of n(r)){let t=S(a.type);if(t.kind==="Struct"||t.kind==="Enum"){let c=t.name,u=e.get(c);if(u===1)throw f("E0320",`type \`${c}\` contains itself by value`,i??a.pos,c.length,`use \`List<${c}>\` to make a recursive type`);u===void 0&&s(c,i??a.pos)}}e.set(r,2)};for(let r of this.typeNames.keys())e.get(r)===void 0&&s(r)}lookupField(e,n){let s=this.structs.get(e);if(!s)return null;let r=s.fields.find(i=>i.name===n);return r?r.type:null}fieldNames(e){let n=this.structs.get(e);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let n=this.enums.get(e);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s)return s}return null}bind(e,n){this.scopes[this.scopes.length-1].set(e,n),this.ctx&&this.ctx.sig.localNames.add(e)}lookupCapture(e){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(e);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(i=>i.name===e)&&r.captures.push({name:e,type:s.type}),s}}return null}propagateCaptures(){let e=!0;for(;e;){e=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of n){let i=this.exprOwners.get(s);if(!(!i||!i.nested||i===r))for(let a of r.captures)i.localNames.has(a.name)||i.captures.some(t=>t.name===a.name)||(i.captures.push({name:a.name,type:a.type}),e=!0)}}}unify(e,n,s,r,i){let a=S(e),t=S(n);if(a===t)return a;if(a.kind==="Error"||t.kind==="Error")return _t;if(a.kind==="Var")return a.instance=t,t;if(t.kind==="Var")return t.instance=a,a;if((a.kind==="Int"||a.kind==="IntLit")&&(t.kind==="Int"||t.kind==="IntLit"))return O;if(a.kind==="Float"&&t.kind==="IntLit")return this.floatLits.add(t.expr),D;if(a.kind==="IntLit"&&t.kind==="Float")return this.floatLits.add(a.expr),D;if(a.kind==="Struct"&&t.kind==="Struct"&&a.name===t.name)return a;if(a.kind==="Enum"&&t.kind==="Enum"&&a.name===t.name){if(a.args.length===0)return a;if(a.args.length!==t.args.length)throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(t)}\``,s,i,r);let c=a.args.map((u,h)=>this.unify(u,t.args[h],s,r,i));return ke(a.name,c)}if(a.kind==="Param"&&t.kind==="Param"&&a.name===t.name&&a.index===t.index)return a;if(a.kind==="List"&&t.kind==="List"){let c=this.unify(a.elem,t.elem,s,r,i);return ie(c)}if(a.kind==="Map"&&t.kind==="Map"){let c=this.unify(a.key,t.key,s,r,i),u=this.unify(a.value,t.value,s,r,i);return Ze(c,u)}if(a.kind==="Set"&&t.kind==="Set"){let c=this.unify(a.elem,t.elem,s,r,i);return Qe(c)}if(a.kind==="Tuple"&&t.kind==="Tuple"){if(a.elems.length!==t.elems.length)throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(t)}\``,s,i,r);let c=a.elems.map((u,h)=>this.unify(u,t.elems[h],s,r,i));return Ye(c)}if(a.kind==="Fn"&&t.kind==="Fn"&&a.params.length===t.params.length){for(let c=0;c<a.params.length;c++)this.unify(a.params[c],t.params[c],s,r,i);return this.unify(a.ret,t.ret,s,r,i),a}throw f("E0301",`type mismatch: expected \`${k(a)}\`, found \`${k(t)}\``,s,i,r)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let n of e.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(e,n){if(this.lookupCapture(e))throw f("E0318",`captured variable \`${e}\` is read-only inside a nested function`,n,e.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(e,n,s){if(ht.has(e))throw f("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,n,e.length,"choose another name")}bindPattern(e,n,s,r,i="a variable name"){if(e.kind==="wildcard")return;if(e.kind==="name"){let t=e.name.name;if(this.checkNoBuiltinName(t,e.name.pos,i),r.has(t))throw f("E0315",`binding \`${t}\` is given more than once`,e.name.pos,t.length,"give each tuple slot a different name");r.add(t),this.bind(t,{type:n,mutable:s});return}let a=S(n);if(a.kind==="Error"){for(let t of e.elems)this.bindPattern(t,_t,s,r,i);return}if(a.kind==="Var")throw f("E0329","cannot destructure a value whose type is not known yet",e.pos,1,"add a type annotation, for example `let (a, b): (Int, String) = value`");if(a.kind==="Param")throw f("E0329",`cannot destructure the type parameter \`${a.name}\` with a tuple pattern`,e.pos,1,"a generic function body cannot destructure a type parameter");if(a.kind!=="Tuple")throw f("E0329",`cannot destructure \`${k(a)}\` with a tuple pattern`,e.pos,1,"a tuple pattern needs a tuple value; bind it with a plain name instead");if(a.elems.length!==e.elems.length)throw f("E0329",`tuple pattern has ${e.elems.length} slot${e.elems.length===1?"":"s"}, but \`${k(a)}\` has ${a.elems.length}`,e.pos,1,`write a pattern with ${a.elems.length} slot${a.elems.length===1?"":"s"}, using \`_\` to ignore a slot`);for(let t=0;t<e.elems.length;t++)this.bindPattern(e.elems[t],a.elems[t],s,r,i)}checkStmt(e){switch(e.kind){case"let":case"var":{let n=e.pattern,s=n.kind==="name"?n.name:null;s&&this.checkNoBuiltinName(s.name,s.pos,"a variable name");let r=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(r&&S(r).kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation'):f("E0301","a bound pattern cannot have type `Unit`",e.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(e.init,r??void 0),a;if(r)a=this.unify(r,i,e.init.pos,`the annotation says \`${k(r)}\`, but the value is \`${k(i)}\``);else{a=i;let t=S(a);if(n.kind!=="wildcard"&&t.kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,s.pos,s.name.length,'Unit means "no value"; remove the binding or use the expression directly'):f("E0301","this value cannot be bound: it has type `Unit`",e.init.pos,1,'Unit means "no value"; remove the binding or use the expression directly');t.kind==="IntLit"&&(a=O),s&&S(a).kind==="Var"&&this.constraints.push({kind:"varUnit",name:s.name,type:a,pos:s.pos})}n.kind==="name"?this.bind(n.name.name,{type:a,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)}):n.kind==="tuple"&&this.bindPattern(n,a,e.kind==="var",new Set);return}case"assign":{let n=e.target;if(n.kind==="field"){this.checkFieldAssign(n,e.value);return}if(n.kind!=="ident")throw f("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),f("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw f("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let r=this.checkExpr(e.value,s.type);this.unify(s.type,r,e.value.pos,`\`${n.name}\` has type \`${k(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(e.iterable),s=S(n);if(s.kind!=="List"){let r=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw f("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${k(n)}\``,e.iterable.pos,1,r)}this.scopes.push(new Map),this.bindPattern(e.pattern,s.elem,!1,new Set,"a loop variable name"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(e.value===null)this.unify(n,G,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,n);this.unify(n,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw f("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw f("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(e.decl.name.name),s=this.ctx,r=this.scopes,i=this.captureScopes;this.captureScopes=i?[...i,...r]:[...r],this.scopes=[new Map];for(let a=0;a<e.decl.params.length;a++)this.scopes[0].set(n.paramNames[a],{type:n.params[a],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=i,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,n){if(e.base.kind!=="ident")throw f("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,e.base.pos),f("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,r.type),!r.mutable)throw f("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let i=S(r.type),a=e.field.name;if(i.kind==="Struct"){let t=this.lookupField(i.name,a);if(!t)throw f("E0320",`struct \`${i.name}\` has no field \`${a}\``,e.field.pos,a.length,`fields of \`${i.name}\`: ${this.fieldNames(i.name)}`);let c=this.checkExpr(n,t);this.unify(t,c,n.pos,`field \`${a}\` has type \`${k(t)}\``),this.exprTypes.set(e,t);return}if(i.kind==="Var"){let t=this.checkExpr(n),c=Q();this.exprTypes.set(e,c),this.constraints.push({kind:"fieldAssign",base:r.type,field:a,result:c,value:t,pos:e.field.pos});return}throw f("E0320",`cannot assign to a field of \`${s}\`: \`${k(i)}\` is not a struct`,e.field.pos,a.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${k(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,n){let s=this.checkExpr(e,q);this.unify(q,s,e.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${k(s)}\``)}checkExpr(e,n){let s=this.checkExprInner(e,n);return this.exprTypes.set(e,s),s}checkExprInner(e,n){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return D;case"bool":return q;case"string":return A;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;let r=this.lookupCapture(e.name);if(r)return r.staticShape&&this.tensorShapes.set(e,r.staticShape),r.type;let i=this.lookupFn(e.name)??this.signatures.get(e.name);if(i){if(i.typeParams.length>0)throw f("E0326",`generic function \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig),{kind:"Fn",params:i.params.slice(),ret:i.returnType}}if(ht.has(e.name))return this.checkBuiltinValue(e,n);throw f("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(e,n);case"method_call":return this.checkMethodCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?n&&S(n).kind==="Float"?D:void 0:q);if(e.op==="!")return this.unify(q,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${k(s)}\``),q;let r=S(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw f("E0307",`unary \`-\` is not defined for \`${k(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,n);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e,n);case"tuple":{let s=[];for(let i of e.elems){let a=this.checkExpr(i,(n&&S(n).kind==="Tuple",void 0));if(S(a).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",i.pos,1,'Unit means "no value"; remove the element');s.push(a)}let r=Ye(s);if(n!==void 0){let i=S(n);if(i.kind==="Tuple"&&i.elems.length===e.elems.length){for(let a=0;a<e.elems.length;a++)this.unify(i.elems[a],s[a],e.elems[a].pos,`tuple element ${a+1} has type \`${k(i.elems[a])}\``);return i}}return r}case"fn_expr":return this.checkFnExpr(e);case"variant":return this.checkVariant(e,n);case"match":return this.checkMatch(e);case"try":return this.checkTry(e);case"list":return this.checkList(e,n);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,n),r=this.checkExpr(e.elseExpr,n??s);return this.unify(s,r,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${k(S(s))}\` and the else branch is \`${k(S(r))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),i=S(r);if(i.kind==="Param")throw f("E0324",`cannot put the type parameter \`${i.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(i.kind!=="Int"&&i.kind!=="IntLit"&&i.kind!=="Float"&&i.kind!=="Bool"&&i.kind!=="String"&&i.kind!=="Var"&&i.kind!=="Error"&&!(i.kind==="Tuple"&&this.isPrintableTuple(i)))throw f("E0324",`cannot put \`${k(i)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first")}return A}}}isPrintableTuple(e){return e.elems.every(n=>{let s=S(n);return s.kind==="Int"||s.kind==="IntLit"||s.kind==="Float"||s.kind==="Bool"||s.kind==="String"||s.kind==="Var"||s.kind==="Error"?!0:s.kind==="Tuple"?this.isPrintableTuple(s):!1})}checkFnExpr(e){if(this.ctx&&this.ctx.sig.typeParams.length>0)throw f("E0326","anonymous functions inside generic functions are not supported yet",e.pos,2,"move the anonymous function to a non-generic function, or use a named function");let n=`__vel_lambda_${this.lambdaCount++}`;for(;this.signatures.has(n);)n=`__vel_lambda_${this.lambdaCount++}`;if(e.returnType!==null&&e.body.stmts.length>0){let c=e.body.stmts[e.body.stmts.length-1];c.kind==="expr_stmt"&&(e.body.stmts[e.body.stmts.length-1]={kind:"return",value:c.expr,pos:c.pos})}let s={kind:"fn",name:{name:n,pos:e.pos,endCol:e.endCol},receiver:null,typeParams:[],params:e.params,returnType:e.returnType,body:e.body,pos:e.pos},r=this.registerSignature(s,n,null);r.nested=!0,this.lambdaSigs.set(e,r),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let i=this.ctx,a=this.scopes,t=this.captureScopes;this.captureScopes=t?[...t,...a]:[...a],this.scopes=[new Map];for(let c=0;c<r.params.length;c++)this.scopes[0].set(r.paramNames[c],{type:r.params[c],mutable:!1});return this.ctx={sig:r,loopDepth:0},this.checkBlock(e.body),this.ctx=i,this.scopes=a,this.captureScopes=t,this.constraints.push({kind:"returnPath",sig:r}),{kind:"Fn",params:r.params.slice(),ret:r.returnType}}checkBuiltinValue(e,n){let s=n?S(n):null;if(!s||s.kind!=="Fn")throw f("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\`, or pass it where a function type is expected`);let r=new Map,i=[];for(let c=0;c<s.params.length;c++){let u=`__vel_bp_${c}`;r.set(u,{type:s.params[c],mutable:!1}),i.push({kind:"ident",name:u,pos:e.pos,endCol:e.endCol})}let a={kind:"call",callee:e.name,args:i,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};this.scopes.push(r);let t;try{t=this.checkBuiltin(a,s.ret)}finally{this.scopes.pop()}return this.unify(s.ret,t,e.pos,`built-in \`${e.name}\` used as a value returns \`${k(t)}\`, but the expected function returns \`${k(s.ret)}\``),this.builtinValues.set(e,s),s}lookupFn(e){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(e);if(s)return s}return null}checkStructLit(e){let n=e.structName,s=this.typeNames.get(n);if(s===void 0)throw f("E0320",`cannot find struct \`${n}\``,e.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw f("E0320",`\`${n}\` is an enum, not a struct`,e.namePos,n.length,`create a value with \`${n}::Variant\``);let r=this.structs.get(n),i=new Set,a=new Map;for(let t of e.fields){let c=t.name.name;if(i.has(c))throw f("E0320",`field \`${c}\` is given more than once`,t.name.pos,c.length,"give each field one value");i.add(c);let u=this.lookupField(n,c);if(u===null)throw f("E0320",`struct \`${n}\` has no field \`${c}\``,t.name.pos,c.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let h=this.checkExpr(t.value,u);this.unify(u,h,t.value.pos,`field \`${c}\` has type \`${k(u)}\``),a.set(c,t.value)}for(let t of r.fields)if(!i.has(t.name))throw f("E0320",`struct literal for \`${n}\` is missing field \`${t.name}\``,e.namePos,n.length,`add \`${t.name}: ...\`, or check the field name`);return At(n)}checkField(e,n){let s=this.checkExpr(e.base),r=S(s),i=e.field.name;if(/^[0-9]+$/.test(i)){let a=Number(i);if(r.kind==="Tuple"){if(a>=r.elems.length)throw f("E0329",`tuple \`${k(r)}\` has ${r.elems.length} fields, so .${a} is out of range`,e.field.pos,i.length,`use .0 to .${r.elems.length-1}`);return r.elems[a]}if(r.kind==="Error")return _t;throw r.kind==="Var"?f("E0329",`cannot access .${a} because the type of the value is not known yet`,e.field.pos,i.length,"add a type annotation to the variable"):r.kind==="Param"?f("E0329",`cannot access .${a} on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use tuple fields of a type parameter"):f("E0320",`cannot access field .${a} on a value of type \`${k(r)}\``,e.field.pos,i.length,"numeric field access works on tuples only")}if(r.kind==="Struct"){let a=this.lookupField(r.name,i);if(a===null){let t=this.methods.get(r.name)?.get(i);if(t)return this.methodRefs.set(e,t),{kind:"Fn",params:t.params.slice(1),ret:t.returnType};throw f("E0320",`struct \`${r.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`)}return a}if(r.kind==="Var"){let a=Q();return this.constraints.push({kind:"fieldRead",base:s,field:i,result:a,pos:e.field.pos}),a}throw r.kind==="Param"?f("E0320",`cannot access a field on the type parameter \`${r.name}\``,e.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):f("E0320",`cannot access field \`${i}\` on a value of type \`${k(r)}\``,e.field.pos,i.length,"field access works on structs only")}checkVariant(e,n){let s=e.enumName;if(s==="Map"||s==="Set"){if(e.variant.name!=="new")throw f("E0321",`\`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(e.args.length!==0)throw f("E0321",`\`${s}::new\` takes no arguments`,e.pos,s.length,`write \`${s}::new()\``);let d=s==="Map"?Ze(Q(),Q()):Qe(Q());n!==void 0&&this.unify(n,d,e.pos,`the expected type is \`${k(S(n))}\``,s.length);let g=S(d);return g.kind==="Map"&&this.validateKeyType(g.key,e.pos,"Map"),g.kind==="Set"&&this.validateKeyType(g.elem,e.pos,"Set"),d}let r=this.typeNames.get(s);if(r===void 0)throw f("E0321",`cannot find enum \`${s}\``,e.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(r==="struct")throw f("E0321",`\`${s}\` is a struct, not an enum`,e.enumPos,s.length,`create a value with \`${s} { ... }\``);let i=this.enums.get(s),a=i.variants.find(d=>d.name===e.variant.name);if(!a)throw f("E0321",`enum \`${s}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(e.args.length!==a.fields.length){let d=a.fields.length;throw f("E0321",`variant \`${s}::${a.name}\` takes ${d} ${d===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,d===0?`write \`${s}::${a.name}\` without parentheses`:void 0)}let t=i.typeParams??[],c=t.map(()=>Q()),u=ke(s,c);n!==void 0&&this.unify(n,u,e.pos,`the expected type is \`${k(S(n))}\``,s.length);let h=new Map;t.forEach((d,g)=>h.set(d,c[g]));for(let d=0;d<e.args.length;d++){let g=e.args[d],b=Y(a.fields[d],h),v=this.checkExpr(g,b);this.unify(b,v,g.pos,`value ${d+1} of \`${s}::${a.name}\` has type \`${k(b)}\``)}return u}specializeEnum(e){let n=this.enums.get(e.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((r,i)=>s.set(r,e.args[i]??Q())),{name:e.name,variants:n.variants.map(r=>({name:r.name,fields:r.fields.map(i=>Y(i,s)),pos:r.pos}))}}checkMatch(e){let n=this.checkExpr(e.scrutinee),s=S(n);if(s.kind==="Var")throw f("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw f("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw f("E0322",`\`match\` needs an enum value, found \`${k(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let r=this.specializeEnum(s);if(e.arms.length===0)throw f("E0322","`match` needs at least one arm",e.pos,5);let i=new Set,a=Q();for(let c of e.arms)this.checkArm(c,s.name,r,i,a);let t=r.variants.filter(c=>!i.has(c.name));if(t.length>0){let c=k(s),u=t.map(h=>`\`${c}::${h.name}\``).join(", ");throw f("E0322",`\`match\` does not cover ${u}`,e.pos,5,`add ${t.length===1?"an arm":"arms"} for ${u}`)}return a}checkTry(e){let n=S(this.checkExpr(e.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw f("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",e.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,r=S(s.returnType),i=k(n),a=n.name==="Result"?`Result<..., ${k(n.args[1])}>`:"Option<...>";if(r.kind!=="Enum"||r.name!==n.name||r.args.length===0){let t=k(s.returnType),c;throw r.kind==="Var"&&!s.declaredReturn?c=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${a}\``:`declare the return type of \`${s.name}\` as \`-> ${a}\`, or handle the error with \`match\``:n.name==="Result"&&r.kind==="Enum"&&r.name==="Option"?c=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&r.kind==="Enum"&&r.name==="Result"?c=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${a}\``:c=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\``,f("E0327",`\`?\` on \`${i}\` cannot return from function \`${s.name}\`, which returns \`${t}\``,e.pos,1,c)}return n.name==="Result"&&this.unify(r.args[1],n.args[1],e.pos,`\`?\` returns the error from \`${i}\`; the error type must match the return type \`${k(r)}\``,1),S(n.args[0]??Q())}checkArm(e,n,s,r,i){let a=e.pattern;if(a.enumName.name!==n)throw this.typeNames.get(a.enumName.name)===void 0?f("E0322",`cannot find enum \`${a.enumName.name}\``,a.enumName.pos,a.enumName.name.length):f("E0322",`pattern \`${a.enumName.name}::${a.variant.name}\` does not match an enum of type \`${n}\``,a.pos,a.enumName.name.length,`use \`${n}::...\` here`);let t=s.variants.find(u=>u.name===a.variant.name);if(!t)throw f("E0322",`enum \`${n}\` has no variant \`${a.variant.name}\``,a.variant.pos,a.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(r.has(t.name))throw f("E0322",`variant \`${n}::${t.name}\` is already covered by an earlier arm`,a.pos,n.length);if(r.add(t.name),a.bindings.length!==t.fields.length){let u=t.fields.length;throw f("E0322",`pattern \`${n}::${t.name}\` needs ${u} ${u===1?"binding":"bindings"}, but ${a.bindings.length} ${a.bindings.length===1?"was":"were"} given`,a.pos,n.length,u===0?`write \`${n}::${t.name}\` without parentheses`:`write \`${n}::${t.name}(${t.fields.map((h,d)=>`x${d+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let u=0;u<a.bindings.length;u++){let h=a.bindings[u];if(h.name!=="_"){if(this.checkNoBuiltinName(h.name,h.pos,"a binding name"),a.bindings.slice(0,u).some(d=>d.name===h.name))throw f("E0315",`binding \`${h.name}\` is given more than once`,h.pos,h.name.length,"give each binding a different name");this.bind(h.name,{type:t.fields[u],mutable:!1})}}let c=this.checkExpr(e.body,S(i).kind==="Var"?void 0:i);this.scopes.pop(),this.unify(i,c,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,n){let s=n?S(n):null;if(s&&s.kind==="List"){let a=s.elem,t=S(a);for(let c=0;c<e.elems.length;c++){let u=e.elems[c],h=this.checkExpr(u,t.kind==="Var"||t.kind==="IntLit"?a:t);t=this.unify(a,h,u.pos,"all list elements must have the same type")}return ie(t)}if(e.elems.length===0)throw f("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=e.elems[0],i=this.checkExpr(r);for(let a=1;a<e.elems.length;a++){let t=e.elems[a],c=this.checkExpr(t);i=this.unify(i,c,t.pos,"all list elements must have the same type")}return ie(i)}checkIndex(e){let n=this.checkExpr(e.base),s=this.checkExpr(e.index,O);this.unify(O,s,e.index.pos,`a list index must be \`Int\`, found \`${k(s)}\``);let r=S(n);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let i=Q();return this.constraints.push({kind:"indexRead",base:n,result:i,pos:e.index.pos}),i}throw r.kind==="Param"?f("E0323",`cannot index into a value of the type parameter \`${r.name}\``,e.base.pos,1,"indexing works on `List` values only"):f("E0323",`only a \`List\` can be indexed, found \`${k(r)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,n){if(e.args.length!==n)throw f("E0303",e.args.length===0?`\`${e.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}methodNames(e){let n=this.methods.get(e);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(e){let n=this.checkExpr(e.base),s=S(n),r=e.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let t=k(s);if(r==="unwrap"||r==="expect"){let c=r==="unwrap"?0:1;if(e.args.length!==c)throw f("E0303",`method \`${t}.${r}\` takes ${c} ${c===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,r==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message');if(r==="expect"){let u=e.args[0],h=this.checkExpr(u,A);this.unify(A,h,u.pos,"the message of `expect` has type `String`")}return s.args[0]??Q()}throw f("E0320",`\`${t}\` has no method \`${r}\``,e.method.pos,r.length,"use `unwrap()`, `expect(message)`, or `match` on Result and Option values")}if(s.kind==="List"&&(r==="map"||r==="filter"||r==="fold"))return this.checkListMethod(e,s);if(s.kind==="Map")return this.checkMapMethod(e,s);if(s.kind==="Set")return this.checkSetMethod(e,s);if(s.kind==="Var")throw f("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,e.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw f("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,e.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw f("E0320",`cannot call method \`${r}\` on a value of type \`${k(n)}\``,e.method.pos,r.length,"methods work on structs only");let i=this.methods.get(s.name)?.get(r);if(!i){let t=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`,c=this.lookupField(s.name,r);if(c!==null){let u=S(c);if(u.kind==="Fn"){if(e.args.length!==u.params.length)throw f("E0303",`this function field takes ${u.params.length} argument${u.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the field type is \`${k(c)}\``);for(let h=0;h<e.args.length;h++){let d=e.args[h],g=this.checkExpr(d,u.params[h]);this.unify(u.params[h],g,d.pos,`argument ${h+1} of function field \`${r}\` has type \`${k(u.params[h])}\``)}return this.fieldCalls.set(e,c),this.ctx&&this.exprOwners.set(e,this.ctx.sig),u.ret}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,`\`${r}\` is a field of type \`${k(c)}\`; call it with value.${r}() only when that type is a function`)}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,t)}this.methodCalls.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let a=i.params.length-1;if(e.args.length!==a)throw f("E0303",`method \`${s.name}.${r}\` takes ${a} ${a===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(${i.params.slice(1).map(k).join(", ")}) -> ${k(i.returnType)}\``);for(let t=0;t<e.args.length;t++){let c=e.args[t],u=i.params[t+1],h=this.checkExpr(c,u);this.unify(u,h,c.pos,`argument ${t+1} of method \`${r}\` has type \`${k(u)}\``)}return i.returnType}checkListMethod(e,n){let s=e.method.name,r=n.elem;if(s==="map"||s==="filter"){if(e.args.length!==1)throw f("E0303",`method \`List.${s}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,`call it as \`list.${s}(function)\``);let h=s==="map"?Q():q,d={kind:"Fn",params:[r],ret:h},g=e.args[0],b=this.checkExpr(g,d);return this.unify(d,b,g.pos,s==="map"?`\`List.map\` needs a function from \`${k(r)}\` to a result type`:`\`List.filter\` needs a function \`fn(${k(r)}) -> Bool\``),s==="map"?ie(h):ie(r)}if(e.args.length!==2)throw f("E0303",`method \`List.fold\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length,"call it as `list.fold(initial, function)`");let i=e.args[0],a=e.args[1],t=this.checkExpr(i),c={kind:"Fn",params:[t,r],ret:t},u=this.checkExpr(a,c);return this.unify(c,u,a.pos,`\`List.fold\` needs a function \`fn(${k(t)}, ${k(r)}) -> ${k(t)}\``),t}checkWebCallback(e,n,s,r){let i=this.checkExpr(e),a=S(i),t=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(a.kind!=="Fn")throw f("E0301",`the ${r} callback of \`${s}\` must be \`${t}\`, found \`${k(i)}\``,e.pos,void 0,"pass a named function or a nested function with that signature");let c=a.params.length===n.length;if(c){for(let h=0;h<n.length;h++)if(S(a.params[h]).kind!==n[h]){c=!1;break}}let u=S(a.ret).kind;if(c&&u==="Var"&&(S(a.ret).instance=G),!(c&&(u==="Unit"||u==="Var")))throw f("E0301",`the ${r} callback of \`${s}\` must be \`${t}\`, found \`${k(i)}\``,e.pos,void 0,`the expected type is \`${t}\``)}checkMapMethod(e,n){let s=e.method.name,r=n.key,i=n.value,a=()=>ke("Option",[i]),c={insert:{args:[r,i],ret:()=>G},get:{args:[r],ret:a},get_or:{args:[r,i],ret:()=>i},get_or_insert:{args:[r,i],ret:()=>i},update:{args:[r,i,{kind:"Fn",params:[i],ret:i}],ret:()=>i},remove:{args:[r],ret:a},contains:{args:[r],ret:()=>q},length:{args:[],ret:()=>O},is_empty:{args:[],ret:()=>q},clear:{args:[],ret:()=>G},keys:{args:[],ret:()=>ie(r)},values:{args:[],ret:()=>ie(i)}}[s];if(!c)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Map: insert, get, get_or, get_or_insert, update, remove, contains, length, is_empty, clear, keys, values");if(e.args.length!==c.args.length){let u=c.args.length;throw f("E0303",`method \`Map.${s}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let u=0;u<e.args.length;u++){let h=e.args[u],d=c.args[u],g=this.checkExpr(h,d);this.unify(d,g,h.pos,`argument ${u+1} of \`Map.${s}\` has type \`${k(d)}\``)}return this.validateKeyType(r,e.method.pos,"Map"),c.ret()}checkSetMethod(e,n){let s=e.method.name,r=n.elem,a={add:{args:[r],ret:()=>G},remove:{args:[r],ret:()=>q},contains:{args:[r],ret:()=>q},length:{args:[],ret:()=>O},clear:{args:[],ret:()=>G},to_list:{args:[],ret:()=>ie(r)}}[s];if(!a)throw f("E0320",`\`${k(n)}\` has no method \`${s}\``,e.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(e.args.length!==a.args.length){let t=a.args.length;throw f("E0303",`method \`Set.${s}\` takes ${t} ${t===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,s.length)}for(let t=0;t<e.args.length;t++){let c=e.args[t],u=a.args[t],h=this.checkExpr(c,u);this.unify(u,h,c.pos,`argument ${t+1} of \`Set.${s}\` has type \`${k(u)}\``)}return this.validateKeyType(r,e.method.pos,"Set"),a.ret()}checkCall(e,n){if(e.calleeExpr){let a=S(this.checkExpr(e.calleeExpr));if(a.kind!=="Fn")throw f("E0301",`this value of type \`${k(a)}\` is not a function and cannot be called`,e.calleeExpr.pos,void 0,"call a value whose type is `fn(...) -> T`");let t=a;if(e.args.length!==t.params.length)throw f("E0303",`this function takes ${t.params.length} argument${t.params.length===1?"":"s"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,void 0,`the function type is \`${k(a)}\``);for(let c=0;c<e.args.length;c++){let u=this.checkExpr(e.args[c],t.params[c]);this.unify(t.params[c],u,e.args[c].pos,`argument ${c+1} of this function call has type \`${k(t.params[c])}\``)}return t.ret}if(ht.has(e.callee))return this.checkBuiltin(e,n);let s=Fn(e.callee);if(s==="on"){let a="web::on";if(e.args.length!==3)throw f("E0303",`\`${a}\` takes 3 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,"the signature is `web::on(node, event, handler)`");let t=e.args[0],c=e.args[1],u=e.args[2];this.unify(je,this.checkExpr(t,je),t.pos,"argument 1 of `web::on` has type `Node`"),this.unify(A,this.checkExpr(c,A),c.pos,"argument 2 of `web::on` has type `String`");let h=this.checkExpr(u),d=S(h);if(d.kind==="String")return this.webCalls.set(e,"on"),G;if(d.kind==="Fn"){let g=d.params.length===0||d.params.length===1&&S(d.params[0]).kind==="Node",b=S(d.ret).kind;if(g&&b==="Var"&&(S(d.ret).instance=G),g&&(b==="Unit"||b==="Var"))return this.webCalls.set(e,"on_closure"),G;throw f("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${k(h)}\``,u.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(A,h,u.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(e,"on"),G}if(s==="fetch"){let a="web::fetch";if(e.args.length<3||e.args.length>4)throw f("E0303",`\`${a}\` takes 3 or 4 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let t=e.args[0];if(this.unify(A,this.checkExpr(t,A),t.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(e.args[1],["String"],a,"on_done"),this.checkWebCallback(e.args[2],["String"],a,"on_error"),e.args.length===4){let c=e.args[3];this.unify(O,this.checkExpr(c,O),c.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(e,"fetch"),G}if(s==="set_timeout"||s==="set_interval"){let a=`web::${s}`;if(e.args.length!==2)throw f("E0303",`\`${a}\` takes 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,`the signature is \`${a}(delay_ms, callback) -> Int\``);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,`argument 1 of \`${a}\` has type \`Int\``),this.checkWebCallback(e.args[1],[],a,"timer"),this.webCalls.set(e,s),O}if(s==="paste_text"){let a="web::paste_text";if(e.args.length!==1)throw f("E0303",`\`${a}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,"the signature is `web::paste_text(callback)` where callback is `fn(String) -> Unit`");return this.checkWebCallback(e.args[0],["String"],a,"paste"),this.webCalls.set(e,"paste_text"),G}if(s==="clear_timeout"||s==="clear_interval"){let a=`web::${s}`;if(e.args.length!==1)throw f("E0303",`\`${a}\` takes 1 argument, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,a.length,`the signature is \`${a}(id) -> Unit\``);let t=e.args[0];return this.unify(O,this.checkExpr(t,O),t.pos,`argument 1 of \`${a}\` has type \`Int\``),this.webCalls.set(e,s),G}if(s!==null){let a=Ce[s],t=`web::${s}`;if(e.args.length!==a.params.length){let c=a.params.length;throw f("E0303",`\`${t}\` takes ${c} ${c===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,t.length,`the signature is \`${t}(${a.params.join(", ")}) -> ${a.ret}\``)}for(let c=0;c<e.args.length;c++){let u=e.args[c],h=a.params[c],d=h==="Node"?je:h==="String"?A:h==="Int"?O:h==="Bool"?q:G,g=this.checkExpr(u,d);this.unify(d,g,u.pos,`argument ${c+1} of \`${t}\` has type \`${h}\``)}return this.webCalls.set(e,s),a.ret==="Node"?je:a.ret==="String"?A:a.ret==="Int"?O:a.ret==="Bool"?q:G}let r=Sn(e.callee);if(r!==null){let a=et[r],t=`io::${r}`;if(e.args.length!==a.params.length){let u=a.params.length;throw f("E0303",`\`${t}\` takes ${u} ${u===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,t.length,`the signature is \`${t}(${a.params.join(", ")}) -> ${a.ret}\``)}let c=u=>u==="String"?A:u==="Int"?O:u==="Bool"?q:u==="Unit"?G:u==="Result<String, String>"?ke("Result",[A,A]):u==="Result<Bool, String>"?ke("Result",[q,A]):ie(A);for(let u=0;u<e.args.length;u++){let h=e.args[u],d=a.params[u],g=c(d),b=this.checkExpr(h,g);this.unify(g,b,h.pos,`argument ${u+1} of \`${t}\` has type \`${d}\``)}return this.ioCalls.set(e,r),c(a.ret)}let i=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!i){let a=this.lookup(e.callee)??this.lookupCapture(e.callee);if(a){let t=S(a.type);if(t.kind!=="Fn")throw f("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`\`${e.callee}\` is a variable of type \`${k(a.type)}\``);if(e.args.length!==t.params.length){let c=t.params.length;throw f("E0303",`function value \`${e.callee}\` takes ${c} ${c===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the type is \`${k(t)}\``)}this.valueCalls.set(e,a.type),this.ctx&&this.exprOwners.set(e,this.ctx.sig);for(let c=0;c<e.args.length;c++){let u=e.args[c],h=t.params[c],d=this.checkExpr(u,h);this.unify(h,d,u.pos,`argument ${c+1} of \`${e.callee}\` has type \`${k(h)}\``)}return t.ret}throw f("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}if(this.callTargets.set(e,i),this.ctx&&this.exprOwners.set(e,this.ctx.sig),e.args.length!==i.params.length){let a=i.params.length,t=`${i.name}${i.typeParams.length?`<${i.typeParams.join(", ")}>`:""}(${i.params.map(k).join(", ")})`;throw f("E0303",`function \`${i.name}\` takes ${a} ${a===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${t}\``)}if(i.typeParams.length>0){let a=new Map;for(let c of i.typeParams)a.set(c,Q());for(let c=0;c<e.args.length;c++){let u=e.args[c],h=Y(i.params[c],a),d=this.checkExpr(u,h);this.unify(h,d,u.pos,`argument ${c+1} of \`${i.name}\` has type \`${k(h)}\``)}for(let c of i.typeParams){let u=a.get(c);if(S(u).kind==="Var")throw f("E0323",`cannot infer type parameter \`${c}\` of \`${i.name}\``,e.calleePos,e.callee.length,`use \`${c}\` in a parameter type so it can be inferred from the arguments`)}let t=Q();return this.constraints.push({kind:"callReturn",result:t,sig:i,map:a,pos:e.pos}),t}for(let a=0;a<e.args.length;a++){let t=e.args[a],c=i.params[a],u=this.checkExpr(t,c);this.unify(c,u,t.pos,`argument ${a+1} of \`${i.name}\` has type \`${k(c)}\``)}return this.inferTensorCall(e,i.returnType),i.returnType}checkBuiltin(e,n){let s=e.callee;if(s==="panic"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c,A);return this.unify(A,u,c.pos,"the message of `panic` needs a `String`"),n??Q()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1];this.unify(A,this.checkExpr(c,A),c.pos,`\`${s}\` needs a \`String\` as its first argument`);let h=s==="parse_int_or"?O:D;return this.unify(h,this.checkExpr(u,h),u.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),h}if(s==="print"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c);return this.constraints.push({kind:"print",arg:u,pos:c.pos}),G}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c),h=s==="to_string"?"str":s;return this.constraints.push({kind:h,arg:u,pos:c.pos}),s==="len"||s==="int"?O:s==="float"?D:A}if(s==="assert"){if(e.args.length<1||e.args.length>2)throw f("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let c=e.args[0],u=this.checkExpr(c,q);if(this.unify(q,u,c.pos,`\`assert\` needs a \`Bool\`, found \`${k(u)}\``),e.args.length===2){let h=e.args[1],d=this.checkExpr(h,A);this.unify(A,d,h.pos,`the \`assert\` message needs a \`String\`, found \`${k(d)}\``)}return G}if(s==="map"||s==="filter"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h);if(d.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(h)}\``,c.pos,1,`call it as \`${s}(list, function)\``);let g=s==="map"?Q():q,b={kind:"Fn",params:[d.elem],ret:g},v=this.checkExpr(u,b);return this.unify(b,v,u.pos,s==="map"?`\`map\` needs a function from \`${k(d.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${k(d.elem)}) -> Bool\``),s==="map"?ie(g):ie(d.elem)}if(s==="fold"){this.expectArgs(e,3);let c=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(c),g=S(d);if(g.kind!=="List")throw f("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${k(d)}\``,c.pos,1,"call it as `fold(list, initial, function)`");let b=this.checkExpr(u),v={kind:"Fn",params:[b,g.elem],ret:b},L=this.checkExpr(h,v);return this.unify(v,L,h.pos,`\`fold\` needs a function \`fn(${k(b)}, ${k(g.elem)}) -> ${k(b)}\``),b}if(s==="split"||s==="replace"){this.expectArgs(e,s==="split"?2:3);for(let c of e.args)this.unify(A,this.checkExpr(c,A),c.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?ie(A):A}if(s==="join"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1];return this.unify(ie(A),this.checkExpr(c,ie(A)),c.pos,"`join` needs a `List<String>` as its first argument"),this.unify(A,this.checkExpr(u,A),u.pos,"the separator of `join` has type `String`"),A}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(e,1);let c=e.args[0];return this.unify(A,this.checkExpr(c,A),c.pos,`\`${s}\` needs a \`String\``),A}if(s==="starts_with"||s==="ends_with"){this.expectArgs(e,2);for(let c of e.args)this.unify(A,this.checkExpr(c,A),c.pos,`\`${s}\` needs \`String\` arguments`);return q}if(s==="parse_int"||s==="parse_float"){this.expectArgs(e,1);let c=e.args[0];return this.unify(A,this.checkExpr(c,A),c.pos,`\`${s}\` needs a \`String\``),ke("Result",[s==="parse_int"?O:D,A])}if(s==="from_int"||s==="from_float"){this.expectArgs(e,1);let c=e.args[0],u=s==="from_int"?O:D;return this.unify(u,this.checkExpr(c,u),c.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),A}if(s==="from_codepoint"){this.expectArgs(e,1);let c=e.args[0];return this.unify(O,this.checkExpr(c,O),c.pos,"`from_codepoint` needs an `Int` code point"),A}if(s==="char_at"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1];return this.unify(A,this.checkExpr(c,A),c.pos,"`char_at` needs a `String` as its first argument"),this.unify(O,this.checkExpr(u,O),u.pos,"the index of `char_at` has type `Int`"),A}if(s==="byte_at"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1];return this.unify(A,this.checkExpr(c,A),c.pos,"`byte_at` needs a `String` as its first argument"),this.unify(O,this.checkExpr(u,O),u.pos,"the index of `byte_at` has type `Int`"),O}if(s==="contains"||s==="index_of"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h);if(d.kind==="String")return this.unify(A,this.checkExpr(u,A),u.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?q:O;if(d.kind==="List"){let g=this.checkExpr(u,d.elem);this.unify(d.elem,g,u.pos,`the list contains \`${k(d.elem)}\``);let b=S(d.elem);if(b.kind!=="Var"&&b.kind!=="IntLit"&&!Nn.has(b.kind))throw f("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${k(b)}\``,c.pos,1,"use `find` with a predicate for other element types");return s==="contains"?q:O}throw f("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${k(h)}\``,c.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(e,3);let c=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(c),g=S(d);if(g.kind==="String")return this.unify(O,this.checkExpr(u,O),u.pos,"the start of `slice` has type `Int`"),this.unify(O,this.checkExpr(h,O),h.pos,"the end of `slice` has type `Int`"),A;if(g.kind==="List")return this.unify(O,this.checkExpr(u,O),u.pos,"the start of `slice` has type `Int`"),this.unify(O,this.checkExpr(h,O),h.pos,"the end of `slice` has type `Int`"),d;throw f("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${k(d)}\``,c.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c),h=S(u);if(h.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${k(u)}\``,c.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return h.elem;if(s==="sort"){let d=S(h.elem);if(d.kind!=="Var"&&d.kind!=="IntLit"&&!Nn.has(d.kind))throw f("E0324",`\`sort\` supports Int, Float and String elements, found \`${k(d)}\``,c.pos,1,"use `sort_by` with a comparator for other element types")}return u}if(s==="insert"){this.expectArgs(e,3);let c=e.args[0],u=e.args[1],h=e.args[2],d=this.checkExpr(c),g=S(d);if(g.kind!=="List")throw f("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${k(d)}\``,c.pos,1,"call it as `insert(list, index, value)`");this.unify(O,this.checkExpr(u,O),u.pos,"the index of `insert` has type `Int`");let b=this.checkExpr(h,g.elem);return this.unify(g.elem,b,h.pos,`the list contains \`${k(g.elem)}\``),G}if(s==="remove_at"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h);if(d.kind!=="List")throw f("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${k(h)}\``,c.pos,1,"call it as `remove_at(list, index)`");return this.unify(O,this.checkExpr(u,O),u.pos,"the index of `remove_at` has type `Int`"),d.elem}if(s==="find"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h);if(d.kind!=="List")throw f("E0324",`\`find\` needs a \`List\` as its first argument, found \`${k(h)}\``,c.pos,1,"call it as `find(list, predicate)`");let g={kind:"Fn",params:[d.elem],ret:q},b=this.checkExpr(u,g);return this.unify(g,b,u.pos,`\`find\` needs a function \`fn(${k(d.elem)}) -> Bool\``),O}if(s==="sort_by"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h);if(d.kind!=="List")throw f("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${k(h)}\``,c.pos,1,"call it as `sort_by(list, less)`");let g={kind:"Fn",params:[d.elem,d.elem],ret:q},b=this.checkExpr(u,g);return this.unify(g,b,u.pos,`\`sort_by\` needs a comparator \`fn(${k(d.elem)}, ${k(d.elem)}) -> Bool\``),h}if(s==="abs"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c),h=S(u);if(h.kind==="Int"||h.kind==="IntLit")return O;if(h.kind==="Float")return D;throw f("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${k(u)}\``,c.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(e,1);let c=e.args[0];return this.unify(D,this.checkExpr(c,D),c.pos,`\`${s}\` needs a \`Float\``),D}if(s==="min"||s==="max"){this.expectArgs(e,2);let c=e.args[0],u=e.args[1],h=this.checkExpr(c),d=S(h),g=d.kind==="Float"?D:d.kind==="Int"||d.kind==="IntLit"?void 0:null;if(g===null)throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(h)}\``,c.pos,1,"pass two numbers of the same type");let b=this.checkExpr(u,g??void 0),v=this.unify(h,b,u.pos,`\`${s}\` needs both arguments to have the same numeric type`),L=S(v);if(L.kind==="Float")return D;if(L.kind==="Int"||L.kind==="IntLit")return O;throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${k(v)}\``,u.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(e,s==="pow"?2:1);for(let c of e.args)this.unify(D,this.checkExpr(c,D),c.pos,`\`${s}\` needs \`Float\` arguments`);return D}if(s==="random"){this.expectArgs(e,1);let c=e.args[0];return this.unify(O,this.checkExpr(c,O),c.pos,"`random` needs an `Int` seed"),D}if(s==="hash"){this.expectArgs(e,1);let c=e.args[0],u=this.checkExpr(c),h=S(u);if(h.kind==="Var"||h.kind==="Error")return O;if(h.kind==="Int"||h.kind==="IntLit"||h.kind==="Float"||h.kind==="Bool"||h.kind==="String"||h.kind==="List"||h.kind==="Map"||h.kind==="Set"||h.kind==="Tuple")return O;if(h.kind==="Struct"){if(this.methods.get(h.name)?.has("hash"))return O;throw f("E0324",`\`hash\` needs a hashable value; struct \`${h.name}\` has no \`hash\` method`,c.pos,1,`declare \`fn (k: ${h.name}) hash() -> Int\` and \`fn (k: ${h.name}) eq(other: ${h.name}) -> Bool\``)}throw h.kind==="Param"?f("E0324",`\`hash\` cannot hash the type parameter \`${h.name}\``,c.pos,1,"a generic function body cannot hash a type parameter"):f("E0324",`\`hash\` needs a hashable value, found \`${k(h)}\``,c.pos,1,"hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method")}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(e,2);let r=e.args[0],i=e.args[1],a=this.checkExpr(r),t=S(a);if(t.kind==="List"){let c=this.checkExpr(i,t.elem);return this.unify(t.elem,c,i.pos,`the list contains \`${k(t.elem)}\``),G}if(t.kind==="Var"){let c=this.checkExpr(i);return this.constraints.push({kind:"push",list:a,value:c,pos:r.pos}),G}throw t.kind==="Param"?f("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${t.name}\``,r.pos,1,"a generic function body can only push to a value typed `List<T>`"):f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(t)}\``,r.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let n=[];for(let s of e.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(e.kind==="ident"){let n=this.lookup(e.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(e,n,s){for(let r of e)if(r<=0)throw f("E0325",`tensor \`${n}\` shape mismatch: ${pe(e)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,n){let s=e.callee;if(!s.startsWith(Xe))return;let r=s.slice(Xe.length),i=e.args;if((r==="zeros"||r==="ones"||r==="filled")&&i.length===1){let a=this.staticShapeList(i[0]);a&&(this.validateStaticShape(a,r,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="variable"&&i.length===3){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if(r==="from_list"&&i.length===2){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(e,a));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&i.length===2){let a=this.staticShapeOf(i[0]),t=this.staticShapeOf(i[1]);if(a&&t&&!Cn(a,t))throw f("E0325",`tensor \`${r}\` shape mismatch: ${pe(a)} and ${pe(t)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");a?this.tensorShapes.set(e,a):t&&this.tensorShapes.set(e,t);return}if(r==="scale"&&i.length===2){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="matmul"&&i.length===2){let a=this.staticShapeOf(i[0]),t=this.staticShapeOf(i[1]);if(a&&t){if(a.length!==2||t.length!==2)throw f("E0325",`tensor \`matmul\` shape mismatch: ${pe(a)} and ${pe(t)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(a[1]!==t[0])throw f("E0325",`tensor \`matmul\` shape mismatch: ${pe(a)} and ${pe(t)} (inner dimensions ${a[1]} and ${t[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[a[0],t[1]])}return}if(r==="transpose"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`transpose\` shape mismatch: ${pe(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[a[1],a[0]])}return}if(r==="reshape"&&i.length===2){let a=this.staticShapeOf(i[0]),t=this.staticShapeList(i[1]);if(t&&this.validateStaticShape(t,r,i[1].pos),a&&t){let c=Jt(a),u=Jt(t);if(c!==u)throw f("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${pe(a)} (${c} elements) to ${pe(t)} (${u} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}t&&this.tensorShapes.set(e,t);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&i.length===1){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(e,a);return}if(r==="augment"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`augment\` shape mismatch: ${pe(a)} is rank ${a.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[a[0],a[1]+1])}return}if((r==="sum"||r==="mean")&&i.length===1){this.staticShapeOf(i[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,n,s,r){if(n.kind!=="list")return;let i=Jt(s);if(n.elems.length!==i)throw f("E0325",`tensor \`${e}\` shape mismatch: list has ${n.elems.length} elements and shape ${pe(s)} needs ${i}`,r,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,n){let s=e.op,r=n!==void 0&&S(n).kind==="Float";if(s==="&&"||s==="||"){let c=this.checkExpr(e.left,q);this.unify(q,c,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(c)}\` on the left`);let u=this.checkExpr(e.right,q);return this.unify(q,u,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(u)}\` on the right`),q}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let c=this.checkExpr(e.left,r?D:void 0),u=this.checkExpr(e.right,r?D:void 0),h=Bn(c),d=Bn(u);if(h||d){if(s==="%")throw f("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(h&&d){let C=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",B=this.staticShapeOf(e.left),U=this.staticShapeOf(e.right);if(B&&U&&!Cn(B,U))throw f("E0325",`tensor \`${C}\` shape mismatch: ${pe(B)} and ${pe(U)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let y=this.unify(c,u,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,C),B?this.tensorShapes.set(e,B):U&&this.tensorShapes.set(e,U),y}if(s==="*"){if(h){let B=S(u);if(B.kind==="Float"||B.kind==="IntLit"){B.kind==="IntLit"&&this.unify(D,u,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let U=this.staticShapeOf(e.left);return U&&this.tensorShapes.set(e,U),c}throw f("E0307",`\`*\` between a Tensor and \`${k(u)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let C=S(c);if(C.kind==="Float"||C.kind==="IntLit"){C.kind==="IntLit"&&this.unify(D,c,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let B=this.staticShapeOf(e.right);return B&&this.tensorShapes.set(e,B),u}throw f("E0307",`\`*\` between \`${k(c)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let v=h?"left":"right";throw f("E0307",`\`${s}\` is not defined between a Tensor and \`${k(h?u:c)}\` on the ${v}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(D,c,e.left.pos),this.unify(D,u,e.right.pos));let g=this.unify(c,u,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(c)}\` and the right side is \`${k(u)}\``),b=S(g);if(b.kind==="Param")throw f("E0307",`\`${s}\` is not available for the type parameter \`${b.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:g,pos:e.opPos}),s==="%"?O:g}let i=this.checkExpr(e.left),a=this.checkExpr(e.right,i),t=this.unify(i,a,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(i)}\` and the right side is \`${k(a)}\``);return this.constraints.push({kind:"binary",op:s,operand:t,pos:e.opPos}),q}checkConstraint(e){switch(e.kind){case"binary":{let n=S(e.operand);if(n.kind==="Error")return;let s=k(n),r=e.op;if(n.kind==="Param")throw f("E0307",`\`${r}\` is not available for the type parameter \`${n.name}\``,e.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||r==="+"&&n.kind==="String")return;let i=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw f("E0307",`\`${r}\` is not defined for \`${s}\``,e.pos,r.length,i)}if(r==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw f("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw f("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="List"||n.kind==="Map"||n.kind==="Set"||n.kind==="Tuple")return;throw f("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${s}\``,e.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=S(e.operand);if(n.kind==="Param")throw f("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw f("E0307",`unary \`-\` is not defined for \`${k(n)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let n=S(e.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${k(n)}\``;throw f("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool, String and printable tuples")}case"len":{let n=S(e.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):f("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${k(n)}\``,e.pos,3)}case"str":{let n=S(e.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;throw n.kind==="Param"?f("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):f("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${k(n)}\``,e.pos,3)}case"int":{let n=S(e.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):f("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${k(n)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=S(e.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):f("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${k(n)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=S(e.list);if(n.kind==="List"){this.unify(n.elem,e.value,e.pos,`the list contains \`${k(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(n)}\``,e.pos,1)}case"varUnit":{if(S(e.type).kind==="Unit")throw f("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=S(e.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!vt(e.sig.decl.body))throw f("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${k(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot access field \`${e.field}\` on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot access field \`${e.field}\` on a value of type \`${k(n)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot assign to a field: \`${k(n)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${k(s)}\``);return}case"indexRead":{let n=S(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0323",`cannot index into a value of the type parameter \`${n.name}\``,e.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw f("E0323",`only a \`List\` can be indexed, found \`${k(n)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,n.elem,e.pos);return}case"callReturn":{let n=Y(e.sig.returnType,e.map);this.unify(e.result,n,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let r=this.program.items[0];throw f("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw f("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw f("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let n=S(e.returnType);n.kind==="Var"&&(n.instance=G);let s=S(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw f("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${k(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function vt(p){for(let e of p.stmts)if(Rn(e))return!0;return!1}function Rn(p){return p.kind==="return"?!0:p.kind==="if"&&p.else?"stmts"in p.else?vt(p.then)&&vt(p.else):vt(p.then)&&Rn(p.else):!1}function Bn(p){let e=S(p);return e.kind==="Struct"&&wn(e.name)}function Cn(p,e){if(p.length!==e.length)return!1;for(let n=0;n<p.length;n++)if(p[n]!==e[n])return!1;return!0}function pe(p){return"["+p.join(", ")+"]"}function Jt(p){let e=1;for(let n of p)e*=n;return e}function Mn(p){return p.startsWith("List<")}function X(p){return!p.startsWith("List<")||!p.endsWith(">")?null:p.slice(5,-1)}function ks(p){let e=[],n=0,s=0;for(let r=0;r<p.length;r++){let i=p[r];i==="<"||i==="("?n++:i===">"||i===")"?n--:i===","&&n===0&&(e.push(p.slice(s,r)),s=r+1)}return e.push(p.slice(s)),e}function de(p){return p.startsWith("Map<")&&p.endsWith(">")}function _e(p){return p.startsWith("Set<")&&p.endsWith(">")}function Pe(p){if(!de(p))return null;let e=ks(p.slice(4,-1));return e.length!==2?null:{key:e[0],value:e[1]}}function nt(p){return _e(p)?p.slice(4,-1):null}function On(p){return p==="Int"?0:p==="Float"?1:p==="String"?2:3}function Te(p){return p.startsWith("fn(")}function Je(p){if(!Te(p))throw new Error(`internal error: ${p} is not a function type`);let e=(t,c)=>{let u=[],h=0,d=0;for(let g=0;g<t.length;g++){let b=t[g];b==="("||b==="<"?h++:b===")"||b===">"?h--:h===0&&t.startsWith(c,g)&&(u.push(t.slice(d,g)),g+=c.length-1,d=g+1)}return u.push(t.slice(d)),u},n=0,s=-1;for(let t=3;t<p.length;t++){let c=p[t];if(c==="("||c==="<")n++;else if(c===")"||c===">"){if(c===")"&&n===0){s=t;break}n--}}if(s<0||!p.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${p}`);let r=p.slice(3,s),i=r===""?[]:e(r,",").map(t=>t.trim()),a=p.slice(s+3).trim();return{params:i,ret:a}}function N(p){switch(p.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return p.type;case"call":return p.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return p.type;case"push":return"Unit"}}var m=127,_=126,me=124,oe=16,W=8,_s={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",byte_at:"str_byte_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},Kt={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[_]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,_],results:[m]},str_byte_at:{params:[m,_],results:[_]},from_codepoint:{params:[_],results:[m]},str_slice:{params:[m,_,_],results:[m]},list_index_of:{params:[m,_,m],results:[_]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[me,me],results:[me]},round_f64:{params:[me],results:[me]},random_f64:{params:[_],results:[me]},web_on_closure:{params:[_,m,m,m],results:[]},web_fetch:{params:[m,_,m,m],results:[]},web_set_timeout:{params:[_,m],results:[_]},web_set_interval:{params:[_,m],results:[_]},web_clear_timeout:{params:[_],results:[]},web_clear_interval:{params:[_],results:[]},web_paste_text:{params:[m],results:[]}},ws={Int:{name:"print_i64",params:[_],results:[]},Float:{name:"print_f64",params:[me],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},ee=class{constructor(){$(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}f64(e){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,e,!0);let s=new Uint8Array(n);for(let r of s)this.byte(r)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let n=new TextEncoder().encode(e);this.uleb(n.length);for(let s of n)this.byte(s)}vec(e){this.uleb(e.length);for(let n of e)this.raw(n)}},j=class{constructor(){$(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},Tt=["alloc","free_raw","retain","drop_string","str_hash","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function R(p,e){let n=[],s=0;for(;s<p.length;){let a=p[s],t=1;for(;s+t<p.length&&p[s+t]===a;)t++;let c=new ee;c.uleb(t),c.byte(a),n.push(c.bytes),s+=t}let r=new ee;r.vec(n),r.raw(e.b),r.byte(11);let i=new ee;return i.uleb(r.bytes.length),i.raw(r.bytes),i.bytes}function vs(p,e,n,s,r,i){let a=[];{let t=new j;t.gget(2),t.i32(1),t.op(106),t.gset(2),t.lget(0),t.i32(oe+7),t.op(106),t.i32(-8),t.op(113),t.lset(1),t.i32(0),t.lset(7),t.i32(0),t.lset(8),t.i32(0),t.lset(3),t.gget(1),t.lset(2),t.blockVoid(),t.loopVoid(),t.lget(2),t.op(69),t.brIf(1),t.lget(2),t.load32(4),t.lget(1),t.op(79),t.ifVoid(),t.lget(7),t.op(69),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.elseOp(),t.lget(2),t.load32(4),t.lget(7),t.load32(4),t.op(73),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.end(),t.end(),t.end(),t.lget(2),t.lset(3),t.lget(2),t.load32(12),t.lset(2),t.br(0),t.end(),t.end(),t.lget(7),t.op(69),t.ifVoid(),t.gget(0),t.lset(4),t.lget(4),t.lget(1),t.op(106),t.gset(0),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(75),t.ifVoid(),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(107),t.i32(65535),t.op(106),t.i32(16),t.op(118),t.op(64,0),t.op(26),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(0),t.store32(12),t.lget(4),t.i32(oe),t.op(106),t.op(15),t.end(),t.lget(7),t.lset(4),t.lget(7),t.lset(2),t.lget(8),t.lset(3),t.lget(3),t.op(69),t.ifVoid(),t.lget(2),t.load32(12),t.gset(1),t.elseOp(),t.lget(3),t.lget(2),t.load32(12),t.store32(12),t.end(),t.lget(2),t.load32(4),t.lget(1),t.op(107),t.lset(5),t.lget(5),t.i32(32),t.op(79),t.ifVoid(),t.lget(2),t.lget(1),t.store32(4),t.lget(2),t.lget(1),t.op(106),t.lset(6),t.lget(6),t.lget(5),t.store32(4),t.lget(6),t.i32(-1),t.store32(8),t.lget(6),t.gget(1),t.store32(12),t.lget(6),t.gset(1),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(0),t.store32(12),t.lget(4),t.i32(oe),t.op(106),a.push(R([m,m,m,m,m,m,m,m],t))}{let t=new j;t.lget(0),t.i32(oe),t.op(107),t.lset(1),t.lget(1),t.i32(-1),t.store32(8),t.lget(1),t.gget(1),t.store32(12),t.lget(1),t.gset(1),a.push(R([m],t))}{let t=new j;t.lget(0),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.i32(oe),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.lget(0),t.op(15),t.end(),t.lget(0),t.i32(oe),t.op(107),t.lget(1),t.i32(1),t.op(106),t.store32(0),t.lget(0),a.push(R([m],t))}{let t=new j;t.lget(0),t.op(69),t.ifVoid(),t.op(15),t.end(),t.lget(0),t.i32(oe),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.op(15),t.end(),t.lget(1),t.i32(1),t.op(107),t.lset(1),t.lget(0),t.i32(oe),t.op(107),t.lget(1),t.store32(0),t.lget(1),t.op(69),t.ifVoid(),t.lget(0),t.call(p.free_raw),t.end(),a.push(R([m,m],t))}{let t=new j;t.lget(0),t.load32(0),t.op(173),t.lset(2),t.i64(0x14650fb0739d0383n),t.lset(3),t.i64(0n),t.lset(1),t.blockVoid(),t.loopVoid(),t.lget(1),t.lget(2),t.op(89),t.brIf(1),t.lget(3),t.lget(0),t.i32(4),t.op(106),t.lget(1),t.op(167),t.op(106),t.load8u(0),t.op(173),t.op(133),t.i64(0x100000001b3n),t.op(126),t.lset(3),t.lget(1),t.i64(1n),t.op(124),t.lset(1),t.br(0),t.end(),t.end(),t.lget(3),a.push(R([_,_,_],t))}{let t=new j;t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(3),t.op(106),t.lget(1),t.lget(3),t.op(106),t.load8u(0),t.store8(0),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),a.push(R([m],t))}{let t=new j;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(p.alloc),t.lset(4),t.lget(4),t.i32(-8),t.op(106),t.i32(1),t.store32(0),t.lget(4),t.lget(5),t.store32(0),t.lget(4),t.i32(4),t.op(106),t.lget(0),t.i32(4),t.op(106),t.lget(2),t.call(p.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(2),t.op(106),t.lget(1),t.i32(4),t.op(106),t.lget(3),t.call(p.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),a.push(R([m,m,m,m],t))}{let t=new j;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(4),t.op(106),t.load8u(4),t.lget(1),t.lget(4),t.op(106),t.load8u(4),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(4),t.i32(1),t.op(106),t.lset(4),t.br(0),t.end(),t.end(),t.i32(1),a.push(R([m,m,m],t))}{let t=new j;t.lget(0),t.i64(0n),t.op(83),t.lset(1),t.lget(1),t.ifResult(_),t.i64(0n),t.lget(0),t.op(125),t.op(5),t.lget(0),t.end(),t.lset(2),t.i32(1),t.lset(3),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(7),t.i64(10n),t.op(90),t.op(69),t.brIf(1),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),t.lget(3),t.lget(1),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(p.alloc),t.lset(4),t.lget(4),t.i32(-8),t.op(106),t.i32(1),t.store32(0),t.lget(4),t.lget(5),t.store32(0),t.lget(5),t.i32(3),t.op(106),t.lset(6),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(6),t.op(106),t.lget(7),t.i64(10n),t.op(130),t.op(167),t.i32(48),t.op(106),t.store8(0),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(6),t.i32(1),t.op(107),t.lset(6),t.lget(7),t.op(80),t.op(69),t.brIf(0),t.end(),t.end(),t.lget(1),t.ifVoid(),t.lget(4),t.i32(4),t.op(106),t.i32(45),t.store8(0),t.end(),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),a.push(R([m,_,m,m,m,m,_],t))}{let t=new j;t.lget(0),t.ifResult(m),t.i32(e),t.op(5),t.i32(n),t.end(),a.push(R([],t))}{let t=new j;t.i32(24),t.call(p.alloc),t.lset(1),t.lget(1),t.i32(-8),t.op(106),t.lget(0),t.store32(0),t.lget(1),t.i64(0n),t.store64(0),t.lget(1),t.i64(0n),t.store64(8),t.lget(1),t.i32(0),t.store32(16),t.lget(1),a.push(R([m],t))}{let t=new j;t.lget(0),t.load64(0),t.lset(2),t.lget(0),t.load64(8),t.lset(3),t.lget(2),t.lget(3),t.op(81),t.ifVoid(),t.lget(3),t.i64(0n),t.op(81),t.ifResult(_),t.i64(4n),t.elseOp(),t.lget(3),t.i64(2n),t.op(126),t.end(),t.lset(4),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.call(p.alloc),t.lset(5),t.lget(2),t.i64(0n),t.op(85),t.ifVoid(),t.lget(5),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.call(p.memcpy),t.end(),t.lget(0),t.load32(16),t.op(69),t.op(69),t.ifVoid(),t.lget(0),t.load32(16),t.call(p.free_raw),t.end(),t.lget(0),t.lget(5),t.store32(16),t.lget(0),t.lget(4),t.store64(8),t.end(),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.lget(2),t.i64(1n),t.op(124),t.store64(0),a.push(R([_,_,_,m],t))}{let t=new j;t.lget(0),t.load64(0),a.push(R([],t))}{let t=new j;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(1),t.lget(0),t.load64(0),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),a.push(R([],t))}{let t=new j;t.lget(0),t.load64(0),t.op(80),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load32(16),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),a.push(R([],t))}{let t=new j;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(85),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.i64(0n),t.call(p.list_push),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(1),t.lget(4),t.op(83),t.op(69),t.brIf(1),t.lget(0),t.load32(16),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(5),t.i32(8),t.op(107),t.load64(0),t.store64(0),t.lget(4),t.i64(1n),t.op(125),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(5),t.lget(5),t.lget(2),t.store64(0),a.push(R([_,_,m],t))}{let t=new j;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load64(0),t.lset(3),t.lget(1),t.lget(3),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lset(4),t.lget(4),t.load64(0),t.lset(2),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.i32(0),t.op(75),t.ifVoid(),t.lget(4),t.lget(4),t.i32(8),t.op(106),t.lget(3),t.lget(1),t.op(125),t.i64(1n),t.op(125),t.i64(8n),t.op(126),t.op(167),t.call(p.memcpy),t.end(),t.lget(0),t.lget(3),t.i64(1n),t.op(125),t.store64(0),t.lget(2),a.push(R([_,_,m],t))}{let t=new j;jn(t),t.lget(0),t.lget(0),t.load32(W),t.op(17),t.uleb(s),t.uleb(0),t.lget(0),t.call(p.free_raw),a.push(R([m],t))}{let t=new j;t.i32(96),t.call(p.alloc),t.lset(4);for(let c of[0,8,16,24,32,40,48,56,64,72,80,88])t.lget(4),t.i64(0n),t.store64(c);t.lget(4),t.i32(-8),t.op(106),t.lget(3),t.store32(0),t.lget(4),t.lget(0),t.store64(48),t.lget(4),t.lget(1),t.store32(80),t.lget(4),t.lget(2),t.store32(84),t.lget(4),a.push(R([m],t))}{let t=new j;t.lget(0),t.load64(48),t.i64(3n),t.op(81),t.ifVoid(),t.lget(1),t.op(167),t.lget(0),t.load32(80),t.op(17),t.uleb(r),t.uleb(0),t.op(15),t.end(),t.lget(0),t.load64(48),t.i64(2n),t.op(81),t.ifVoid(),t.lget(1),t.op(167),t.load32(0),t.op(173),t.lset(5),t.i64(0x14650fb0739d0383n),t.lset(2),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(5),t.op(89),t.brIf(1),t.lget(2),t.lget(1),t.op(167),t.lget(4),t.op(167),t.op(106),t.load8u(0),t.op(173),t.op(133),t.i64(0x100000001b3n),t.op(126),t.lset(2),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(2),t.op(15),t.end(),t.lget(1),t.lset(2),t.lget(0),t.load64(48),t.i64(1n),t.op(81),t.ifVoid(),t.lget(2),t.i64(-9223372036854775808n),t.op(81),t.ifVoid(),t.i64(0n),t.lset(2),t.end(),t.end(),t.lget(2),t.lget(2),t.i64(30n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0xbf58476d1ce4e5b9n),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(27n),t.op(136),t.op(133),t.lset(2),t.lget(2),t.i64(0x94d049bb133111ebn),t.op(126),t.lset(2),t.lget(2),t.lget(2),t.i64(31n),t.op(136),t.op(133),t.lset(2),t.lget(2),a.push(R([_,_,_,_],t))}{let t=new j,c=(u,h)=>{t.lget(0),t.load64(16),t.op(167),t.lget(u),h&&(t.i64(1n),t.op(125)),t.i64(8n),t.op(126),t.op(167),t.op(106)};t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(2),t.lget(0),t.lget(1),t.call(p.map_hash),t.lget(2),t.op(131),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(3),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(173),t.lset(4),t.lget(4),t.i64(0n),t.op(81),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.load64(48),t.i64(3n),t.op(81),t.ifResult(m),c(4,!0),t.load64(0),t.op(167),t.lget(1),t.op(167),t.lget(0),t.load32(84),t.op(17),t.uleb(i),t.uleb(0),t.elseOp(),t.lget(0),t.load64(48),t.i64(2n),t.op(81),t.ifResult(m),c(4,!0),t.load64(0),t.op(167),t.lget(1),t.op(167),t.call(p.eq),t.elseOp(),t.lget(0),t.load64(48),t.i64(1n),t.op(81),t.ifResult(m),c(4,!0),t.loadF64(0),t.lget(1),t.op(191),t.op(97),t.elseOp(),c(4,!0),t.load64(0),t.lget(1),t.op(81),t.end(),t.end(),t.end(),t.ifVoid(),t.lget(4),t.op(167),t.op(15),t.end(),t.lget(3),t.i64(1n),t.op(124),t.lget(2),t.op(131),t.lset(3),t.br(0),t.end(),t.end(),t.i32(0),a.push(R([_,_,_],t))}{let t=new j;t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.lget(0),t.load64(0),t.i64(1n),t.op(124),t.lget(0),t.load64(40),t.i64(3n),t.op(126),t.i64(4n),t.op(127),t.op(85),t.op(114),t.ifVoid(),t.lget(0),t.load64(40),t.i64(0n),t.op(81),t.ifResult(_),t.i64(8n),t.elseOp(),t.lget(0),t.load64(40),t.i64(2n),t.op(126),t.end(),t.lset(1),t.lget(1),t.i64(4n),t.op(126),t.op(167),t.call(p.alloc),t.lset(2),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(1),t.op(89),t.brIf(1),t.lget(2),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(1),t.i64(1n),t.op(125),t.lset(9),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(p.map_hash),t.lget(9),t.op(131),t.lset(8),t.blockVoid(),t.loopVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(2),t.lget(8),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(8),t.i64(1n),t.op(124),t.lget(9),t.op(131),t.lset(8),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.load64(32),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(3),t.call(p.free_raw),t.end(),t.lget(0),t.lget(2),t.op(173),t.store64(32),t.lget(0),t.lget(1),t.store64(40),t.end(),t.lget(0),t.load64(0),t.lget(0),t.load64(8),t.op(81),t.ifVoid(),t.lget(0),t.load64(8),t.i64(0n),t.op(81),t.ifResult(_),t.i64(4n),t.elseOp(),t.lget(0),t.load64(8),t.i64(2n),t.op(126),t.end(),t.lset(5),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(p.alloc),t.lset(6),t.lget(0),t.load64(16),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(6),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(p.memcpy),t.lget(3),t.call(p.free_raw),t.end(),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.call(p.alloc),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lset(3),t.lget(3),t.ifVoid(),t.lget(7),t.lget(3),t.lget(0),t.load64(0),t.i64(8n),t.op(126),t.op(167),t.call(p.memcpy),t.lget(3),t.call(p.free_raw),t.end(),t.lget(0),t.lget(6),t.op(173),t.store64(16),t.lget(0),t.lget(7),t.op(173),t.store64(24),t.lget(0),t.lget(5),t.store64(8),t.end(),a.push(R([_,m,m,_,_,m,m,_,_],t))}{let t=new j;t.lget(0),t.call(p.map_grow),t.lget(0),t.lget(1),t.call(p.map_find),t.lset(4),t.lget(4),t.ifVoid(),t.lget(4),t.op(173),t.i64(1n),t.op(125),t.lset(5),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(8),t.lget(0),t.lget(8),t.store64(64),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.i32(1),t.op(15),t.elseOp(),t.lget(0),t.load64(0),t.lset(5),t.lget(0),t.load64(16),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(2),t.store64(0),t.lget(0),t.lget(5),t.i64(1n),t.op(124),t.store64(0),t.lget(0),t.load64(40),t.i64(1n),t.op(125),t.lset(7),t.lget(0),t.lget(1),t.call(p.map_hash),t.lget(7),t.op(131),t.lset(6),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(6),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(5),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(6),t.i64(1n),t.op(124),t.lget(7),t.op(131),t.lset(6),t.br(1),t.end(),t.end(),t.end(),t.i32(0),t.op(15),t.end(),t.i32(0),a.push(R([_,m,_,_,_,_],t))}{let t=new j;t.lget(0),t.lget(1),t.call(p.map_find),t.lset(2),t.lget(2),t.ifVoid(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(4),t.lget(0),t.lget(4),t.store64(72),t.i32(1),t.op(15),t.end(),t.i32(0),a.push(R([m,_,_],t))}{let t=new j;t.lget(0),t.lget(1),t.call(p.map_find),t.lset(2),t.lget(2),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(2),t.op(173),t.i64(1n),t.op(125),t.lset(3),t.lget(0),t.load64(16),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(56),t.lget(0),t.load64(24),t.op(167),t.lget(3),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.lget(7),t.store64(64),t.lget(3),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.i64(1n),t.op(124),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(1n),t.op(124),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(7),t.lget(0),t.load64(24),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(7),t.store64(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.lget(0),t.lget(0),t.load64(0),t.i64(1n),t.op(125),t.store64(0),t.lget(0),t.load64(40),t.lset(8),t.lget(8),t.i64(0n),t.op(85),t.ifVoid(),t.lget(8),t.i64(1n),t.op(125),t.lset(6),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(8),t.op(89),t.brIf(1),t.lget(0),t.load64(32),t.op(167),t.lget(4),t.op(167),t.i32(4),t.op(108),t.op(106),t.i32(0),t.store32(0),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.i64(0n),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(0),t.load64(0),t.op(89),t.brIf(1),t.lget(0),t.lget(0),t.load64(16),t.op(167),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.call(p.map_hash),t.lget(6),t.op(131),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.load32(0),t.op(69),t.ifVoid(),t.lget(0),t.load64(32),t.op(167),t.lget(5),t.op(167),t.i32(4),t.op(108),t.op(106),t.lget(4),t.i64(1n),t.op(124),t.op(167),t.store32(0),t.br(2),t.elseOp(),t.lget(5),t.i64(1n),t.op(124),t.lget(6),t.op(131),t.lset(5),t.br(1),t.end(),t.end(),t.end(),t.lget(4),t.i64(1n),t.op(124),t.lset(4),t.br(0),t.end(),t.end(),t.end(),t.i32(1),a.push(R([m,_,_,_,_,_,_],t))}{let t=new j;t.lget(0),t.load64(0),a.push(R([],t))}{let t=new j;t.i32(0),t.call(p.list_new),t.lset(3),t.lget(0),t.load64(0),t.lset(4),t.i64(0n),t.lset(5),t.blockVoid(),t.loopVoid(),t.lget(5),t.lget(4),t.op(89),t.brIf(1),t.lget(1),t.ifResult(_),t.lget(0),t.load64(24),t.elseOp(),t.lget(0),t.load64(16),t.end(),t.op(167),t.lget(5),t.i64(8n),t.op(126),t.op(167),t.op(106),t.load64(0),t.lset(6),t.lget(2),t.ifVoid(),t.lget(6),t.i64(0n),t.op(82),t.ifVoid(),t.lget(6),t.op(167),t.call(p.retain),t.op(173),t.lset(6),t.end(),t.end(),t.lget(3),t.lget(6),t.call(p.list_push),t.lget(5),t.i64(1n),t.op(124),t.lset(5),t.br(0),t.end(),t.end(),t.lget(3),a.push(R([m,_,_,_],t))}return a}function fe(p,e){return e.structs.some(n=>n.name===p)}function we(p,e){return e.enums.some(n=>n.name===p)}function ce(p,e){return p==="String"||p.startsWith("List<")||de(p)||_e(p)||fe(p,e)||we(p,e)||Te(p)}function st(p,e){switch(p){case"Int":return _;case"Float":return me;case"Bool":return m;case"String":return m;case"Unit":return null;default:return ce(p,e)?m:null}}function Se(p,e){return p.structs.find(n=>n.name===e)??null}function He(p,e){return p.enums.find(n=>n.name===e)??null}function Un(p,e){let n=Se(p,e);if(!n)throw new Error(`internal error: unknown struct ${e}`);return Math.max(W,n.fields.length*W)}function ut(p,e,n){let s=Se(p,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.findIndex(i=>i.name===n);if(r<0)throw new Error(`internal error: unknown field ${e}.${n}`);return r*W}function Ts(p,e,n){let s=Se(p,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.find(i=>i.name===n);if(!r)throw new Error(`internal error: unknown field ${e}.${n}`);return r.type}function Et(p,e){let n=He(p,e);if(!n)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...n.variants.map(r=>r.fields.length));return W*(1+s)}function dt(p,e){if(p==="Int"||p==="Float"||p==="Bool"||p==="Unit"||p==="String")return null;if(p.startsWith("List<")){let n=X(p);return n===null?`the Wasm back end does not support the type \`${p}\``:dt(n,e)}if(de(p)){let n=Pe(p);return n?dt(n.key,e)??dt(n.value,e):`the Wasm back end does not support the type \`${p}\``}if(_e(p)){let n=nt(p);return n===null?`the Wasm back end does not support the type \`${p}\``:dt(n,e)}return fe(p,e)||we(p,e)||Te(p)?null:`the Wasm back end does not support \`${p}\``}function Es(p){let e=(i,a)=>{throw f("E0401",a,i,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(i,a)=>{let t=dt(i,p);t&&e(a,t)},s=i=>{switch(i.kind){case"string":case"int":case"float":case"bool":return;case"var":n(i.type,i.pos);return;case"call":n(i.type,i.pos);for(let a of i.args)s(a);return;case"closure":n(i.fnType,i.pos),n(i.type,i.pos);for(let a of i.captures)n(a.type,i.pos),s(a.value);return;case"call_fn":n(i.fnType,i.pos),n(i.type,i.pos),s(i.callee);for(let a of i.args)s(a);return;case"map":case"filter":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),i.kind==="map"&&n(i.outType,i.pos),s(i.list),s(i.fn);return;case"fold":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.accType,i.pos),n(i.type,i.pos),s(i.list),s(i.init),s(i.fn);return;case"print":n(i.argType,i.pos),s(i.arg);return;case"unary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.operand);return;case"binary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.left),s(i.right);return;case"builtin":n(i.type,i.pos);for(let a of i.argTypes)n(a,i.pos);for(let a of i.args)s(a);return;case"struct_lit":n(i.type,i.pos);for(let a of i.fields)n(a.type,i.pos),s(a.value);return;case"field":n(i.type,i.pos),s(i.base);return;case"variant":n(i.type,i.pos);for(let a of i.args)s(a);return;case"try":n(i.enumName,i.pos),n(i.type,i.pos),s(i.expr);return;case"match":n(i.scrutineeType,i.pos),n(i.type,i.pos),s(i.scrutinee);for(let a of i.arms){for(let t of a.bindings)n(t.type,i.pos);s(a.body)}return;case"list":n(i.type,i.pos),n(i.elemType,i.pos);for(let a of i.elems)s(a);return;case"index":n(i.baseType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),s(i.base),s(i.index);return;case"if_expr":n(i.type,i.pos),s(i.cond),s(i.thenExpr),s(i.elseExpr);return;case"push":n(N(i.list),i.pos),n(i.elemType,i.pos),s(i.list),s(i.value);return;case"collection":n(i.type,i.pos),n(i.keyType,i.pos),n(i.valueType,i.pos),i.base&&s(i.base);for(let a of i.args)s(a);return;case"web":n(i.type,i.pos);for(let a of i.args)s(a);return;case"io":throw f("E0401","the `io` module works only in native builds",i.pos,1,"build or run this program with the default native target (std/io reads files and stdin)")}},r=i=>{for(let a of i.stmts)switch(a.kind){case"let":n(a.type,a.pos),s(a.init);break;case"assign":n(a.type,a.pos),s(a.value);break;case"field_assign":n(a.fieldType,a.pos),s(a.target),s(a.value);break;case"if":s(a.cond),r(a.then),a.else&&r(a.else);break;case"while":s(a.cond),r(a.body);break;case"for":n(N(a.iterable),a.pos),s(a.iterable),r(a.body);break;case"return":n(a.valueType,a.pos),a.value&&s(a.value);break;case"expr":s(a.expr);break;default:break}};for(let i of p.functions){n(i.returnType,i.pos);for(let a of i.params)n(a.type,i.pos);r(i.body)}}var qt=class{constructor(e,n){$(this,"fn");$(this,"w",new ee);$(this,"locals",[]);$(this,"paramCount");$(this,"scopes",[]);$(this,"scopeVars",[]);$(this,"labels",[]);$(this,"ctx");$(this,"mod");this.fn=e;let r=(e.captures?.length??0)>0?1:0;this.paramCount=r+e.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let i=0;i<e.params.length;i++)this.scopes[0].set(e.params[i].name,r+i);if(e.captures)for(let i=0;i<e.captures.length;i++){let a=e.captures[i],t=this.declareTemp(a.type);this.getLocal(0);let c=W*(2+i);a.type==="Int"?this.w.load64(c):a.type==="Float"?this.w.loadF64(c):this.w.load32(c),this.setLocal(t),this.scopes[0].set(a.name,t)}}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let n=st(e,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(e,n){let s=st(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,r),r}bindVar(e,n){let s=this.bind(e,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}i32(e){this.op(65),this.w.sleb(BigInt(e),32)}i64(e){this.op(66),this.w.sleb(e,64)}brIf(e){this.op(13),this.w.uleb(e)}br(e){this.op(12),this.w.uleb(e)}ifResult(e){this.op(4,e)}elseOp(){this.op(5)}isHeap(e){return ce(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(fe(e,this.mod)||we(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let n=e.length-1;n>=0;n--){let s=e[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let n=this.scopeVars.length-1;n>=e;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let n of e.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=N(e.base);this.w.load32(ut(this.mod,n,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}stampKind(e,n){n&&(this.getLocal(e),this.op(65),this.w.sleb(-8n,32),this.op(106),this.op(65),this.w.sleb(BigInt(n),32),this.w.store32(0))}gcMaybe(){this.op(16),this.w.uleb(this.ctx.gcMaybeIndex())}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let n=N(e.base),s=ut(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=N(e.base),s=ut(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,n,s=!0){s&&(this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end()),this.getLocal(e),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let n=this.bindVar(e.name,e.type);this.setLocal(n);return}case"assign":{let n=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.type),this.getLocal(s),this.setLocal(n)}else this.expr(e.value),this.setLocal(n);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let n=this.declareTemp(e.fieldType);this.setLocal(n),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.gcMaybe(),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,N(e.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.gcMaybe(),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let i=e.varType;this.isHeap(i)?(this.w.load32(0),this.cloneTop(i)):this.emitLoadAt(i);let a=this.bindVar(e.varName,e.varType);this.setLocal(a);for(let t of e.body.stmts)this.stmt(t);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let n=this.declareTemp(e.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(e.expr),N(e.expr)!=="Unit"&&(this.isHeap(N(e.expr))?this.dropTop(N(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let n=e.op;if(n==="&&"){this.expr(e.left),this.op(4,m),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(e.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(e.right);let i=this.declareTemp("String");if(this.setLocal(i),this.getLocal(r),this.getLocal(i),n==="+"){this.callHelper("concat");let a=this.declareTemp("String");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let a=this.declareTemp("Bool");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[n]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[n]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(e){this.expr(e.scrutinee);let n=this.declareTemp(e.scrutineeType);this.setLocal(n);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let r of e.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let a=0;a<r.bindings.length;a++){let t=r.bindings[a];if(t.name==="_")continue;this.getLocal(n);let c=W*(1+a);this.isHeap(t.type)?(this.w.load32(c),this.cloneTop(t.type)):(c!==0&&(this.op(65),this.w.sleb(BigInt(c),32),this.op(106)),this.emitLoadAt(t.type));let u=this.bindVar(t.name,t.type);this.setLocal(u)}let i=N(r.body);this.expr(r.body),s===null?(i!=="Unit"&&(this.isHeap(i)?this.dropTop(i):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(e){let n=e.name,s=e.args,r=e.argTypes,i=h=>{this.expr(s[h]);let d=this.declareTemp("String");return this.setLocal(d),d},a=h=>{this.expr(s[h]);let d=this.declareTemp("Int");return this.setLocal(d),d},t=h=>{this.expr(s[h]);let d=this.declareTemp("Float");return this.setLocal(d),d},c=h=>{this.getLocal(h),this.dropTop("String")},u=(h,d)=>{let g=[];for(let v=0;v<d;v++)g.push(i(v));for(let v of g)this.getLocal(v);this.callImport(h);let b=this.declareTemp(e.type);this.setLocal(b);for(let v=g.length-1;v>=0;v--)c(g[v]);this.getLocal(b)};if(n==="split")return u("str_split",2),!0;if(n==="join"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=i(1);this.getLocal(h),this.getLocal(d),this.callImport("str_join");let g=this.declareTemp("String");return this.setLocal(g),c(d),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="trim"||n==="upper"||n==="lower")return u(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return u("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let h=i(0),d=i(1);this.getLocal(h),this.getLocal(d),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let g=this.declareTemp("Bool");return this.setLocal(g),c(d),c(h),this.getLocal(g),!0}if(n==="parse_int"||n==="parse_float"){let h=n==="parse_int",d=i(0);this.getLocal(d),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g);let b=e.type;this.op(65),this.w.sleb(BigInt(Et(this.mod,b)),32),this.callHelper("alloc");let v=this.declareTemp(b);return this.setLocal(v),this.stampKind(v,this.ctx.typeKind(b)),this.getLocal(v),this.getLocal(g),this.op(69),this.w.store32(0),this.getLocal(g),this.ifVoid(),this.getLocal(v),this.i32(W),this.op(106),this.getLocal(d),this.callImport(h?"parse_i64":"parse_f64"),h?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(v),this.i32(W),this.op(106),this.i32(this.ctx.literalPtr(h?"invalid integer":"invalid float")),this.w.store32(0),this.end(),c(d),this.getLocal(v),!0}if(n==="parse_int_or"||n==="parse_float_or"){let h=n==="parse_int_or",d=i(0);this.getLocal(d),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let g=this.declareTemp("Bool");this.setLocal(g),this.getLocal(g),this.ifResult(h?_:me),this.getLocal(d),this.callImport(h?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let b=this.declareTemp(h?"Int":"Float");return this.setLocal(b),c(d),this.getLocal(b),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let h=i(0),d=a(1);this.getLocal(h),this.getLocal(d),this.callImport("str_char_at");let g=this.declareTemp("String");return this.setLocal(g),c(h),this.getLocal(g),!0}if(n==="byte_at"){let h=i(0),d=a(1);this.getLocal(h),this.getLocal(d),this.callImport("str_byte_at");let g=this.declareTemp("Int");return this.setLocal(g),c(h),this.getLocal(g),!0}if(n==="contains"||n==="index_of"){if(r[0]==="String"){let L=i(0),C=i(1);this.getLocal(L),this.getLocal(C),this.callImport(n==="contains"?"str_contains":"str_index_of");let B=n==="contains"?"Bool":"Int",U=this.declareTemp(B);return this.setLocal(U),c(C),c(L),this.getLocal(U),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]);this.expr(s[1]);let g=this.declareTemp(d);this.setLocal(g),this.getLocal(h),this.getLocal(g),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173);let b=d==="Int"||d==="IntLit"?0:d==="Float"?1:d==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(b),32),this.callImport("list_index_of");let v=this.declareTemp("Int");return this.setLocal(v),this.isHeap(d)&&(this.getLocal(g),this.dropTop(d)),this.getLocal(h),this.dropTop(r[0]),n==="index_of"?(this.getLocal(v),!0):(this.getLocal(v),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(r[0]==="String"){let B=i(0),U=a(1),y=a(2);this.getLocal(B),this.getLocal(U),this.getLocal(y),this.callImport("str_slice");let T=this.declareTemp("String");return this.setLocal(T),c(B),this.getLocal(T),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]),g=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.expr(s[1]),this.setLocal(g);let b=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.expr(s[2]),this.setLocal(b),this.getLocal(g),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(g),this.end(),this.getLocal(b),this.getLocal(h),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(h),this.callHelper("list_len"),this.setLocal(b),this.end(),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let v=this.declareTemp(r[0]);this.setLocal(v);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(g),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(b),this.op(89),this.brIf(1);let C=this.emitLoadListElem(h,L,d);return this.emitPushListElem(v,C,d),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(v),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]);if(n==="pop")this.getLocal(h),this.callHelper("list_pop");else{let b=a(1);if(n==="remove_at")this.getLocal(h),this.getLocal(b),this.callHelper("list_remove");else{this.expr(s[2]);let v=this.declareTemp(d);return this.setLocal(v),this.getLocal(h),this.getLocal(b),this.getLocal(v),d==="Float"?this.op(189):(d==="Bool"||this.isHeap(d))&&this.op(173),this.callHelper("list_insert"),this.getLocal(h),this.dropTop(r[0]),!0}}d==="Float"?this.op(191):(d==="Bool"||this.isHeap(d))&&this.op(167);let g=this.declareTemp(d);return this.setLocal(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="reverse"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let g=this.declareTemp(r[0]);this.setLocal(g);let b=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(h),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(b),this.blockVoid(),this.loopVoid(),this.getLocal(b),this.i64(0n),this.op(83),this.brIf(1);let v=this.emitLoadListElem(h,b,d);return this.emitPushListElem(g,v,d),this.getLocal(b),this.i64(1n),this.op(125),this.setLocal(b),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="sort"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]),g=d==="Int"||d==="IntLit"?0:d==="Float"?1:2;this.getLocal(h),this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_sort");let b=this.declareTemp(r[0]);return this.setLocal(b),this.getLocal(h),this.dropTop(r[0]),this.getLocal(b),!0}if(n==="find"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]);this.expr(s[1]);let g=r[1],b=this.declareTemp(g);this.setLocal(b);let v=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(-1n),this.setLocal(v);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(0n),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let C=this.emitLoadListElem(h,L,d);this.callClosure(b,g,[{idx:C,type:d}]);let B=this.declareTemp("Bool");return this.setLocal(B),this.isHeap(d)&&(this.getLocal(C),this.dropTop(d)),this.getLocal(B),this.ifVoid(),this.getLocal(L),this.setLocal(v),this.br(2),this.end(),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end(),this.getLocal(b),this.dropTop(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(v),!0}if(n==="sort_by"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let d=X(r[0]);this.expr(s[1]);let g=r[1],b=this.declareTemp(g);this.setLocal(b),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let v=this.declareTemp(r[0]);this.setLocal(v);let L=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.i64(0n),this.setLocal(L),this.blockVoid(),this.loopVoid(),this.getLocal(L),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let C=this.emitLoadListElem(h,L,d);this.emitPushListElem(v,C,d),this.getLocal(L),this.i64(1n),this.op(124),this.setLocal(L),this.br(0),this.end(),this.end();let B=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.getLocal(v),this.callHelper("list_len"),this.setLocal(B);let U=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let y=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let T=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let I=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let P=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let J=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let Z=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let F=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let z=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let he=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let ae=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let le=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let Re=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let Le=this.declareTemp("Int");this.locals[this.locals.length-1]=_;let ot=this.declareTemp("Bool"),K=Re,re=Le;d==="Float"?(K=this.declareTemp("Float"),re=this.declareTemp("Float")):(d==="Bool"||this.isHeap(d))&&(K=this.declareTemp(d),re=this.declareTemp(d));let Me=(ve,Ee,xt)=>{this.getLocal(xt),this.getLocal(Ee),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(le),this.getLocal(le),this.getLocal(ve),this.w.load64(0),this.w.store64(0)},$e=(ve,Ee)=>{this.getLocal(U),this.getLocal(ve),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(Ee)};return this.getLocal(B),this.i64(1n),this.op(85),this.ifVoid(),this.getLocal(v),this.w.load32(16),this.setLocal(U),this.getLocal(B),this.i64(8n),this.op(126),this.op(167),this.callHelper("alloc"),this.setLocal(y),this.i64(1n),this.setLocal(T),this.blockVoid(),this.loopVoid(),this.getLocal(T),this.getLocal(B),this.op(89),this.brIf(1),this.i64(0n),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(B),this.op(89),this.brIf(1),this.getLocal(I),this.getLocal(T),this.op(124),this.setLocal(P),this.getLocal(P),this.getLocal(B),this.op(85),this.ifVoid(),this.getLocal(B),this.setLocal(P),this.end(),this.getLocal(I),this.getLocal(T),this.getLocal(T),this.op(124),this.op(124),this.setLocal(J),this.getLocal(J),this.getLocal(B),this.op(85),this.ifVoid(),this.getLocal(B),this.setLocal(J),this.end(),this.getLocal(I),this.setLocal(Z),this.getLocal(P),this.setLocal(F),this.getLocal(I),this.setLocal(z),this.blockVoid(),this.loopVoid(),this.getLocal(Z),this.getLocal(P),this.op(89),this.brIf(1),this.getLocal(F),this.getLocal(J),this.op(89),this.brIf(1),$e(Z,he),$e(F,ae),this.getLocal(he),this.w.load64(0),this.setLocal(Re),this.getLocal(ae),this.w.load64(0),this.setLocal(Le),d==="Float"?(this.getLocal(Re),this.op(191),this.setLocal(K),this.getLocal(Le),this.op(191),this.setLocal(re)):d==="Bool"||this.isHeap(d)?(this.getLocal(Re),this.op(167),this.setLocal(K),this.getLocal(Le),this.op(167),this.setLocal(re)):(this.getLocal(Re),this.setLocal(K),this.getLocal(Le),this.setLocal(re)),this.callClosure(b,g,[{idx:re,type:d},{idx:K,type:d}]),this.setLocal(ot),this.getLocal(ot),this.ifVoid(),Me(ae,z,y),this.getLocal(F),this.i64(1n),this.op(124),this.setLocal(F),this.elseOp(),Me(he,z,y),this.getLocal(Z),this.i64(1n),this.op(124),this.setLocal(Z),this.end(),this.getLocal(z),this.i64(1n),this.op(124),this.setLocal(z),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(Z),this.getLocal(P),this.op(89),this.brIf(1),$e(Z,he),Me(he,z,y),this.getLocal(Z),this.i64(1n),this.op(124),this.setLocal(Z),this.getLocal(z),this.i64(1n),this.op(124),this.setLocal(z),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(F),this.getLocal(J),this.op(89),this.brIf(1),$e(F,ae),Me(ae,z,y),this.getLocal(F),this.i64(1n),this.op(124),this.setLocal(F),this.getLocal(z),this.i64(1n),this.op(124),this.setLocal(z),this.br(0),this.end(),this.end(),this.getLocal(I),this.getLocal(T),this.getLocal(T),this.op(124),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end(),this.getLocal(U),this.getLocal(y),this.getLocal(B),this.i64(8n),this.op(126),this.op(167),this.callHelper("memcpy"),this.getLocal(T),this.i64(2n),this.op(126),this.setLocal(T),this.br(0),this.end(),this.end(),this.getLocal(y),this.callHelper("free_raw"),this.end(),this.getLocal(b),this.dropTop(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(v),!0}if(n==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let h=this.declareTemp("Int");this.setLocal(h),this.getLocal(h),this.i64(0n),this.op(83),this.ifResult(_),this.i64(0n),this.getLocal(h),this.op(125),this.elseOp(),this.getLocal(h),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let h=r[0]==="Float"?"Float":"Int",d=h==="Float"?t(0):a(0),g=h==="Float"?t(1):a(1);return this.getLocal(d),this.getLocal(g),this.getLocal(d),this.getLocal(g),h==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let h=t(0),d=t(1);return this.getLocal(h),this.getLocal(d),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(e){if(e.name==="panic"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(e.name==="eq"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),this.expr(e.args[1]);let i=this.declareTemp(s);this.setLocal(i),this.getLocal(r),this.getLocal(i),s==="Int"?this.op(81):s==="Float"?this.op(97):s==="Bool"?this.op(70):s==="String"?this.callHelper("eq"):s==="Unit"?this.i32(1):(this.op(16),this.w.uleb(this.ctx.eqIndex(s)));let a=this.declareTemp("Bool");this.setLocal(a),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s),this.getLocal(i),this.dropTop(s)),this.getLocal(a);return}if(e.name==="hash"){let s=e.argTypes[0];this.expr(e.args[0]);let r=this.declareTemp(s);this.setLocal(r),s==="Int"?this.getLocal(r):s==="Float"?(this.getLocal(r),this.op(189)):s==="Bool"?(this.getLocal(r),this.op(173)):s==="String"?(this.getLocal(r),this.callHelper("str_hash")):s==="Unit"?this.i64(0n):(this.getLocal(r),this.op(16),this.w.uleb(this.ctx.hashIndex(s)));let i=this.declareTemp("Int");this.setLocal(i),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s)),this.getLocal(i);return}if(this.extendedBuiltin(e))return;let n=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){let s=this.isBorrowableBase(e.args[0]);s?this.emitBorrowedHeapPtr(e.args[0]):this.expr(e.args[0]);let r=this.declareTemp(n);this.setLocal(r),this.getLocal(r),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),s||(this.getLocal(r),this.dropTop(n)),this.getLocal(i);return}if(e.name==="str"){if(n==="String"){this.expr(e.args[0]);return}if(n==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(e.name==="float"){if(n==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(n==="String"){this.expr(e.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}callClosure(e,n,s){this.getLocal(e);for(let r of s)this.getLocal(r.idx);this.getLocal(e),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}inlineNamedClosure(e){return e.kind!=="closure"||e.captures.length>0||(this.mod.functions.find(s=>s.name===e.fnName)?.captures?.length??0)>0||this.ctx.closureDirect(e.fnName)===null?null:e}callNamedClosure(e,n){let s=this.ctx.closureDirect(e);if(s===null)throw new Error(`internal error: no direct closure wrapper for ${e}`);this.op(65),this.w.sleb(0n,32);for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(s)}emitLoadListElem(e,n,s){this.getLocal(e),this.getLocal(n),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(r);let i=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(i),i}emitPushListElem(e,n,s){this.getLocal(e),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(e){this.expr(e.list);let n=this.declareTemp(N(e.list));this.setLocal(n);let s=-1;e.kind==="fold"&&(s=this.declareTemp(e.accType),this.expr(e.init),this.setLocal(s)),this.expr(e.fn);let r=this.declareTemp(e.fnType);if(this.setLocal(r),e.kind==="map"||e.kind==="filter"){this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let c=this.declareTemp(e.type);this.setLocal(c);let u=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(u),this.blockVoid(),this.loopVoid(),this.getLocal(u),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let h=this.emitLoadListElem(n,u,e.elemType);if(this.callClosure(r,e.fnType,[{idx:h,type:e.elemType}]),e.kind==="map"){let d=this.declareTemp(e.outType);this.setLocal(d),this.isHeap(e.elemType)&&(this.getLocal(h),this.dropTop(e.elemType)),this.emitPushListElem(c,d,e.outType)}else{let d=this.declareTemp("Bool");this.setLocal(d),this.getLocal(d),this.ifVoid(),this.emitPushListElem(c,h,e.elemType),this.isHeap(e.elemType)&&(this.op(5),this.getLocal(h),this.dropTop(e.elemType)),this.end()}this.getLocal(u),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(u),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(N(e.list)),this.getLocal(c);return}let i=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.op(66),this.w.sleb(0n,64),this.setLocal(i),this.blockVoid(),this.loopVoid(),this.getLocal(i),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let a=this.emitLoadListElem(n,i,e.elemType);this.callClosure(r,e.fnType,[{idx:s,type:e.accType},{idx:a,type:e.elemType}]);let t=this.declareTemp(e.accType);this.setLocal(t),this.isHeap(e.accType)&&(this.getLocal(s),this.dropTop(e.accType)),this.getLocal(t),this.setLocal(s),this.isHeap(e.elemType)&&(this.getLocal(a),this.dropTop(e.elemType)),this.getLocal(i),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(i),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(N(e.list)),this.getLocal(s)}collection(e){let n=e.keyType,s=e.valueType,r=this.isHeap(n),i=this.isHeap(s);if(e.op==="new"){let y=On(n);if(this.i64(BigInt(y)),y===3){let T=this.ctx.keyTablePos(n);if(!T)throw new Error(`internal error: missing key table entry for ${n}`);this.op(65),this.w.sleb(BigInt(T.hashTablePos),32),this.op(65),this.w.sleb(BigInt(T.eqTablePos),32)}else this.op(65),this.w.sleb(0n,32),this.op(65),this.w.sleb(0n,32);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("map_new");return}let a=N(e.base);this.expr(e.base);let t=this.declareTemp(a);this.setLocal(t);let c=(y,T)=>{this.expr(y);let I=this.declareTemp(T==="Unit"?"Int":T);return T==="Unit"&&this.i64(0n),this.setLocal(I),I},u=(y,T)=>{T==="Unit"?this.i64(0n):T==="Int"?this.getLocal(y):T==="Float"?(this.getLocal(y),this.op(189)):T==="Bool"||T==="String"||this.isHeap(T)?(T==="Bool"||T==="String"||this.isHeap(T))&&(T==="Bool"?(this.getLocal(y),this.op(173)):(T==="String"||this.isHeap(T))&&(this.getLocal(y),this.op(173))):this.i64(0n)},h=(y,T)=>{let I=c(y,T),P=this.declareTemp("Int");return u(I,T),this.setLocal(P),{typed:I,bits:P}},d=(y,T)=>{T!=="Unit"&&this.isHeap(T)&&(this.getLocal(y),this.dropTop(T))},g=(y,T,I)=>{if(T==="Unit"){let J=this.declareTemp("Int");return this.i64(0n),this.setLocal(J),J}let P=this.declareTemp(T);return this.getLocal(t),this.w.load64(y),T==="Int"||(T==="Float"?this.op(191):(T==="Bool"||this.isHeap(T))&&(this.op(167),I&&this.isHeap(T)&&this.cloneTop(T))),this.setLocal(P),P},b=()=>{if(r){let y=this.declareTemp(n);this.getLocal(t),this.w.load64(56),this.op(167),this.setLocal(y),this.getLocal(y),this.dropTop(n)}},v=(y,T,I)=>{let P=this.declareTemp(e.type);this.i32(Et(this.mod,e.type)),this.callHelper("alloc"),this.setLocal(P),this.stampKind(P,this.ctx.typeKind(e.type)),this.getLocal(y),this.ifVoid(),this.getLocal(P),this.i32(0),this.w.store32(0);let J=T();return this.getLocal(P),this.i32(W),this.op(106),I==="Unit"?this.i64(0n):this.getLocal(J),I==="Unit"?this.w.store64(0):this.emitStoreAt(I),this.elseOp(),this.getLocal(P),this.i32(1),this.w.store32(0),this.getLocal(P),this.i32(W),this.op(106),this.i64(0n),this.w.store64(0),this.end(),P},L=()=>{this.getLocal(t),this.dropTop(a)};if(e.op==="insert"||e.op==="add"){let y=h(e.args[0],n),T=0,I=0;if(e.op==="insert"){let J=h(e.args[1],s);T=J.bits,I=J.typed}else T=this.declareTemp("Int"),this.i64(1n),this.setLocal(T);this.getLocal(t),this.getLocal(y.bits),this.getLocal(T),this.callHelper("map_insert");let P=this.declareTemp("Bool");if(this.setLocal(P),this.getLocal(P),this.ifVoid(),d(y.typed,n),e.op==="insert"&&i){let J=g(64,s,!1);d(J,s)}this.end(),e.op,L();return}if(e.op==="get"){let y=h(e.args[0],n);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_get");let T=this.declareTemp("Bool");this.setLocal(T),d(y.typed,n);let I=v(T,()=>g(72,s,!0),s);L(),this.getLocal(I);return}if(e.op==="get_or"){let y=h(e.args[0],n),T=c(e.args[1],s);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_get");let I=this.declareTemp("Bool");this.setLocal(I);let P=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(I),this.ifVoid();let J=g(72,s,!0);this.getLocal(J),this.setLocal(P),d(T,s),this.elseOp(),this.getLocal(T),this.setLocal(P),this.end(),d(y.typed,n),L(),this.getLocal(P);return}let C=(y,T,I)=>{T==="Unit"?this.i64(0n):T==="Int"?this.getLocal(y):T==="Float"?(this.getLocal(y),this.op(189)):T==="Bool"?(this.getLocal(y),this.op(173)):this.isHeap(T)?(this.getLocal(y),I&&this.cloneTop(T),this.op(173)):this.i64(0n)},B=(y,T,I)=>{let P=this.declareTemp(T==="Unit"?"Int":T);return T==="Unit"?this.i64(0n):T==="Int"?(this.getLocal(y),this.w.load64(0)):T==="Float"?(this.getLocal(y),this.w.load64(0),this.op(191)):T==="Bool"?(this.getLocal(y),this.w.load32(0)):(this.getLocal(y),this.w.load32(0),I&&this.isHeap(T)&&this.cloneTop(T)),this.setLocal(P),P},U=y=>{let T=this.declareTemp("Int");return this.locals[this.locals.length-1]=m,this.getLocal(t),this.w.load64(24),this.op(167),this.getLocal(y),this.i32(1),this.op(107),this.i32(3),this.op(116),this.op(106),this.setLocal(T),T};if(e.op==="get_or_insert"){let y=h(e.args[0],n),T=c(e.args[1],s);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_find");let I=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(I);let P=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(I),this.ifVoid();let J=U(I),Z=B(J,s,!0);this.getLocal(Z),this.setLocal(P),d(T,s),d(y.typed,n),this.elseOp(),this.getLocal(t),this.getLocal(y.bits),C(T,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(T),this.setLocal(P),this.end(),L(),this.getLocal(P);return}if(e.op==="update"){let y=h(e.args[0],n),T=c(e.args[1],s),I=N(e.args[2]),P=this.inlineNamedClosure(e.args[2]),J=P?-1:c(e.args[2],I);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_find");let Z=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(Z);let F=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(Z),this.ifVoid();let z=U(Z),he=B(z,s,!0);if(P?this.callNamedClosure(P.fnName,[{idx:he,type:s}]):this.callClosure(J,I,[{idx:he,type:s}]),s==="Unit")d(he,s),this.i64(0n),this.setLocal(F),d(y.typed,n),d(T,s);else{let ae=this.declareTemp(s);this.setLocal(ae),d(he,s),i&&(this.getLocal(z),this.w.load32(0),this.dropTop(s)),this.getLocal(z),C(ae,s,i),this.w.store64(0),this.getLocal(ae),this.setLocal(F),d(y.typed,n),d(T,s)}if(this.elseOp(),P?this.callNamedClosure(P.fnName,[{idx:T,type:s}]):this.callClosure(J,I,[{idx:T,type:s}]),s==="Unit")d(T,s),this.getLocal(t),this.getLocal(y.bits),this.i64(0n),this.callHelper("map_insert"),this.op(26),this.i64(0n),this.setLocal(F);else{let ae=this.declareTemp(s);this.setLocal(ae),d(T,s),this.getLocal(t),this.getLocal(y.bits),C(ae,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(ae),this.setLocal(F)}this.end(),P||d(J,I),L(),this.getLocal(F);return}if(e.op==="remove"){let y=h(e.args[0],n);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_remove");let T=this.declareTemp("Bool");if(this.setLocal(T),d(y.typed,n),e.container==="map"){let I=v(T,()=>(b(),g(64,s,!1)),s);L(),this.getLocal(I)}else this.getLocal(T),this.ifVoid(),b(),this.end(),L(),this.getLocal(T);return}if(e.op==="contains"){let y=h(e.args[0],n);this.getLocal(t),this.getLocal(y.bits),this.callHelper("map_find"),this.op(69),this.op(69);let T=this.declareTemp("Bool");this.setLocal(T),d(y.typed,n),L(),this.getLocal(T);return}if(e.op==="length"){this.getLocal(t),this.callHelper("map_len");let y=this.declareTemp("Int");this.setLocal(y),L(),this.getLocal(y);return}if(e.op==="is_empty"){this.getLocal(t),this.callHelper("map_len"),this.i64(0n),this.op(81);let y=this.declareTemp("Bool");this.setLocal(y),L(),this.getLocal(y);return}if(e.op==="clear"){let y=this.declareTemp("Int"),T=this.declareTemp("Int");this.getLocal(t),this.w.load64(0),this.setLocal(y),r&&(this.i64(0n),this.setLocal(T),this.blockVoid(),this.loopVoid(),this.getLocal(T),this.getLocal(y),this.op(89),this.brIf(1),this.getLocal(t),this.w.load64(16),this.op(167),this.getLocal(T),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(n),this.getLocal(T),this.i64(1n),this.op(124),this.setLocal(T),this.br(0),this.end(),this.end()),e.container==="map"&&i&&(this.i64(0n),this.setLocal(T),this.blockVoid(),this.loopVoid(),this.getLocal(T),this.getLocal(y),this.op(89),this.brIf(1),this.getLocal(t),this.w.load64(24),this.op(167),this.getLocal(T),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(T),this.i64(1n),this.op(124),this.setLocal(T),this.br(0),this.end(),this.end());for(let I of[16,24,32]){let P=this.declareTemp("Bool");this.getLocal(t),this.w.load64(I),this.op(167),this.setLocal(P),this.getLocal(P),this.ifVoid(),this.getLocal(P),this.callHelper("free_raw"),this.end()}for(let I of[0,8,16,24,32,40])this.getLocal(t),this.i64(0n),this.w.store64(I);L();return}if(e.op==="keys"||e.op==="values"||e.op==="to_list"){let y=e.op==="values"?1:0,T=e.op==="values"?s:n;this.getLocal(t),this.i32(y),this.i32(this.isHeap(T)?1:0),this.callHelper("map_collect");let I=this.declareTemp(e.type);this.setLocal(I),this.stampKind(I,this.ctx.typeKind(e.type)),L(),this.getLocal(I);return}throw new Error(`internal error: unknown collection op ${e.op}`)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(e.name);this.getLocal(n),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let n=[];for(let r of e.args){let i=N(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(e.argType);if(!n)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"collection":this.collection(e);return;case"struct_lit":{let n=[];for(let i of e.fields){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({ft:i.type,vt:a})}let s=Un(this.mod,e.name);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type));for(let i=0;i<e.fields.length;i++){let a=e.fields[i],t=a.type,c=n[i].vt;this.getLocal(r);let u=ut(this.mod,e.name,a.name);u!==0&&(this.op(65),this.w.sleb(BigInt(u),32),this.op(106)),this.getLocal(c),this.emitStoreAt(t)}this.getLocal(r);return}case"field":{let n=N(e.base),s=Ts(this.mod,n,e.field),r=ut(this.mod,n,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let i=this.declareTemp(n);this.setLocal(i),this.isHeap(s)?(this.getLocal(i),this.w.load32(r),this.cloneTop(s)):(this.getLocal(i),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let a=this.declareTemp(s);this.setLocal(a),this.getLocal(i),this.dropTop(n),this.getLocal(a);return}case"variant":{let n=[];for(let i of e.args){let a=N(i);this.expr(i);let t=this.declareTemp(a);this.setLocal(t),n.push({at:a,vt:t})}let s=Et(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(e.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(e.type)),this.getLocal(r),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let i=0;i<n.length;i++){let a=n[i].at,t=n[i].vt;this.getLocal(r);let c=W*(1+i);this.op(65),this.w.sleb(BigInt(c),32),this.op(106),this.getLocal(t),this.emitStoreAt(a)}this.getLocal(r);return}case"match":this.match(e);return;case"try":{this.expr(e.expr);let n=this.declareTemp(e.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(e.type)?(this.getLocal(n),this.w.load32(W),this.cloneTop(e.type)):e.type==="Int"?(this.getLocal(n),this.w.load64(W)):e.type==="Float"?(this.getLocal(n),this.w.loadF64(W)):(this.getLocal(n),this.w.load32(W));let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.enumName),this.getLocal(s);return}case"if_expr":{this.expr(e.cond);let n=e.type==="Int"?_:e.type==="Float"?me:e.type==="Unit"?64:m;this.op(4,n),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(e.type)),32),this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);for(let s of e.elems){let r=e.elemType;this.expr(s);let i=this.declareTemp(r);this.setLocal(i),this.getLocal(n),this.getLocal(i),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(e.base);n?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=_,this.setLocal(r),this.emitIndexAddress(s,r,e.unchecked!==!0);let i=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(i),this.isHeap(e.elemType)){this.getLocal(i),this.w.load32(0),this.cloneTop(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}else{this.getLocal(i),this.emitLoadAt(e.elemType);let a=this.declareTemp(e.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(a)}return}case"io":throw new Error("internal error: io call reached the Wasm back end");case"web":{if(e.op==="fetch"){let r=[];for(let i of e.args){let a=N(i);this.expr(i);let t=this.declareTemp(a);this.setLocal(t),r.push({idx:t,type:a})}this.getLocal(r[0].idx),r.length===4?this.getLocal(r[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(r[1].idx),this.getLocal(r[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(r[0].idx),this.dropTop("String");return}if(e.op==="paste_text"){let r=[];for(let i of e.args){let a=N(i);this.expr(i);let t=this.declareTemp(a);this.setLocal(t),r.push({idx:t,type:a})}this.getLocal(r[0].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_paste_text"));return}if(e.op==="set_timeout"||e.op==="set_interval"){let r=[];for(let a of e.args){let t=N(a);this.expr(a);let c=this.declareTemp(t);this.setLocal(c),r.push({idx:c,type:t})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(tt(e.op)));let i=this.declareTemp(e.type);this.setLocal(i),this.getLocal(i);return}if(e.op==="on_closure"){let r=[];for(let a of e.args){let t=N(a);this.expr(a);let c=this.declareTemp(t);this.setLocal(c),r.push({idx:c,type:t})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.getLocal(r[2].idx);let i=Je(r[2].type).params.length;this.op(65),this.w.sleb(BigInt(i),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(r[1].idx),this.dropTop("String");return}let n=[];for(let r of e.args){let i=N(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(tt(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let i of e.captures){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({idx:a,type:i.type})}this.op(65),this.w.sleb(BigInt(W*(2+e.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.stampKind(s,this.ctx.closureKind(e.fnName));let r=this.ctx.closureInfo(e.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(W);for(let i=0;i<n.length;i++){let a=e.captures[i];this.getLocal(s);let t=W*(2+i);t!==0&&(this.op(65),this.w.sleb(BigInt(t),32),this.op(106)),this.getLocal(n[i].idx),this.emitStoreAt(a.type)}this.getLocal(s);return}case"call_fn":{this.expr(e.callee);let n=this.declareTemp(e.fnType);this.setLocal(n);let s=[];for(let i of e.args){let a=N(i);this.expr(i);let t=this.declareTemp(a);this.setLocal(t),s.push({idx:t,type:a})}this.callClosure(n,e.fnType,s);let r=null;e.type!=="Unit"&&(r=this.declareTemp(e.type),this.setLocal(r));for(let i=s.length-1;i>=0;i--){let a=s[i];this.isHeap(a.type)&&(this.getLocal(a.idx),this.dropTop(a.type))}this.getLocal(n),this.dropTop(e.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(e);return;case"push":{let n=N(e.list);this.expr(e.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(e.value);let r=this.declareTemp(e.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let e=[],n=0;for(;n<this.locals.length;){let i=this.locals[n],a=1;for(;n+a<this.locals.length&&this.locals[n+a]===i;)a++;let t=new ee;t.uleb(a),t.byte(i),e.push(t.bytes),n+=a}let s=new ee;s.vec(e),s.raw(this.w.bytes),s.byte(11);let r=new ee;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function jn(p){p.lget(0),p.op(69),p.ifVoid(),p.op(15),p.end(),p.lget(0),p.i32(oe),p.op(107),p.load32(0),p.lset(1),p.lget(1),p.i32(0),p.op(72),p.ifVoid(),p.op(15),p.end(),p.lget(1),p.i32(1),p.op(107),p.lset(1),p.lget(0),p.i32(oe),p.op(107),p.lget(1),p.store32(0),p.lget(1),p.ifVoid(),p.op(15),p.end()}function An(p,e,n,s,r,i,a,t){n==="Int"||n==="Float"?(p.lget(r),p.lget(s),p.load64(i),p.store64(i)):n==="Bool"?(p.lget(r),p.lget(s),p.load32(i),p.store32(i)):fe(n,e)||we(n,e)?(p.lget(r),p.lget(s),p.load32(i),p.call(a(n)),p.store32(i)):(n==="String"||n.startsWith("List<")||Te(n)||de(n)||_e(n))&&(p.lget(r),p.lget(s),p.load32(i),p.call(t),p.store32(i))}function Jn(p){Es(p);let e=new Set,n=!1,s=!1,r=!1,i=!1,a=!1,t=!1,c=!1,u=new Set,h=new Set,d=new Map,g=[],b=16,v=o=>{let l=d.get(o);if(l!==void 0)return l;let E=new TextEncoder().encode(o),x=4+E.length+1,w=b,V=w+oe,M=[];M.push(255,255,255,255),M.push(x&255,x>>>8&255,x>>>16&255,x>>>24&255),M.push(0,0,0,0,0,0,0,0);let H=E.length;M.push(H&255,H>>>8&255,H>>>16&255,H>>>24&255);for(let ne of E)M.push(ne);return M.push(0),d.set(o,V),g.push({ptr:w,bytes:M}),b=w+M.length+7&-8,V},L=v("true"),C=v("false"),B=new Set,U=new Set,y=o=>{if(U.has(o))return;U.add(o),ce(o,p)&&B.add(o);let l=X(o);if(l!==null&&y(l),de(o)){let V=Pe(o);V&&(y(V.key),y(V.value))}let E=nt(o);if(E!==null&&y(E),Te(o)){let V=Je(o);for(let M of V.params)y(M);y(V.ret)}let x=Se(p,o);if(x)for(let V of x.fields)y(V.type);let w=He(p,o);if(w)for(let V of w.variants)for(let M of V.fields)y(M)},T=new Map,I=o=>{switch(o.kind){case"closure":{let l=p.functions.find(E=>E.name===o.fnName);if(!l)throw new Error(`internal error: closure target ${o.fnName} not found`);T.set(o.fnName,l),y(o.fnType),y(o.type);for(let E of o.captures)y(E.type),I(E.value);return}case"call_fn":y(o.fnType),y(o.type),I(o.callee);for(let l of o.args)I(l);return;case"map":case"filter":y(o.type),y(o.fnType),y(o.elemType),o.kind==="map"&&y(o.outType),I(o.list),I(o.fn);return;case"fold":y(o.type),y(o.fnType),y(o.elemType),y(o.accType),I(o.list),I(o.init),I(o.fn);return;case"string":v(o.value),y("String");return;case"int":y("Int");return;case"float":y("Float");return;case"bool":y("Bool");return;case"var":y(o.type);return;case"print":e.add(o.argType),y(o.argType),I(o.arg);return;case"call":y(o.type),o.args.forEach(I);return;case"unary":y(o.type),y(o.operandType),I(o.operand);return;case"binary":y(o.type),y(o.operandType),I(o.left),I(o.right);return;case"builtin":{o.name==="str"&&o.argTypes[0]==="Float"&&(n=!0),o.name==="int"&&o.argTypes[0]==="String"&&(s=!0),o.name==="float"&&o.argTypes[0]==="String"&&(r=!0),(o.name==="parse_int"||o.name==="parse_int_or")&&(s=!0,i=!0,v("invalid integer")),(o.name==="parse_float"||o.name==="parse_float_or")&&(r=!0,a=!0,v("invalid float")),o.name==="panic"&&(t=!0),o.name==="from_float"&&(n=!0),o.name==="assert"&&(c=!0);let l=_s[o.name];l&&u.add(l),o.name==="slice"&&o.argTypes[0]==="String"&&u.add("str_slice"),(o.name==="contains"||o.name==="index_of")&&(o.argTypes[0]==="String"?u.add(o.name==="contains"?"str_contains":"str_index_of"):u.add("list_index_of")),y(o.type);for(let E of o.argTypes)y(E);o.args.forEach(I);return}case"web":h.add(o.op),y(o.type);for(let l of o.args)I(l);return;case"io":y(o.type);for(let l of o.args)I(l);return;case"struct_lit":y(o.type);for(let l of o.fields)y(l.type),I(l.value);return;case"field":y(o.type),I(o.base);return;case"variant":y(o.type);for(let l of o.args)I(l);return;case"try":y(o.enumName),y(o.type),I(o.expr);return;case"match":y(o.scrutineeType),y(o.type),I(o.scrutinee);for(let l of o.arms){for(let E of l.bindings)y(E.type);I(l.body)}return;case"list":y(o.type),y(o.elemType);for(let l of o.elems)I(l);return;case"index":y(o.baseType),y(o.elemType),y(o.type),I(o.base),I(o.index);return;case"if_expr":y(o.type),I(o.cond),I(o.thenExpr),I(o.elseExpr);return;case"push":y(N(o.list)),y(o.elemType),I(o.list),I(o.value);return;case"collection":y(o.type),y(o.keyType),y(o.valueType),o.base&&I(o.base);for(let l of o.args)I(l);return}},P=o=>{for(let l of o.stmts)switch(l.kind){case"let":y(l.type),I(l.init);break;case"assign":y(l.type),I(l.value);break;case"field_assign":y(l.fieldType),I(l.target),I(l.value);break;case"if":I(l.cond),P(l.then),l.else&&P(l.else);break;case"while":I(l.cond),P(l.body);break;case"for":y(N(l.iterable)),y(l.varType),I(l.iterable),P(l.body);break;case"return":y(l.valueType),l.value&&I(l.value);break;case"expr":I(l.expr);break;default:break}};for(let o of p.structs)for(let l of o.fields)y(l.type);for(let o of p.enums)for(let l of o.variants)for(let E of l.fields)y(E);for(let o of p.functions){y(o.returnType);for(let l of o.params)y(l.type);if(o.captures)for(let l of o.captures)y(l.type);P(o.body)}let J=[],Z=new Map,F=(o,l)=>{let E=`${o.join(",")}=>${l.join(",")}`,x=Z.get(E);if(x!==void 0)return x;let w=J.length;return J.push({params:o,results:l}),Z.set(E,w),w},z=[],he=new Map,ae=new Map,le=(o,l,E)=>{let x=F(l,E);ae.set(o,z.length),z.push({mod:"env",name:o,typeIdx:x})};for(let o of["Int","Float","Bool","String"]){if(!e.has(o))continue;let l=ws[o];le(l.name,l.params,l.results),he.set(o,l.name)}n&&le("str_f64",[me],[m]),s&&le("parse_i64",[m],[_]),r&&le("parse_f64",[m],[me]),i&&le("parse_i64_ok",[m],[m]),a&&le("parse_f64_ok",[m],[m]),t&&le("panic",[m],[]),c&&le("assert_fail",[m,_],[]);for(let o of u){let l=Kt[o];le(o,l.params,l.results)}let Re=new Set(Ut);for(let o of $n){if(!h.has(o)||Re.has(o))continue;let l=Ce[o],E=V=>V==="String"||V==="Bool"?m:V==="Node"||V==="Int"?_:0,x=l.params.map(E),w=l.ret==="Unit"?[]:[E(l.ret)];le(tt(o),x,w)}if(h.has("on_closure")){let o=Kt.web_on_closure;le("web_on_closure",o.params,o.results)}for(let o of Ut){if(!h.has(o))continue;let l=Kt[tt(o)];le(tt(o),l.params,l.results)}let Le=z.length,ot={alloc:F([m],[m]),free_raw:F([m],[]),retain:F([m],[m]),drop_string:F([m],[]),str_hash:F([m],[_]),memcpy:F([m,m,m],[]),concat:F([m,m],[m]),eq:F([m,m],[m]),from_i64:F([_],[m]),from_bool:F([m],[m]),list_new:F([m],[m]),list_push:F([m,_],[]),list_len:F([m],[_]),list_at:F([m,_],[m]),list_pop:F([m],[_]),list_insert:F([m,_,_],[]),list_remove:F([m,_],[_]),drop_closure:F([m],[]),map_new:F([_,m,m,m],[m]),map_hash:F([m,_],[_]),map_find:F([m,_],[m]),map_grow:F([m],[]),map_insert:F([m,_,_],[m]),map_get:F([m,_],[m]),map_remove:F([m,_],[m]),map_len:F([m],[_]),map_collect:F([m,m,m],[m])},K={};Tt.forEach((o,l)=>{K[o]=Le+l});let re=[...B].filter(o=>o!=="String"&&!Te(o)).sort(),Me=Le+Tt.length,$e=new Map;$e.set("String",K.drop_string),re.forEach((o,l)=>$e.set(o,Me+l));let ve=o=>{if(Te(o))return K.drop_closure;let l=$e.get(o);if(l===void 0)throw new Error(`internal error: no drop function for ${o}`);return l},Ee=[...p.structs.map(o=>o.name),...p.enums.map(o=>o.name)],xt=Me+re.length,Qt=new Map;Ee.forEach((o,l)=>Qt.set(o,xt+l));let Ft=o=>{let l=Qt.get(o);if(l===void 0)throw new Error(`internal error: no clone function for ${o}`);return l},Ve=[...B].filter(o=>o!=="String").sort(),Yt=xt+Ee.length,en=Yt+Ve.length,Nt=new Map,Bt=new Map;Ve.forEach((o,l)=>{Nt.set(o,Yt+l),Bt.set(o,en+l)});let ss=F([m,m],[m]),rs=F([m],[_]),yt=en+Ve.length,lt=yt+1,tn=lt+1,nn=tn+1,sn=nn+1,rn=F([m,m],[]),is=F([m],[]),an=F([],[]),as=re.length+Ee.length+Ve.length*2+5,on=sn+1,ln=new Map,Ie=new Map;for(let o=0;o<p.functions.length;o++){let l=p.functions[o],E=[];(l.captures?.length??0)>0&&E.push(m);for(let w of l.params){let V=st(w.type,p);if(V===null)throw new Error(`internal error: bad parameter type in ${l.name}`);E.push(V)}let x=st(l.returnType,p);ln.set(l.name,F(E,x===null?[]:[x])),Ie.set(l.name,on+o)}let Oe=[],pn=new Map,cn=new Map,hn=new Map,ue=[],Fe=on+p.functions.length,os=F([m],[]);for(let o of T.values()){let l=`fn(${o.params.map(be=>be.type).join(",")})->${o.returnType}`,E=[m];for(let be of o.params){let ze=st(be.type,p);if(ze===null)throw new Error(`internal error: bad closure parameter type in ${o.name}`);E.push(ze)}let x=st(o.returnType,p);hn.set(l,F(E,x===null?[]:[x]));let w=null,V=null;(o.captures?.length??0)===0&&(w=Fe++,V=F(E,x===null?[]:[x]));let M=Fe++,H=(o.captures?.length??0)>0?Ie.get(o.name):w;w!==null&&cn.set(o.name,w);let ne=ue.length;ue.push(H);let ye=ue.length;ue.push(M),pn.set(o.name,{call:ne,drop:ye}),Oe.push({target:o,wrapperIdx:w,dropIdx:M,wrapperTypeIdx:V,fnType:l})}let ls=h.has("on_closure"),Ne=h.has("fetch"),un=h.has("paste_text"),Ke=Ne||un,qe=ls||Ne||un||h.has("set_timeout")||h.has("set_interval"),Ct=-1,Pt=-1,dn=null,fn=null;qe&&(Ct=F([m],[]),Pt=F([m,_],[]),dn=Fe++,fn=Fe++);let Rt=-1,Mt=-1,mn=null,gn=null;Ne&&(Rt=F([m,_,m],[]),mn=Fe++),Ke&&(Mt=F([m,m],[]),gn=Fe++);let xn=F([m],[_]),yn=F([m,m],[m]),Ae=[];for(let o of B){let l=Pe(o),E=l?l.key:nt(o);E!=null&&fe(E,p)&&!Ae.includes(E)&&Ae.push(E)}Ae.sort();let bn=new Map;for(let o of Ae){let l=Fe++,E=Fe++,x=ue.length;ue.push(l);let w=ue.length;ue.push(E),bn.set(o,{hashTablePos:x,eqTablePos:w,hashIdx:l,eqIdx:E})}let Ue=new Map;Ue.set("String",1),re.forEach((o,l)=>Ue.set(o,2+l));let kn=new Map;Oe.forEach((o,l)=>kn.set(o.target.name,2+re.length+l));let ps=o=>Ue.get(o)??0,Ot=b+7&-8,cs=Math.max(1,Math.ceil((Ot+4096)/65536)),xe=[];{let o=new ee;o.uleb(J.length);for(let l of J){o.byte(96),o.uleb(l.params.length);for(let E of l.params)o.byte(E);o.uleb(l.results.length);for(let E of l.results)o.byte(E)}xe.push({id:1,data:o.bytes})}if(z.length>0){let o=new ee;o.uleb(z.length);for(let l of z)o.str(l.mod),o.str(l.name),o.byte(0),o.uleb(l.typeIdx);xe.push({id:2,data:o.bytes})}{let o=new ee,l=Oe.reduce((w,V)=>w+(V.wrapperIdx!==null?1:0)+1,0);o.uleb(Tt.length+as+p.functions.length+l+(qe?2:0)+(Ne?1:0)+(Ke?1:0)+Ae.length*2);for(let w of Tt)o.uleb(ot[w]);let E=F([m],[]);for(let w=0;w<re.length;w++)o.uleb(E);let x=F([m],[m]);for(let w=0;w<Ee.length;w++)o.uleb(x);for(let w=0;w<Ve.length;w++)o.uleb(ss);for(let w=0;w<Ve.length;w++)o.uleb(rs);o.uleb(rn),o.uleb(rn),o.uleb(is),o.uleb(an),o.uleb(an);for(let w of p.functions)o.uleb(ln.get(w.name));for(let w of Oe)w.wrapperIdx!==null&&o.uleb(w.wrapperTypeIdx),o.uleb(E);qe&&(o.uleb(Ct),o.uleb(Pt)),Ne&&o.uleb(Rt),Ke&&o.uleb(Mt);for(let w=0;w<Ae.length;w++)o.uleb(xn),o.uleb(yn);xe.push({id:3,data:o.bytes})}{let o=new ee;o.uleb(1),o.byte(112),o.byte(0),o.uleb(ue.length),xe.push({id:4,data:o.bytes})}{let o=new ee;o.uleb(1),o.byte(0),o.uleb(cs),xe.push({id:5,data:o.bytes})}{let o=new ee;o.uleb(4),o.byte(m),o.byte(1),o.byte(65),o.sleb(BigInt(Ot),32),o.byte(11);for(let l=1;l<=2;l++)o.byte(m),o.byte(1),o.byte(65),o.sleb(0n,32),o.byte(11);o.byte(m),o.byte(1),o.byte(65),o.sleb(1024n,32),o.byte(11),xe.push({id:6,data:o.bytes})}{let o=p.functions.filter(E=>!E.name.includes("$")&&!E.name.startsWith("__mod")),l=new ee;l.uleb(o.length+2+(qe?3:0)+(Ne?1:0)+(Ke?1:0));for(let E of o)l.str(E.name),l.byte(0),l.uleb(Ie.get(E.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(K.alloc),qe&&(l.str("__vel_drop_closure"),l.byte(0),l.uleb(K.drop_closure),l.str("__vel_call_closure0"),l.byte(0),l.uleb(dn),l.str("__vel_call_closure1"),l.byte(0),l.uleb(fn)),Ne&&(l.str("__vel_call_closure2is"),l.byte(0),l.uleb(mn)),Ke&&(l.str("__vel_call_closure1s"),l.byte(0),l.uleb(gn)),xe.push({id:7,data:l.bytes})}if(ue.length>0){let o=new ee;o.uleb(1),o.uleb(0),o.byte(65),o.sleb(0n,32),o.byte(11),o.uleb(ue.length);for(let l of ue)o.uleb(l);xe.push({id:9,data:o.bytes})}let te=[];for(let o of re){let l=new j;if(jn(l),fe(o,p))Se(p,o).fields.forEach((H,ne)=>{ce(H.type,p)&&(l.lget(0),l.load32(ne*W),l.call(ve(H.type)))}),l.lget(0),l.call(K.free_raw);else if(we(o,p)){let M=He(p,o);l.lget(0),l.load32(0),l.lset(2),M.variants.forEach((H,ne)=>{H.fields.length!==0&&(l.lget(2),l.i32(ne),l.op(70),l.ifVoid(),H.fields.forEach((ye,be)=>{ce(ye,p)&&(l.lget(0),l.load32(W*(1+be)),l.call(ve(ye)))}),l.end())}),l.lget(0),l.call(K.free_raw)}else if(de(o)||_e(o)){let M=Pe(o),H=M?M.key:nt(o),ne=M?M.value:null,ye=(be,ze)=>{ce(ze,p)&&(l.i64(0n),l.lset(2),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(0),l.load64(0),l.op(89),l.brIf(1),l.lget(0),l.load64(be),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.op(167),l.call(ve(ze)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end())};ye(16,H),ne!==null&&ye(24,ne);for(let be of[16,24,32])l.lget(0),l.load64(be),l.op(167),l.lset(3),l.lget(3),l.ifVoid(),l.lget(3),l.call(K.free_raw),l.end();l.lget(0),l.call(K.free_raw)}else{let M=X(o);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),ce(M,p)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(ve(M)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(K.free_raw),l.end(),l.lget(0),l.call(K.free_raw)}let E=we(o,p),x=de(o)||_e(o),w=!fe(o,p)&&!we(o,p)&&!x,V=[m];E&&V.push(m),x&&V.push(_,m),w&&V.push(_,m,_),te.push(R(V,l))}for(let o of Ee){let l=new j;if(fe(o,p)){let E=Se(p,o);l.i32(Un(p,o)),l.call(K.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(Ue.get(o)),l.store32(0),E.fields.forEach((x,w)=>{An(l,p,x.type,0,1,w*W,Ft,K.retain)}),l.lget(1),te.push(R([m],l))}else{let E=He(p,o);l.i32(Et(p,o)),l.call(K.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(Ue.get(o)),l.store32(0),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),E.variants.forEach((x,w)=>{x.fields.length!==0&&(l.lget(2),l.i32(w),l.op(70),l.ifVoid(),x.fields.forEach((V,M)=>{An(l,p,V,0,1,W*(1+M),Ft,K.retain)}),l.end())}),l.lget(1),te.push(R([m,m],l))}}let We=(o,l,E,x)=>{o.lget(E),l==="Int"?o.load64(x):l==="Float"?o.loadF64(x):o.load32(x)},hs=(o,l,E,x)=>{E(),x(),l==="Int"?o.op(81):l==="Float"?o.op(97):l==="Bool"?o.op(70):l==="String"?o.call(K.eq):o.call(Nt.get(l))},Be=(o,l,E,x)=>{hs(o,l,E,x),o.op(69),o.ifVoid(),o.i32(0),o.op(15),o.end()},bt=(o,l,E,x)=>{o.lget(E),l==="Int"?o.load64(x):l==="Float"?(o.loadF64(x),o.op(189)):l==="Bool"?(o.load32(x),o.op(173)):l==="String"?(o.load32(x),o.call(K.str_hash)):l==="Unit"?(o.op(26),o.i64(0n)):(o.load32(x),o.call(Bt.get(l)))},pt=(o,l)=>{o.lget(1),l(),o.op(133),o.i64(0x100000001b3n),o.op(126),o.lset(1)};for(let o of Ve){let l=new j;if(fe(o,p)){let E=Se(p,o),x=Ie.get(`${o}$eq`);x!==void 0?(l.lget(0),l.lget(1),l.call(x)):(E.fields.forEach((w,V)=>{let M=V*W;Be(l,w.type,()=>We(l,w.type,0,M),()=>We(l,w.type,1,M))}),l.i32(1)),te.push(R([],l))}else if(we(o,p)){let E=He(p,o);l.lget(0),l.load32(0),l.lget(1),l.load32(0),l.op(70),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),E.variants.forEach((x,w)=>{x.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(w),l.op(70),l.ifVoid(),x.fields.forEach((V,M)=>{let H=W*(1+M);Be(l,V,()=>We(l,V,0,H),()=>We(l,V,1,H))}),l.end())}),l.i32(1),te.push(R([],l))}else if(de(o)||_e(o)){let E=Pe(o),x=E?E.value:"Bool";l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(1),l.lget(4),l.call(K.map_find),l.lset(5),l.lget(5),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),l.lget(1),l.load64(24),l.op(167),l.lget(5),l.i32(1),l.op(107),l.op(173),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(7),x==="Int"?Be(l,"Int",()=>{l.lget(6),l.load64(0)},()=>{l.lget(7),l.load64(0)}):x==="Float"?Be(l,"Float",()=>{l.lget(6),l.loadF64(0)},()=>{l.lget(7),l.loadF64(0)}):x==="Bool"?Be(l,"Bool",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):x==="String"?Be(l,"String",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):Be(l,x,()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),te.push(R([_,_,_,m,m,m],l))}else if(Te(o))l.lget(0),l.lget(1),l.op(70),te.push(R([],l));else{let E=X(o);l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.lget(1),l.load32(16),l.lset(5),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),Be(l,E,()=>We(l,E,4,0),()=>We(l,E,5,0)),l.lget(4),l.i32(8),l.op(106),l.lset(4),l.lget(5),l.i32(8),l.op(106),l.lset(5),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),te.push(R([_,_,m,m],l))}}for(let o of Ve){let l=new j;if(fe(o,p)){let E=Se(p,o),x=Ie.get(`${o}$hash`);x!==void 0?(l.lget(0),l.call(x)):(l.i64(0x14650fb0739d0383n),l.lset(1),E.fields.forEach((w,V)=>{pt(l,()=>bt(l,w.type,0,V*W))}),l.lget(1)),te.push(R([_],l))}else if(we(o,p)){let E=He(p,o);l.i64(0x14650fb0739d0383n),l.lset(1),pt(l,()=>{l.lget(0),l.load32(0),l.op(173)}),E.variants.forEach((x,w)=>{x.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(w),l.op(70),l.ifVoid(),x.fields.forEach((V,M)=>{pt(l,()=>bt(l,V,0,W*(1+M)))}),l.end())}),l.lget(1),te.push(R([_],l))}else if(de(o)||_e(o)){let E=Pe(o),x=E?E.value:"Bool";l.i64(0n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),bt(l,x,6,0),l.lset(5),l.lget(1),l.lget(0),l.lget(4),l.call(K.map_hash),l.lget(5),l.i64(0x9e3779b97f4a7c15n),l.op(126),l.op(133),l.op(124),l.lset(1),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.lget(1),l.lget(3),l.op(133),te.push(R([_,_,_,_,_,m],l))}else if(Te(o))l.lget(0),l.op(173),te.push(R([],l));else{let E=X(o);l.i64(0x14650fb0739d0383n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(4),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(5),pt(l,()=>bt(l,E,5,0)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),pt(l,()=>l.lget(3)),l.lget(1),te.push(R([_,_,_,m,m],l))}}{{let o=new j;o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(-oe),o.op(106),o.lset(2),o.lget(2),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(2),o.load32(8),o.lset(4),o.lget(4),o.i32(0),o.op(76),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(0),o.op(70),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(1),o.op(107),o.store32(12),o.end(),o.lget(1),o.i32(1),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(1),o.call(lt),o.end(),o.end(),o.lget(1),o.i32(2),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.ifVoid(),o.lget(2),o.lget(2),o.load32(0),o.i32(1),o.op(107),o.store32(0),o.end(),o.end(),te.push(R([m,m,m],o))}{let o=new j,l=(x,w)=>{o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.i32(x),o.op(70),o.ifVoid(),w(),o.op(15),o.end()},E=(x,w,V=!1)=>{o.lget(x),w&&(o.i32(w),o.op(106)),V?(o.load64(0),o.op(167)):o.load32(0),o.lget(1),o.call(yt)};l(1,()=>{});for(let x of re){let w=Ue.get(x);if(fe(x,p)){let V=Se(p,x);l(w,()=>{V.fields.forEach((M,H)=>{ce(M.type,p)&&E(0,H*W)})})}else if(we(x,p)){let V=He(p,x);l(w,()=>{o.lget(0),o.load32(0),o.lset(2),V.variants.forEach((M,H)=>{M.fields.every(ne=>!ce(ne,p))||(o.lget(2),o.i32(H),o.op(70),o.ifVoid(),M.fields.forEach((ne,ye)=>{ce(ne,p)&&E(0,W*(1+ye))}),o.end())})})}else if(de(x)||_e(x)){let V=Pe(x),M=V?V.key:nt(x),H=V?V.value:null;l(w,()=>{o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(0),o.load64(0),o.op(89),o.brIf(1);let ne=(ye,be)=>{ce(be,p)&&(o.lget(0),o.load64(ye),o.op(167),o.lset(4),o.lget(4),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(yt))};ne(16,M),H!==null&&ne(24,H),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end()})}else{let V=X(x);l(w,()=>{o.lget(0),o.load64(0),o.lset(5),o.lget(0),o.load32(16),o.lset(6),ce(V,p)&&(o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(5),o.op(89),o.brIf(1),o.lget(6),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(yt),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end())})}}Oe.forEach((x,w)=>{let V=2+re.length+w;l(V,()=>{(x.target.captures??[]).forEach((H,ne)=>{ce(H.type,p)&&E(0,W*(2+ne))})})}),te.push(R([m,_,m,_,m],o))}{let o=new j;o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.lset(1);let l=x=>{o.lget(x),o.call(K.free_raw)},E=(x,w)=>{o.lget(1),o.i32(x),o.op(70),o.ifVoid(),w(),o.op(15),o.end()};E(1,()=>l(0));for(let x of re){let w=Ue.get(x);fe(x,p)||we(x,p)?E(w,()=>l(0)):de(x)||_e(x)?E(w,()=>{for(let V of[16,24,32])o.lget(0),o.load64(V),o.op(167),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end();l(0)}):E(w,()=>{o.lget(0),o.load32(16),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end(),l(0)})}Oe.forEach((x,w)=>{E(2+re.length+w,()=>l(0))}),l(0),te.push(R([m,m],o))}{let o=new j,l=E=>{o.i32(Ot),o.lset(0),o.blockVoid(),o.loopVoid(),o.lget(0),o.gget(0),o.op(79),o.brIf(1),o.lget(0),o.lset(1),o.lget(1),o.load32(4),o.lset(1),o.lget(1),o.op(69),o.brIf(1),o.lget(0),o.load32(8),o.lset(2),o.lget(2),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(78),o.ifVoid(),E(),o.end(),o.end(),o.lget(0),o.lget(1),o.op(106),o.lset(0),o.br(0),o.end(),o.end()};l(()=>{o.lget(0),o.lget(3),o.store32(12)}),l(()=>{o.lget(0),o.i32(oe),o.op(106),o.i32(0),o.call(lt)}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.lget(3),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(oe),o.op(106),o.i32(1),o.call(lt),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(oe),o.op(106),o.i32(2),o.call(lt),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(oe),o.op(106),o.call(tn),o.end()}),o.i32(0),o.gset(2),o.i32(1024),o.gset(3),te.push(R([m,m,m,m],o))}{let o=new j;o.gget(2),o.gget(3),o.op(78),o.ifVoid(),o.call(nn),o.end(),te.push(R([],o))}}{let o=new ee,l=[];l.push(...vs(K,L,C,ot.free_raw,xn,yn)),l.push(...te);let E={mod:p,fnIndex:x=>{let w=Ie.get(x);if(w===void 0)throw new Error(`internal error: unknown function ${x}`);return w},importIndex:x=>{let w=ae.get(x);if(w===void 0)throw new Error(`internal error: missing import ${x}`);return w},helperIndex:x=>K[x],dropIndex:ve,cloneIndex:Ft,literalPtr:x=>{let w=d.get(x);if(w===void 0)throw new Error("internal error: missing string literal");return w},importNames:he,fnTypeIndex:x=>{let w=hn.get(x);if(w===void 0)throw new Error(`internal error: no closure type for ${x}`);return w},closureInfo:x=>{let w=pn.get(x);if(!w)throw new Error(`internal error: no closure entry for ${x}`);return w},closureDirect:x=>cn.get(x)??null,eqIndex:x=>{let w=Nt.get(x);if(w===void 0)throw new Error(`internal error: no eq helper for ${x}`);return w},hashIndex:x=>{let w=Bt.get(x);if(w===void 0)throw new Error(`internal error: no hash helper for ${x}`);return w},keyTablePos:x=>{let w=bn.get(x);return w?{hashTablePos:w.hashTablePos,eqTablePos:w.eqTablePos}:null},typeKind:ps,closureKind:x=>kn.get(x)??0,gcMaybeIndex:()=>sn};for(let x of p.functions){let w=new qt(x,E);w.gcMaybe(),w.block(x.body),l.push(w.finish())}for(let x of Oe){if(x.wrapperIdx!==null){let M=new j;for(let H=0;H<x.target.params.length;H++)M.lget(1+H);M.call(Ie.get(x.target.name)),l.push(R([],M))}let w=new j,V=x.target.captures??[];for(let M=0;M<V.length;M++){let H=V[M];ce(H.type,p)&&(w.lget(0),w.load32(W*(2+M)),w.call(ve(H.type)))}l.push(R([],w))}if(qe){let x=new j;x.lget(0),x.lget(0),x.load32(0),x.op(17),x.uleb(Ct),x.uleb(0),l.push(R([],x));let w=new j;w.lget(0),w.lget(1),w.lget(0),w.load32(0),w.op(17),w.uleb(Pt),w.uleb(0),l.push(R([],w))}if(Ne){let x=new j;x.lget(0),x.lget(1),x.lget(2),x.lget(0),x.load32(0),x.op(17),x.uleb(Rt),x.uleb(0),x.lget(2),x.call(K.drop_string),l.push(R([],x))}if(Ke){let x=new j;x.lget(0),x.lget(1),x.lget(0),x.load32(0),x.op(17),x.uleb(Mt),x.uleb(0),x.lget(1),x.call(K.drop_string),l.push(R([],x))}for(let x of Ae){let w=new j;w.lget(0),w.call(Ie.get(`${x}$hash`)),l.push(R([],w));let V=new j;V.lget(0),V.lget(1),V.call(Ie.get(`${x}$eq`)),l.push(R([],V))}o.vec(l),xe.push({id:10,data:o.bytes})}{let o=new ee;o.uleb(g.length);for(let l of g)o.byte(0),o.byte(65),o.sleb(BigInt(l.ptr),32),o.byte(11),o.vec(l.bytes.map(E=>[E]));xe.push({id:11,data:o.bytes})}let De=new ee;De.raw([0,97,115,109]),De.raw([1,0,0,0]);for(let o of xe)De.byte(o.id),De.uleb(o.data.length),De.raw(o.data);return new Uint8Array(De.bytes)}function Is(p){return p.kind==="int"&&p.value===0n}function Hn(p){return p.kind==="int"&&p.value===1n}function Wt(p,e){return p.kind==="var"&&p.name===e}function Dt(p){if(p.kind==="binary"&&p.op==="&&"){let e=Dt(p.left),n=Dt(p.right);return!e||!n||e.indexName!==n.indexName?null:{indexName:e.indexName,lists:new Set([...e.lists,...n.lists])}}return p.kind!=="binary"||p.op!=="<"||p.left.kind!=="var"||p.right.kind!=="builtin"||p.right.name!=="len"||p.right.args.length!==1||p.right.args[0].kind!=="var"?null:{indexName:p.left.name,lists:new Set([p.right.args[0].name])}}function Ss(p,e){return p.kind!=="binary"||p.op!=="+"?!1:!!(Wt(p.left,e)&&Hn(p.right)||Wt(p.right,e)&&Hn(p.left))}function Kn(p,e){switch(p.kind){case"int":case"float":case"bool":case"string":case"var":return;case"call":case"variant":case"builtin":case"web":case"io":for(let n of p.args)e(n);return;case"print":e(p.arg);return;case"unary":e(p.operand);return;case"binary":e(p.left),e(p.right);return;case"struct_lit":for(let n of p.fields)e(n.value);return;case"field":e(p.base);return;case"match":e(p.scrutinee);for(let n of p.arms)e(n.body);return;case"list":for(let n of p.elems)e(n);return;case"index":e(p.base),e(p.index);return;case"if_expr":e(p.cond),e(p.thenExpr),e(p.elseExpr);return;case"push":e(p.list),e(p.value);return;case"closure":for(let n of p.captures)e(n.value);return;case"call_fn":e(p.callee);for(let n of p.args)e(n);return;case"map":case"filter":e(p.list),e(p.fn);return;case"fold":e(p.list),e(p.init),e(p.fn);return;case"try":e(p.expr);return;case"collection":p.base&&e(p.base);for(let n of p.args)e(n);return}}function St(p,e){switch(p.kind){case"let":return p.name===e;case"for":return p.varName===e||It(p.body,e);case"assign":return p.name===e;case"field_assign":return!1;case"if":return It(p.then,e)||p.else!==null&&It(p.else,e);case"while":return It(p.body,e);case"return":case"break":case"continue":case"expr":return!1}}function It(p,e){return p.stmts.some(n=>St(n,e))}function Ls(p,e){let n=s=>{if(s.kind==="index"&&s.base.kind==="var"&&e.has(s.base.name))return n(s.index);if(s.kind==="builtin"&&s.name==="len"&&s.args.length===1){let i=s.args[0];if(i.kind==="var"&&e.has(i.name))return!0}if(s.kind==="var"&&e.has(s.name))return!1;let r=!0;return Kn(s,i=>{r&&!n(i)&&(r=!1)}),r};switch(p.kind){case"let":return!e.has(p.name)&&n(p.init);case"for":return!e.has(p.varName)&&n(p.iterable)&&ft(p.body,e);case"assign":return e.has(p.name)?!1:n(p.value);case"field_assign":return p.target.kind==="var"&&e.has(p.target.name)?!1:n(p.target)&&n(p.value);case"if":return n(p.cond)&&ft(p.then,e)&&(p.else===null||ft(p.else,e));case"while":return n(p.cond)&&ft(p.body,e);case"return":return p.value===null||n(p.value);case"break":case"continue":return!0;case"expr":return n(p.expr)}}function ft(p,e){return p.stmts.every(n=>Ls(n,e))}function mt(p,e){let n=s=>{switch(s.kind){case"let":return e.has(s.name);case"for":return e.has(s.varName)||mt(s.body,e);case"if":return mt(s.then,e)||s.else!==null&&mt(s.else,e);case"while":return mt(s.body,e);default:return!1}};return p.stmts.some(n)}function gt(p,e,n){let s=i=>{i.kind==="index"&&i.base.kind==="var"&&e.has(i.base.name)&&Wt(i.index,n)&&(i.unchecked=!0),Kn(i,s)},r=i=>{switch(i.kind){case"let":s(i.init);return;case"assign":s(i.value);return;case"field_assign":s(i.target),s(i.value);return;case"if":s(i.cond),gt(i.then,e,n),i.else&&gt(i.else,e,n);return;case"while":s(i.cond),gt(i.body,e,n);return;case"for":s(i.iterable),gt(i.body,e,n);return;case"return":i.value&&s(i.value);return;case"break":case"continue":return;case"expr":s(i.expr);return}};for(let i of p.stmts)r(i)}function Lt(p){for(let e=0;e<p.stmts.length;e++){let n=p.stmts[e];n.kind==="while"&&Vs(p,e,n),$s(n)}}function $s(p){p.kind==="if"?(Lt(p.then),p.else&&Lt(p.else)):(p.kind==="while"||p.kind==="for")&&Lt(p.body)}function Vs(p,e,n){let s=Dt(n.cond);if(!s)return;let r=s.indexName,i=s.lists,a=-1;for(let h=e-1;h>=0;h--){let d=p.stmts[h];if(d.kind==="let"&&d.name===r){a=h;break}if(St(d,r))return}if(a<0)return;let t=p.stmts[a];if(t.kind!=="let"||!t.mutable||t.type!=="Int"||!Is(t.init)||i.has(t.name))return;for(let h=a+1;h<e;h++)if(St(p.stmts[h],r))return;let c=n.body;if(c.stmts.length===0)return;let u=c.stmts[c.stmts.length-1];if(!(u.kind!=="assign"||u.name!==r||!Ss(u.value,r))){for(let h=0;h<c.stmts.length-1;h++)if(St(c.stmts[h],r))return;mt(c,new Set([r,...i]))||ft(c,i)&&gt(c,i,r)}}function qn(p){for(let e of p.functions)Lt(e.body)}var Fs=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),zt=class{constructor(e){$(this,"res");$(this,"functions",[]);$(this,"instances",new Set);$(this,"extraEnums",[]);$(this,"enumNames",new Map);$(this,"enumShapes",new Map);$(this,"extraStructs",new Map);$(this,"tupleParts",new Map);$(this,"tupleStrFns",new Map);$(this,"builtinWrapperCount",0);$(this,"methodRefCount",0);$(this,"freshBind",0);this.res=e}irTypeFrom(e){let n=se(e);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Map":return`Map<${this.irTypeFrom(n.key)},${this.irTypeFrom(n.value)}>`;case"Set":return`Set<${this.irTypeFrom(n.elem)}>`;case"Tuple":{let s=n.elems.map(i=>this.irTypeFrom(i)),r=`__Tuple_${s.map(i=>i.replace(/[^A-Za-z0-9]/g,"_")).join("__")}`;if(!this.extraStructs.has(r)){this.tupleParts.set(r,s);let i={name:r,fields:s.map((a,t)=>({name:`_${t}`,type:a}))};this.extraStructs.set(r,i)}return r}case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${k(n)} to IR`)}}irType(e,n){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(Y(e,n))}typeKey(e){return k(se(e))}mangleType(e){let n=se(e);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Map"?`Map_${this.mangleType(n.key)}_${this.mangleType(n.value)}`:n.kind==="Set"?`Set_${this.mangleType(n.elem)}`:n.kind==="Tuple"?`Tuple_${n.elems.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:k(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(e){if(e.args.length===0)return e.name;let n=this.typeKey(e),s=this.enumNames.get(n);if(s)return s;let r=`${e.name}__${e.args.map(c=>this.mangleType(c)).join("__")}`;this.enumNames.set(n,r);let i=this.res.enums.get(e.name);if(!i||!i.typeParams)throw new Error(`internal error: cannot specialize enum ${e.name}`);let a=new Map;i.typeParams.forEach((c,u)=>a.set(c,e.args[u]??Q()));let t=i.variants.map(c=>({name:c.name,fields:c.fields.map(u=>Y(u,a))}));return this.enumShapes.set(r,{base:e.name,variants:t}),this.extraEnums.push({name:r,variants:t.map(c=>({name:c.name,fields:c.fields.map(u=>this.irTypeFrom(u))}))}),r}enumShape(e){let n=this.enumShapes.get(e);if(n)return n;let s=this.res.enums.get(e);if(!s)throw new Error(`internal error: unknown enum ${e}`);return{base:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields}))}}matchPattern(e,n,s){let r=S(e),i=se(n);if(r.kind==="Param"){s.set(r.name,i);return}if(r.kind==="List"&&i.kind==="List"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Map"&&i.kind==="Map"&&(this.matchPattern(r.key,i.key,s),this.matchPattern(r.value,i.value,s)),r.kind==="Set"&&i.kind==="Set"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Tuple"&&i.kind==="Tuple")for(let a=0;a<r.elems.length&&a<i.elems.length;a++)this.matchPattern(r.elems[a],i.elems[a],s);if(r.kind==="Fn"&&i.kind==="Fn"){for(let a=0;a<r.params.length&&a<i.params.length;a++)this.matchPattern(r.params[a],i.params[a],s);this.matchPattern(r.ret,i.ret,s)}}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(i=>this.irTypeFrom(i))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return e.push(...this.extraStructs.values()),{functions:this.functions,structs:e,enums:[...n,...this.extraEnums]}}buildFunction(e,n,s){let r=e.params.map((c,u)=>({name:e.paramNames[u],type:this.irType(c,s)})),i=this.irType(e.returnType,s),a=this.block(e.decl.body,s),t={name:n,params:r,returnType:i,body:a,pos:e.decl.name.pos};return e.captures.length>0&&(t.captures=e.captures.map(c=>({name:c.name,type:this.irType(c.type,s)}))),t}instantiate(e,n,s){let r=`${e.name}$${n.map(t=>this.typeKey(t)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let i=new Map;e.typeParams.forEach((t,c)=>i.set(t,se(n[c])));let a={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(a),Object.assign(a,this.buildFunction(e,r,i)),r}block(e,n){let s=[];for(let r of e.stmts)r.kind!=="nested_fn"&&s.push(...this.stmt(r,n));return{stmts:s}}ifStmt(e,n){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,n):s={stmts:[...this.stmt(e.else,n)]}),{kind:"if",cond:this.expr(e.cond,n),then:this.block(e.then,n),else:s,pos:e.pos}}destructurePattern(e,n,s,r){if(e.kind==="wildcard")return[];if(e.kind==="name")return[{kind:"let",name:e.name.name,mutable:s,type:N(n),init:n,pos:e.name.pos}];let i=N(n),a=this.tupleParts.get(i);if(!a)throw new Error(`internal error: cannot destructure non-tuple IR type ${i}`);let t=[];for(let c=0;c<e.elems.length;c++){let u={kind:"field",base:n,field:`_${c}`,type:a[c],pos:r};if(e.elems[c].kind==="tuple"){let h=`__pat_${this.freshBind++}`;t.push({kind:"let",name:h,mutable:!1,type:a[c],init:u,pos:r}),t.push(...this.destructurePattern(e.elems[c],{kind:"var",name:h,type:a[c],pos:r},s,r))}else t.push(...this.destructurePattern(e.elems[c],u,s,r))}return t}stmt(e,n){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,n),r=e.kind==="var";if(e.pattern.kind==="name")return[{kind:"let",name:e.pattern.name.name,mutable:r,type:N(s),init:s,pos:e.pattern.name.pos}];if(e.pattern.kind==="wildcard")return[{kind:"expr",expr:s,pos:e.pos}];let i=`__pat_${this.freshBind++}`,a={kind:"let",name:i,mutable:!1,type:N(s),init:s,pos:e.pos},t={kind:"var",name:i,type:N(s),pos:e.pos};return[a,...this.destructurePattern(e.pattern,t,r,e.pos)]}case"assign":{let s=this.expr(e.value,n),r=e.target;if(r.kind==="field"){let i=this.expr(r,n);return[{kind:"field_assign",target:i,field:r.field.name,fieldType:N(i),value:s,pos:e.pos}]}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");return[{kind:"assign",name:r.name,type:N(s),value:s,pos:e.pos}]}case"if":return[this.ifStmt(e,n)];case"while":return[{kind:"while",cond:this.expr(e.cond,n),body:this.block(e.body,n),pos:e.pos}];case"for":{let s=this.expr(e.iterable,n),r=X(N(s));if(r===null)throw new Error("internal error: for loop over a non-list");let i=this.block(e.body,n);if(e.pattern.kind==="name")return[{kind:"for",varName:e.pattern.name.name,varType:r,iterable:s,body:i,pos:e.pos}];let a=`__for_${this.freshBind++}`,t={kind:"var",name:a,type:r,pos:e.pos},c=e.pattern.kind==="tuple"?this.destructurePattern(e.pattern,t,!1,e.pos):[];return[{kind:"for",varName:a,varType:r,iterable:s,body:{stmts:[...c,...i.stmts]},pos:e.pos}]}case"return":{if(!e.value)return[{kind:"return",value:null,valueType:"Unit",pos:e.pos}];let s=this.expr(e.value,n);return[{kind:"return",value:s,valueType:N(s),pos:e.pos}]}case"break":return[{kind:"break",pos:e.pos}];case"continue":return[{kind:"continue",pos:e.pos}];case"expr_stmt":return[{kind:"expr",expr:this.expr(e.expr,n),pos:e.pos}];case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,n){return this.irType(this.res.exprTypes.get(e),n)}instantiateCall(e,n,s){let r=this.res.callTargets.get(e),i=new Map;for(let t=0;t<r.params.length;t++){let c=Y(this.res.exprTypes.get(e.args[t]),s);this.matchPattern(r.params[t],c,i)}let a=r.typeParams.map(t=>{let c=i.get(t);if(!c)throw new Error(`internal error: cannot infer type parameter ${t} of ${r.name}`);return se(c)});return this.instantiate(r,a,e.pos)}makeClosure(e,n,s,r){let i=e.captures.map(a=>{let t=this.irType(a.type,r);return{name:a.name,type:t,value:{kind:"var",name:a.name,type:t,pos:s}}});return{kind:"closure",fnName:e.name,fnType:n,captures:i,type:n,pos:s}}concatExpr(e,n,s){return{kind:"binary",op:"+",left:e,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(e,n,s){let r=this.expr(e.base,s),i=this.exprType(e,s),a=e.method.name,t=` at ${e.method.pos.file}:${e.method.pos.line}`,c=n.name==="Option",u=`__unwrap_${this.freshBind++}`,h={kind:"var",name:u,type:i,pos:e.pos},d;if(a==="unwrap")if(c)d={kind:"string",value:`called unwrap on Option::None${t}`,pos:e.pos};else if(this.irTypeFrom(n.args[1]??Q())==="String"){let B={kind:"var",name:u,type:"String",pos:e.pos};d=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:e.pos},B,e.pos),{kind:"string",value:t,pos:e.pos},e.pos)}else d={kind:"string",value:`called unwrap on Result::Err${t}`,pos:e.pos};else{let C=this.expr(e.args[0],s);if(c)d=this.concatExpr(C,{kind:"string",value:t,pos:e.pos},e.pos);else if(this.irTypeFrom(n.args[1]??Q())==="String"){let U={kind:"var",name:u,type:"String",pos:e.pos},y=this.concatExpr(C,{kind:"string",value:": ",pos:e.pos},e.pos);d=this.concatExpr(this.concatExpr(y,U,e.pos),{kind:"string",value:t,pos:e.pos},e.pos)}else d=this.concatExpr(C,{kind:"string",value:t,pos:e.pos},e.pos)}let g={kind:"builtin",name:"panic",args:[d],argTypes:["String"],type:i,pos:e.method.pos},b=c?"Some":"Ok",v=c?"None":"Err",L=c?"String":this.irTypeFrom(n.args[1]??Q());return{kind:"match",scrutinee:r,scrutineeType:N(r),arms:[{variant:b,variantIndex:0,bindings:[{name:u,type:i}],body:h},{variant:v,variantIndex:1,bindings:c?[]:[{name:u,type:L}],body:g}],type:i,pos:e.pos}}tupleStrFn(e,n){let s=this.tupleStrFns.get(e);if(s)return s;let r=this.tupleParts.get(e);if(!r)throw new Error(`internal error: ${e} is not a tuple struct`);let i=`__vel_tuple_str_${this.tupleStrFns.size}`;this.tupleStrFns.set(e,i);let a={kind:"var",name:"__t",type:e,pos:n},t=[{kind:"string",value:"(",pos:n}];for(let h=0;h<r.length;h++){h>0&&t.push({kind:"string",value:", ",pos:n});let d={kind:"field",base:a,field:`_${h}`,type:r[h],pos:n};this.tupleParts.has(r[h])?t.push(this.tupleStrCall(d,n)):t.push({kind:"builtin",name:"str",args:[d],argTypes:[r[h]],type:"String",pos:n})}t.push({kind:"string",value:")",pos:n});let c=t[0];for(let h=1;h<t.length;h++)c=this.concatExpr(c,t[h],n);let u={name:i,params:[{name:"__t",type:e}],returnType:"String",body:{stmts:[{kind:"return",value:c,valueType:"String",pos:n}]},pos:n};return this.functions.push(u),i}tupleStrCall(e,n){let s=N(e);return{kind:"call",name:this.tupleStrFn(s,n),args:[e],type:"String",pos:n}}makeBuiltinClosure(e,n,s){let{params:r,ret:i}=Je(n),a=r.map((d,g)=>`__bp${g}`),t=r.map((d,g)=>({kind:"var",name:a[g],type:d,pos:s})),c=`__vel_builtin_${e}_${this.builtinWrapperCount++}`,u;if(e==="print")u={kind:"print",arg:t[0],argType:r[0],pos:s};else if(e==="push"){let d=X(r[0]);if(d===null)throw new Error("internal error: push builtin value without a list");u={kind:"push",list:t[0],value:t[1],elemType:d,pos:s}}else if(e==="map"||e==="filter"){let d=X(r[0]);if(d===null)throw new Error(`internal error: ${e} builtin value without a list`);let g=r[1];if(e==="map"){let b=X(i);if(b===null)throw new Error("internal error: map builtin value without a list result");u={kind:"map",list:t[0],fn:t[1],fnType:g,elemType:d,outType:b,type:i,pos:s}}else u={kind:"filter",list:t[0],fn:t[1],fnType:g,elemType:d,type:i,pos:s}}else if(e==="fold"){let d=X(r[0]);if(d===null)throw new Error("internal error: fold builtin value without a list");u={kind:"fold",list:t[0],init:t[1],fn:t[2],fnType:r[2],elemType:d,accType:r[1],type:i,pos:s}}else u={kind:"builtin",name:e==="to_string"?"str":e,args:t,argTypes:r,type:i,pos:s};let h=i==="Unit"?[{kind:"expr",expr:u,pos:s}]:[{kind:"return",value:u,valueType:i,pos:s}];return this.functions.push({name:c,params:r.map((d,g)=>({name:a[g],type:d})),returnType:i,body:{stmts:h},pos:s}),{kind:"closure",fnName:c,fnType:n,captures:[],type:n,pos:s}}makeMethodRefClosure(e,n,s){let r=this.exprType(e,s),i=this.expr(e.base,s),a=N(i),t=n.params.slice(1).map((b,v)=>({name:`__mp${v}`,type:this.irType(b,s)})),c=this.irType(n.returnType,s),u=`__vel_mref_${this.methodRefCount++}`,h={kind:"var",name:"__self",type:a,pos:e.pos},d=t.map(b=>({kind:"var",name:b.name,type:b.type,pos:e.pos})),g={kind:"call",name:n.name,args:[h,...d],type:c,pos:e.pos};return this.functions.push({name:u,params:t,returnType:c,body:{stmts:[{kind:"return",value:g,valueType:c,pos:e.pos}]},captures:[{name:"__self",type:a}],pos:e.pos}),{kind:"closure",fnName:u,fnType:r,captures:[{name:"__self",type:a,value:i}],type:r,pos:e.pos}}expr(e,n){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":{if(this.res.builtinValues.get(e))return this.makeBuiltinClosure(e.name,this.exprType(e,n),e.pos);let r=this.res.fnRefs.get(e);return r?this.makeClosure(r,this.exprType(e,n),e.pos,n):{kind:"var",name:e.name,type:this.exprType(e,n),pos:e.pos}}case"method_call":{let s=this.res.fieldCalls.get(e);if(s){let h={kind:"field",base:this.expr(e.base,n),field:e.method.name,type:this.irType(s,n),pos:e.method.pos},d=e.args.map(g=>this.expr(g,n));return{kind:"call_fn",callee:h,fnType:N(h),args:d,type:this.exprType(e,n),pos:e.pos}}let r=S(this.res.exprTypes.get(e.base));if(r.kind==="Enum"&&(r.name==="Result"||r.name==="Option"))return this.unwrapExpr(e,r,n);let i=se(Y(this.res.exprTypes.get(e.base),n));if(i.kind==="List"&&(e.method.name==="map"||e.method.name==="filter"||e.method.name==="fold")){let u=this.expr(e.base,n),h=this.irTypeFrom(i.elem),d=this.exprType(e,n);if(e.method.name==="fold"){let v=this.expr(e.args[0],n),L=this.expr(e.args[1],n);return{kind:"fold",list:u,init:v,fn:L,fnType:N(L),elemType:h,accType:N(v),type:d,pos:e.pos}}let g=this.expr(e.args[0],n),b=N(g);if(e.method.name==="map"){let v=Je(b).ret;return{kind:"map",list:u,fn:g,fnType:b,elemType:h,outType:v,type:d,pos:e.pos}}return{kind:"filter",list:u,fn:g,fnType:b,elemType:h,type:d,pos:e.pos}}if(i.kind==="Map"||i.kind==="Set"){let u=i.kind==="Map"?"map":"set",h=i.kind==="Map"?this.irTypeFrom(i.key):this.irTypeFrom(i.elem),d=i.kind==="Map"?this.irTypeFrom(i.value):"Bool",g=e.method.name;return{kind:"collection",container:u,op:g,base:this.expr(e.base,n),args:e.args.map(b=>this.expr(b,n)),keyType:h,valueType:d,type:this.exprType(e,n),pos:e.pos}}let a=this.res.methodCalls.get(e),t=this.expr(e.base,n),c=e.args.map(u=>this.expr(u,n));return{kind:"call",name:a.name,args:[t,...c],type:this.exprType(e,n),pos:e.pos}}case"call":{if(e.calleeExpr){let u=e.args.map(g=>this.expr(g,n)),h=this.expr(e.calleeExpr,n),d=N(h);return{kind:"call_fn",callee:h,fnType:d,args:u,type:this.exprType(e,n),pos:e.pos}}if(e.callee==="print"){let u=this.expr(e.args[0],n);return this.tupleParts.has(N(u))?{kind:"print",arg:this.tupleStrCall(u,e.pos),argType:"String",pos:e.pos}:{kind:"print",arg:u,argType:N(u),pos:e.pos}}if((e.callee==="str"||e.callee==="to_string")&&e.args.length===1){let u=this.expr(e.args[0],n);if(this.tupleParts.has(N(u)))return this.tupleStrCall(u,e.pos)}if(e.callee==="push"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=X(N(u));if(d===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:u,value:h,elemType:d,pos:e.pos}}if(Fs.has(e.callee)){let u=e.args.map(h=>this.expr(h,n));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:u,argTypes:u.map(h=>N(h)),type:this.exprType(e,n),pos:e.pos}}if(e.callee==="map"||e.callee==="filter"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=N(h),g=X(N(u));if(g===null)throw new Error("internal error: map/filter over a non-list");let b=this.exprType(e,n);if(e.callee==="map"){let v=Je(d).ret;return{kind:"map",list:u,fn:h,fnType:d,elemType:g,outType:v,type:b,pos:e.pos}}return{kind:"filter",list:u,fn:h,fnType:d,elemType:g,type:b,pos:e.pos}}if(e.callee==="fold"){let u=this.expr(e.args[0],n),h=this.expr(e.args[1],n),d=this.expr(e.args[2],n),g=N(d),b=X(N(u));if(b===null)throw new Error("internal error: fold over a non-list");let v=N(h);return{kind:"fold",list:u,init:h,fn:d,fnType:g,elemType:b,accType:v,type:this.exprType(e,n),pos:e.pos}}let s=e.args.map(u=>this.expr(u,n)),r=this.res.webCalls.get(e);if(r!==void 0)return{kind:"web",op:r,args:s,type:this.exprType(e,n),pos:e.pos};let i=this.res.ioCalls.get(e);if(i!==void 0)return{kind:"io",op:i,args:s,type:this.exprType(e,n),pos:e.pos};let a=this.res.valueCalls.get(e);if(a!==void 0){let u=this.irType(a,n);return{kind:"call_fn",callee:{kind:"var",name:e.callee,type:u,pos:e.calleePos},fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}let t=this.res.callTargets.get(e);if(t.captures.length>0){let u=this.irType({kind:"Fn",params:t.params,ret:t.returnType},n);return{kind:"call_fn",callee:this.makeClosure(t,u,e.calleePos,n),fnType:u,args:s,type:this.exprType(e,n),pos:e.pos}}return{kind:"call",name:t.typeParams.length>0?this.instantiateCall(e,s,n):t.name,args:s,type:this.exprType(e,n),pos:e.pos}}case"unary":{let s=this.expr(e.operand,n);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,n),operandType:N(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,n),r=this.expr(e.right,n),i=this.res.tensorBinary.get(e);if(i!==void 0){let a=i==="scale_rev";return{kind:"call",name:Xe+(a?"scale":i),args:a?[r,s]:[s,r],type:this.exprType(e,n),pos:e.pos}}if(e.op==="=="||e.op==="!="){let a=se(Y(this.res.exprTypes.get(e.left),n));if(a.kind==="List"||a.kind==="Map"||a.kind==="Set"||a.kind==="Tuple"){let t={kind:"builtin",name:"eq",args:[s,r],argTypes:[N(s),N(r)],type:"Bool",pos:e.pos};return e.op==="=="?t:{kind:"unary",op:"!",operand:t,type:"Bool",operandType:"Bool",pos:e.pos}}}return{kind:"binary",op:e.op,left:s,right:r,type:this.exprType(e,n),operandType:N(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),r=e.fields.map(i=>{let a=s.fields.find(t=>t.name===i.name.name);return{name:i.name.name,type:this.irType(a.type,n),value:this.expr(i.value,n)}});return{kind:"struct_lit",name:e.structName,fields:r,type:e.structName,pos:e.pos}}case"field":{let s=this.res.methodRefs.get(e);if(s)return this.makeMethodRefClosure(e,s,n);let r=this.expr(e.base,n),i=/^[0-9]+$/.test(e.field.name)?`_${e.field.name}`:e.field.name;return{kind:"field",base:r,field:i,type:this.exprType(e,n),pos:e.pos}}case"tuple":{let s=this.exprType(e,n),r=this.tupleParts.get(s);if(!r)throw new Error(`internal error: tuple expression has non-tuple type ${s}`);let i=e.elems.map((a,t)=>({name:`_${t}`,type:r[t],value:this.expr(a,n)}));return{kind:"struct_lit",name:s,fields:i,type:s,pos:e.pos}}case"fn_expr":{let s=this.res.lambdaSigs.get(e);if(!s)throw new Error("internal error: anonymous function has no signature");let r=this.exprType(e,n);return this.makeClosure(s,r,e.pos,n)}case"variant":{let s=se(Y(this.res.exprTypes.get(e),n));if(s.kind==="Map"||s.kind==="Set"){let c=s.kind==="Map"?"map":"set",u=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),h=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:c,op:"new",base:null,args:[],keyType:u,valueType:h,type:this.irTypeFrom(s),pos:e.pos}}let r=this.exprType(e,n),a=this.enumShape(r).variants.findIndex(c=>c.name===e.variant.name),t=e.args.map(c=>this.expr(c,n));return{kind:"variant",enumName:r,variant:e.variant.name,variantIndex:a,args:t,type:r,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,n),r=N(s),i=this.enumShape(r),a=e.arms.map(t=>{let c=i.variants.findIndex(d=>d.name===t.pattern.variant.name),u=i.variants[c],h=t.pattern.bindings.map((d,g)=>({name:d.name,type:this.irType(u.fields[g],n)}));return{variant:u.name,variantIndex:c,bindings:h,body:this.expr(t.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:a,type:this.exprType(e,n),pos:e.pos}}case"try":{let s=this.expr(e.expr,n),r=N(s),i=S(this.res.exprTypes.get(e.expr));if(i.kind!=="Enum"||i.name!=="Result"&&i.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:r,enumKind:i.name==="Result"?"result":"option",type:this.exprType(e,n),pos:e.pos}}case"list":{let s=this.exprType(e,n),r=X(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(i=>this.expr(i,n)),elemType:r,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,n),r=this.expr(e.index,n),i=N(s),a=X(i);if(a===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:i,elemType:a,type:this.exprType(e,n),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,n),r=this.expr(e.thenExpr,n),i=this.expr(e.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:i,type:this.exprType(e,n),pos:e.pos}}case"interp":{let s=[];for(let i of e.parts)if(typeof i=="string")s.push({kind:"string",value:i,pos:e.pos});else{let a=this.expr(i,n);N(a)==="String"?s.push(a):this.tupleParts.has(N(a))?s.push(this.tupleStrCall(a,i.pos)):s.push({kind:"builtin",name:"str",args:[a],argTypes:[N(a)],type:"String",pos:i.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let r=s[0];for(let i=1;i<s.length;i++){let a=s[i];r={kind:"binary",op:"+",left:r,right:a,type:"String",operandType:"String",pos:e.pos}}return r}}}};function Wn(p){let e=new zt(p).build();return qn(e),e}function $t(p){return!1}function Dn(p){throw new Error("file imports are not available in the browser playground")}function rt(...p){let e="";for(let s of p)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(e.startsWith("/")?"/":"")+n.join("/")}function it(p){let e=p.lastIndexOf("/");return e<0?".":e===0?"/":p.slice(0,e)}function at(p){let e=p.lastIndexOf("/");return e<0?p:p.slice(e+1)}function zn(p){return String(p).replace(/^file:\/\//,"")}var Ns={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Bs(p){return Ns[p]}function Gn(p,e){let n=[],s=e.length,r=0,i=1,a=1,t=()=>({file:p,line:i,col:a,offset:r}),c=()=>{let h=e[r];return r+=1,h===`
`?(i+=1,a=1):a+=1,h},u=(h,d,g,b,v)=>{let L={kind:h,text:e.slice(b,r),line:d,col:g,offset:b,endOffset:r,endCol:a};v!==void 0&&(L.str=v),n.push(L)};for(;r<s;){let h=e[r];if(h===" "||h==="	"||h==="\r"){c();continue}if(h===`
`){let v=i,L=a,C=r;c(),u("newline",v,L,C);continue}if(h==="/"&&e[r+1]==="/"){for(;r<s&&e[r]!==`
`;)c();continue}if(h==="/"&&e[r+1]==="*"){let v=t();c(),c();let L=!1;for(;r<s;){if(e[r]==="*"&&e[r+1]==="/"){c(),c(),L=!0;break}c()}if(!L)throw f("E0104","unterminated block comment",v,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(h)){let v=i,L=a,C=r;for(;r<s&&/[A-Za-z0-9_]/.test(e[r]);)c();let B=e.slice(C,r),U=Bs(B);u(U??"ident",v,L,C);continue}if(/[0-9]/.test(h)){let v=i,L=a,C=r;if(n[n.length-1]?.kind==="."){for(;r<s&&/[0-9_]/.test(e[r]);)c();u("int",v,L,C);continue}let B=!1,U=()=>{for(;r<s&&/[0-9_]/.test(e[r]);)c()};if(U(),e[r]==="."&&/[0-9]/.test(e[r+1]??"")&&(B=!0,c(),U()),e[r]==="e"||e[r]==="E"){let T=e[r+1]??"",I=e[r+2]??"";(/[0-9]/.test(T)||(T==="+"||T==="-")&&/[0-9]/.test(I))&&(B=!0,c(),(e[r]==="+"||e[r]==="-")&&c(),U())}if(r<s&&/[A-Za-z_]/.test(e[r]))throw f("E0105","invalid number literal",{file:p,line:v,col:L,offset:C},r-C,"numbers cannot contain letters; use `_` to separate digits");let y=e.slice(C,r);if(/__|^_|_$|_\.|\._/.test(y))throw f("E0105","invalid number literal",{file:p,line:v,col:L,offset:C},y.length,"`_` can only separate digits");u(B?"float":"int",v,L,C);continue}if(h==='"'){let v=i,L=a,C=r;c();let B="",U=!1;for(;r<s;){let y=e[r];if(y==='"'){c(),U=!0;break}if(y===`
`)break;if(y==="\\"){let T=i,I=a,P=r;if(c(),r>=s)break;let J=c();switch(J){case"{":B+="\uE001";break;case"}":B+="\uE002";break;case"n":B+=`
`;break;case"t":B+="	";break;case"r":B+="\r";break;case"\\":B+="\\";break;case'"':B+='"';break;case"0":B+="\0";break;default:throw f("E0103",`invalid escape sequence \`\\${J}\``,{file:p,line:T,col:I,offset:P},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}B+=c()}if(!U)throw f("E0102","unterminated string literal",{file:p,line:v,col:L,offset:C},1,'add a closing `"` on the same line');u("string",v,L,C,B);continue}let d=e.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(d)){let v=i,L=a,C=r;c(),c(),u(d,v,L,C);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(h)){let v=i,L=a,C=r;c(),u(h,v,L,C);continue}throw f("E0101",`unexpected character \`${h}\``,t(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:i,col:a,offset:r,endOffset:r,endCol:a}),n}var Xn=["pub"],Zn={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function ge(p,e){return p==="eof"?"end of file":p==="newline"?"end of line":p==="string"?"a string":p==="ident"?`\`${e}\``:`\`${e}\``}var Vt=class{constructor(e,n){$(this,"tokens");$(this,"i",0);$(this,"file");$(this,"noStructLit",!1);this.file=e,this.tokens=Gn(e,n)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,n,s){let r=this.peek();if(r.kind===e)return this.advance();throw f("E0201",`expected ${n}, found ${ge(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(e){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw Xn.includes(n.kind)||n.kind==="match"?f("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):f("E0201",`expected ${e}, found ${ge(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let e=[],n=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw f("E0202",`expected a newline after the import, found ${ge(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let a=this.advance();r=this.posOf(a),this.expect("[","`[` after `#`");let t=this.peek();if(t.kind!=="ident"||t.text!=="test")throw f("E0202",`unknown attribute \`${t.text}\``,this.posOf(t),Math.max(1,t.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let i=this.peek();if(i.kind==="fn"){let a=this.parseFn();s&&(a.test=!0),n.push(a)}else if(i.kind==="struct"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(i.kind==="enum"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`"):i.kind==="import"?f("E0203","imports must come before other items",this.posOf(i),i.text.length,"move all `import` lines to the top of the file"):i.kind==="as"?f("E0203","`as` is only used in `import name as alias`",this.posOf(i),i.text.length):Xn.includes(i.kind)?f("E0203",`\`${i.text}\` declarations are planned and not supported yet`,this.posOf(i),i.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):f("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(i),Math.max(1,i.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let a=this.peek();throw f("E0202",`expected a newline after the declaration, found ${ge(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}this.skipSeparators()}return{imports:e,items:n}}parseImport(){let e=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let i=this.check("::")?"::":"/";this.advance();let a=this.expectIdent("a module name part after `::`");s+=i+a.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let r=null;return this.check("as")&&(this.advance(),r=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:r,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let a=this.parseType();if(s.push({name:i,type:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let t=this.peek();throw f("E0202",`expected \`,\` or a newline after the field, found ${ge(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseEnum(){let e=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let i=this.expectIdent("a variant name"),a=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:i,fields:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let t=this.peek();throw f("E0202",`expected \`,\` or a newline after the variant, found ${ge(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseFn(){let e=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let c=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let u=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:c,type:u,pos:c.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let c=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let u=this.parseType();if(i.push({name:c,type:u,pos:c.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let a=null;this.match("->")&&(this.skipNewlines(),a=this.parseType()),this.skipNewlines();let t=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:r,params:i,returnType:a,body:t,pos:this.posOf(e),endCol:t.endCol}}parseType(){let e=this.peek();if(e.kind==="("){let i=this.advance(),a=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let t=this.expect(")","`)` to close the tuple type");if(a.length<2)throw f("E0329","a tuple type needs at least two element types",this.posOf(i),1,"write `(Int, String)`; a single type in parentheses is just that type");return{name:"tuple",args:a,pos:this.posOf(i),endCol:t.endCol}}if(e.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let a=this.parseType();return{name:"fn",args:i,fnReturn:a,pos:this.posOf(e),endCol:e.endCol}}if(e.kind!=="ident")throw f("E0201",`expected a type, found ${ge(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[e.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let r=this.parseStmt();if(n.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let i=this.peek();throw f("E0202",`expected a newline or \`;\` after the statement, found ${ge(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw f("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw f("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.advance(),i={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let a={kind:"field",base:s,field:i,pos:this.posOf(e)},t=this.parseExpr();return{kind:"assign",target:a,value:t,pos:this.posOf(e)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let e=this.expect("for","`for`"),n=this.parseBindPattern("a loop variable or tuple pattern");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let i=this.parseBlock();return{kind:"for",pattern:n,iterable:r,body:i,pos:this.posOf(e),endCol:e.endCol}}parseBindPattern(e){if(this.peek().kind==="("){let r=this.advance(),i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseBindPattern("a binding name or nested tuple pattern")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let a=this.expect(")","`)` to close the tuple pattern");if(i.length<2)throw f("E0329","a tuple pattern needs at least two slots",this.posOf(r),1,"write `(a, b)`; use a plain name to bind one value");return{kind:"tuple",elems:i,pos:this.posOf(r)}}let s=this.expectIdent(e);return s.name==="_"?{kind:"wildcard",pos:s.pos}:{kind:"name",name:s,pos:s.pos}}parseLet(){let e=this.advance(),n=this.peek(),s=this.parseBindPattern("a variable name or tuple pattern"),r=null;this.match(":")&&(this.skipNewlines(),r=this.parseType());let i=s.kind==="name"?" "+s.name.name:" this pattern";this.expect("=",`\`=\` and a value after \`${e.text}${i}\``,`write \`${e.text}${i} = <value>\``);let a=this.parseExpr();return{kind:e.kind==="var"?"var":"let",pattern:s,type:r,init:a,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,i=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=i,{kind:"if",cond:n,then:s,else:r,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,n)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,n)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(n.text,e,s,n)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(n.text,e,s,n)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(n.text,e,s,n)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(n.text,e,s,n)}return e}binary(e,n,s,r){return{kind:"binary",op:e,left:n,right:s,pos:n.pos,opPos:this.posOf(r)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:e.kind,operand:n,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let r=e,i=r.kind==="ident"?Zn[r.name]:void 0;i&&r.kind==="ident"?e={kind:"variant",enumName:i,enumPos:r.pos,variant:{name:r.name,pos:r.pos,endCol:r.endCol},args:n,pos:r.pos}:r.kind==="ident"?e={kind:"call",callee:r.name,args:n,pos:r.pos,calleePos:r.pos,calleeEndCol:r.endCol}:e={kind:"call",callee:"",calleeExpr:r,args:n,pos:r.pos,calleePos:r.pos};continue}if(this.check(".")){this.advance();let n;if(this.check("int")){let s=this.advance();n={name:s.text.replace(/_/g,""),pos:this.posOf(s),endCol:s.endCol}}else n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),e={kind:"method_call",base:e,method:n,args:s,pos:e.pos};continue}e={kind:"field",base:e,field:n,pos:e.pos};continue}if(this.check("?")){let n=this.advance();e={kind:"try",expr:e,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),n=e,s,r=Zn[e.name];if(this.check("::")||!r){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let a=this.expectIdent("a variant name"),t=[e.name,a.name];for(;this.check("::");)this.advance(),a=this.expectIdent("a variant name"),t.push(a.name);n=a,s={name:t.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol}}else s={name:r,pos:e.pos,endCol:e.endCol};let i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:i,pos:s.pos}}parseMatch(){let e=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let i=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let a=this.parseExpr();if(s.push({pattern:i,body:a,pos:i.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let t=this.peek();throw f("E0202",`expected \`,\` or a newline after the match arm, found ${ge(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(e),closeOffset:r.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,n,s){this.expect("{","`{` to start the struct literal");let r=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let a=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let t=this.parseExpr();if(r.push({name:a,value:t}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=i}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:n,fields:r,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,f("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let i;return this.check("if")?i=this.parseIfExpr():i=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:i,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw f("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw f("E0202",`an \`if\` expression branch holds one expression, found ${ge(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(e){let n=e.str??"",s=this.posOf(e),r=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let i=[],a="",t=0,c=()=>{a.length>0&&(i.push(a),a="")};for(;t<n.length;){let u=n[t];if(u==="\uE001"){a+="{",t+=1;continue}if(u==="\uE002"){a+="}",t+=1;continue}if(u==="{"){c();let h=t;t+=1;let d=1,g=null,b=!1;for(;t<n.length&&d>0;){let C=n[t];if(g!==null)b?b=!1:C==="\\"?b=!0:C===g&&(g=null);else if(C==='"'||C==="'")g=C;else if(C==="{")d+=1;else if(C==="}"&&(d-=1,d===0))break;t+=1}if(d!==0)throw f("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let v=n.slice(h+1,t);if(v.trim().length===0)throw f("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let L=Cs(e.line,e.col,v);i.push(L),t+=1;continue}if(u==="}"){a+="}",t+=1;continue}a+=u,t+=1}return c(),i.length===1&&typeof i[0]=="string"?{kind:"string",value:i[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:i,pos:s,endCol:e.endCol}}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let n=e.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw f("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw f("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let n=Number(e.text.replace(/_/g,""));if(!Number.isFinite(n))throw f("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:n,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let n=[e];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw f("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(c=>c.text),r=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),r,n[n.length-1].endCol);let i=this.check("("),a=i?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:r,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:a,called:i,pos:r};let t=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:r,variant:{name:t.text,pos:this.posOf(t),endCol:t.endCol},args:a,called:i,pos:r}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):e.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(e),variant:{name:"None",pos:this.posOf(e),endCol:e.endCol},args:[],pos:this.posOf(e)}:{kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(e)}}case"fn":{let n=this.advance();this.expect("(","`(` after `fn` in an anonymous function");let s=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let a=this.expectIdent("a parameter name");this.expect(":","`:` and a parameter type","write a parameter as `x: Int`"),this.skipNewlines();let t=this.parseType();if(s.push({name:a,type:t,pos:a.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the anonymous function parameters");let r=null;this.skipNewlines(),this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let i=this.parseBlock();return{kind:"fn_expr",params:s,returnType:r,body:i,pos:this.posOf(n),endCol:n.endCol}}case"(":{let n=this.advance(),s=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let r=this.parseExpr();if(this.skipNewlines(),this.check(",")){let i=[r];for(;this.match(",")&&(this.skipNewlines(),!this.check(")"));)i.push(this.parseExpr()),this.skipNewlines();let a=this.expect(")","`)` to close the tuple");return{kind:"tuple",elems:i,pos:this.posOf(n),endCol:a.endCol}}return this.expect(")","`)` to close the expression"),r}finally{this.noStructLit=s}}default:throw f("E0202",`expected an expression, found ${ge(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function Gt(p,e){return new Vt(p,e).parseProgram()}function Cs(p,e,n){let s=new Vt("<interpolation>",n);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let i=s.peek();throw f("E0202",`unexpected ${ge(i.kind,i.text)} in an interpolated expression`,{file:"<interpolation>",line:p,col:e,offset:0},Math.max(1,i.text.length))}return r}var Qn=rt(it(zn("file:///velith/compiler/src/modules.ts")),"../../stdlib"),Yn=new Set(["tensor","nn","json","json_file","text"]);function Ps(p){return p.startsWith("std::")?p.slice(5):p.startsWith("std/")?p.slice(4):p}function Rs(p){let e=Math.max(p.lastIndexOf("::"),p.lastIndexOf("/"));return e>=0?p.slice(e+(p[e]===":"?2:1)):p}function Ms(p,e){return p==="."||p===""||p==="/"?e:`${p.replace(/\/+$/,"")}/${e}`}var Xt=class{constructor(e={}){$(this,"cache",new Map);$(this,"loading",new Map);$(this,"stack",[]);$(this,"completed",[]);$(this,"counter",0);$(this,"rootPath","");$(this,"builtinWeb",null);$(this,"builtinIo",null);$(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let n=this.options.files;if(n){let s=n.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:$t(e)}stdlibNameForPath(e){let n=at(e);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?it(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:it(e)!==Qn?null:Yn.has(s)?s:null}loadRoot(e,n){let s=this.virtual?e:rt(e);this.rootPath=s;let r=Gt(e,n);this.loadModule(r,s,e,!0);let i=[];for(let a of this.completed)i.push(...a.items);return{imports:[],items:i}}loadModule(e,n,s,r){let i=this.cache.get(n);if(i)return i;this.loading.has(n)&&this.cycleError(e,n);let a=this.stdlibNameForPath(n),t=r?"":a!==null?`__std_${a}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let c=new Map;for(let b of e.imports){let v=b.module.name,L=b.alias?b.alias.name:Rs(v);if(c.has(L))throw f("E0406",`module alias \`${L}\` is imported more than once`,b.alias?b.alias.pos:b.module.pos,L.length,"give each import a different alias");let C=J=>{c.set(L,{alias:L,pos:b.pos,module:J}),v!==L&&!c.has(v)&&c.set(v,{alias:v,pos:b.pos,module:J})};if(v==="web"){C(this.webModule());continue}if(Ln(v)!==null){C(this.ioModule());continue}let B=Ps(v),U=this.virtual?Ms(it(n),`${v}.vel`):rt(it(n),`${v}.vel`);if(!this.fileExists(U)){let J=this.options.packages?.get(v)??this.options.packages?.get(v.replace(/_/g,"-"));if(J&&!this.virtual&&this.fileExists(J.entry))U=J.entry;else{let Z=!1;if(!this.virtual)for(let F of this.options.searchDirs??[]){let z=rt(F,`${v}.vel`);if($t(z)){U=z,Z=!0;break}}if(!Z)if(this.virtual)this.options.stdlib?.has(B)&&(U=`stdlib/${B}.vel`);else{let F=rt(Qn,`${B}.vel`);Yn.has(B)&&$t(F)&&(U=F)}}}let y=this.loading.get(U);if(y!==void 0){let J=[...this.stack.slice(y),U].map(Z=>at(Z)).join(" -> ");throw f("E0406",`circular import: ${J}`,b.module.pos,v.length,"remove one import from the cycle")}if(!this.fileExists(U)){let J=this.options.packages&&this.options.packages.size>0?`looked next to \`${at(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${at(s)}\` and in stdlib/`;throw f("E0406",`cannot find module file \`${v}.vel\``,b.module.pos,v.length,`${J}; create the file or fix the import name`)}let T;try{T=this.virtual?this.virtualSource(U)??"":Dn(U,"utf8")}catch{throw f("E0406",`cannot read module file \`${U}\``,b.module.pos,v.length)}let I=Gt(U,T),P=this.loadModule(I,U,U,!1);C(P)}let u=new Map;for(let b of e.items){if(b.kind==="fn"&&b.receiver)continue;let v=b.name.name;if(u.has(v))continue;let L=t+v;u.set(v,{canonical:L,kind:b.kind,arity:b.kind==="fn"?b.params.length:void 0})}let h={path:n,prefix:t,isRoot:r,own:u,imports:c,localFns:new Set},d=[];for(let b of e.items)if(b.kind==="fn")b.receiver||(b.name.name=h.own.get(b.name.name)?.canonical??b.name.name),this.rewriteFn(b,h),d.push(b);else if(b.kind==="struct"){b.name.name=h.own.get(b.name.name)?.canonical??b.name.name;for(let v of b.fields)v.type=this.rewriteType(v.type,h);d.push(b)}else{b.name.name=h.own.get(b.name.name)?.canonical??b.name.name;for(let v of b.variants)v.fields=v.fields.map(L=>this.rewriteType(L,h));d.push(b)}let g={path:n,prefix:t,exports:u,items:d};return this.cache.set(n,g),this.loading.delete(n),this.stack.pop(),this.completed.push(g),g}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(Ce))e.set(n,{canonical:Vn(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let e=new Map;for(let n of Object.keys(et))e.set(n,{canonical:In(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:e,items:[]},this.builtinIo}cycleError(e,n){let s=this.loading.get(n)??0,r=[...this.stack.slice(s),n].map(a=>at(a)).join(" -> "),i=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw f("E0406",`circular import: ${r}`,i,1,"remove one import from the cycle")}resolveModuleExport(e,n,s,r){let i=e.imports.get(n);if(!i)throw f("E0406",`unknown module alias \`${n}\``,r,n.length,"add `import name` at the top of the file");let a=i.module.exports.get(s);if(!a)throw f("E0406",`module \`${n}\` has no export \`${s}\``,r,n.length,"all top-level functions, structs and enums in that file are exported");return a}resolveEnumName(e,n,s){if(e.includes("::")){let r=e.split("::"),i=r[0],a=r.slice(1).join("::"),t=this.resolveModuleExport(s,i,a,n);if(t.kind!=="enum")throw f("E0406",`module \`${i}\` export \`${a}\` is not an enum`,n,i.length);return t.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,n){if(e.name==="fn")return{...e,args:e.args.map(r=>this.rewriteType(r,n)),fnReturn:e.fnReturn?this.rewriteType(e.fnReturn,n):e.fnReturn};let s=e.name;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),t=this.resolveModuleExport(n,i,a,e.pos);if(t.kind==="fn")throw f("E0406",`module \`${i}\` export \`${a}\` is a function, not a type`,e.pos,i.length);s=t.canonical}else if(n.own.has(s)){let r=n.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of n.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(r=>this.rewriteType(r,n))}}collectLocalFns(e){let n=new Set,s=i=>{for(let a of i.stmts)a.kind==="nested_fn"?(n.add(a.decl.name.name),s(a.decl.body)):r(a)},r=i=>{i.kind==="if"?(s(i.then),i.else&&("stmts"in i.else?s(i.else):r(i.else))):(i.kind==="while"||i.kind==="for")&&s(i.body)};return s(e.body),n}rewriteFn(e,n){let s=this.collectLocalFns(e),r=n.localFns;n.localFns=s,e.receiver&&(e.receiver.type=this.rewriteType(e.receiver.type,n));for(let i of e.params)i.type=this.rewriteType(i.type,n);e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),n.localFns=r}rewriteBlock(e,n){for(let s of e.stmts)this.rewriteStmt(s,n)}rewriteStmt(e,n){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,n)),e.init=this.rewriteExpr(e.init,n);return;case"assign":e.target=this.rewriteExpr(e.target,n),e.value=this.rewriteExpr(e.value,n);return;case"if":this.rewriteIf(e,n);return;case"while":e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.body,n);return;case"for":e.iterable=this.rewriteExpr(e.iterable,n),this.rewriteBlock(e.body,n);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,n);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,n)),this.rewriteBlock(e.decl.body,n);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,n));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,n);return}}rewriteIf(e,n){e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.then,n),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,n):this.rewriteIf(e.else,n))}rewritePattern(e,n){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,n)}rewriteExpr(e,n){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(e.calleeExpr)return e.calleeExpr=this.rewriteExpr(e.calleeExpr,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;if(!n.localFns.has(e.callee)){let s=n.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,n)),e}case"method_call":return e.base=this.rewriteExpr(e.base,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;case"unary":return e.operand=this.rewriteExpr(e.operand,n),e;case"binary":return e.left=this.rewriteExpr(e.left,n),e.right=this.rewriteExpr(e.right,n),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),t=this.resolveModuleExport(n,i,a,e.namePos);if(t.kind!=="struct")throw f("E0406",`module \`${i}\` export \`${a}\` is not a struct`,e.namePos,i.length);s=t.canonical}else{let r=n.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return e.structName=s,e.fields=e.fields.map(r=>({...r,value:this.rewriteExpr(r.value,n)})),e}case"field":return e.base=this.rewriteExpr(e.base,n),e;case"variant":{let s=e.enumName;if(n.imports.has(s)){let r=this.resolveModuleExport(n,s,e.variant.name,e.enumPos);if(r.kind!=="fn")throw f("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return e.called===!0||e.args.length>0||r.arity===void 0||r.arity===0?{kind:"call",callee:r.canonical,args:e.args.map(a=>this.rewriteExpr(a,n)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}:{kind:"ident",name:r.canonical,pos:e.pos,endCol:e.variant.endCol}}return e.enumName=this.resolveEnumName(s,e.enumPos,n),e.args=e.args.map(r=>this.rewriteExpr(r,n)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,n);for(let s of e.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"index":return e.base=this.rewriteExpr(e.base,n),e.index=this.rewriteExpr(e.index,n),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,n),e.thenExpr=this.rewriteExpr(e.thenExpr,n),e.elseExpr=this.rewriteExpr(e.elseExpr,n),e;case"tuple":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"fn_expr":for(let s of e.params)s.type=this.rewriteType(s.type,n);return e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),e;case"try":return e.expr=this.rewriteExpr(e.expr,n),e}}};function es(p,e,n={}){return new Xt(n).loadRoot(p,e)}var ts=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var Zt={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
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
`};var Os=ts,As=new Map(Object.entries(Zt));function Us(p,e){return p.startsWith("stdlib/")&&p.endsWith(".vel")?Zt[p.slice(7,-4)]??"":e.get(p)??""}function js(p,e,n){if(p instanceof Ge){let i=p.diag,a=_n(i,Us(i.pos.file,n));return{ok:!1,diagnostics:[{code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,text:a}],code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,error:a}}let s=p instanceof Error?p.message:String(p),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:r}],code:"E0400",file:e,line:1,col:1,message:s,error:r}}function ns(p,e){let n=new Map;for(let r of p)n.set(r.name,r.source);let s=n.get(e);if(s===void 0){let r=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:e,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=es(e,s,{files:n,stdlib:As}),i=Pn(r),a=Wn(i);return{ok:!0,wasm:Jn(a)}}catch(r){return js(r,e,n)}}function Js(p){return ns([{name:"playground.vel",source:p}],"playground.vel")}return ys(Hs);})();
