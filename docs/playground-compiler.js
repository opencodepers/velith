"use strict";var VelithPlayground=(()=>{var Ie=Object.defineProperty;var vs=Object.getOwnPropertyDescriptor;var Ts=Object.getOwnPropertyNames;var Es=Object.prototype.hasOwnProperty;var Is=(c,t,n)=>t in c?Ie(c,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):c[t]=n;var Ss=(c,t)=>{for(var n in t)Ie(c,n,{get:t[n],enumerable:!0})},Ls=(c,t,n,s)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of Ts(t))!Es.call(c,r)&&r!==n&&Ie(c,r,{get:()=>t[r],enumerable:!(s=vs(t,r))||s.enumerable});return c};var $s=c=>Ls(Ie({},"__esModule",{value:!0}),c);var N=(c,t,n)=>Is(c,typeof t!="symbol"?t+"":t,n);var tr={};Ss(tr,{PRESETS:()=>Gs,compile:()=>Ys,compileProject:()=>ds});var Yt=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);N(this,"diag");this.name="CompileError",this.diag=n}};function f(c,t,n,s,r){return new Yt({code:c,message:t,pos:n,length:s,help:r})}function Fn(c,t){let s=t.split(`
`)[c.pos.line-1]??"",r=String(c.pos.line),i=" ".repeat(r.length),a=s.replace(/\t/g," "),p=Math.max(1,c.pos.col),e=Math.max(1,c.length??1),d="^".repeat(Math.max(1,Math.min(e,a.length-p+1||e))),h=[];return h.push(`error[${c.code}]: ${c.message}`),h.push(`${i}--> ${c.pos.file}:${c.pos.line}:${p}`),h.push(`${i} |`),h.push(`${r} | ${a}`),h.push(`${i} | ${" ".repeat(p-1)}${d}`),c.help&&h.push(`${i} = help: ${c.help}`),h.join(`
`)}var te="__std_tensor__";var Fs=`${te}Tensor`;function Vn(c){return c===Fs}var R={kind:"Int"},q={kind:"Float"},D={kind:"Bool"},j={kind:"String"},et={kind:"Unit"},Jt={kind:"Node"},Se={kind:"Error"},Nn=1;function z(){return{kind:"Var",id:Nn++,instance:null}}function Bn(){Nn=1}function Ke(c){return{kind:"Struct",name:c}}function lt(c,t=[]){return{kind:"Enum",name:c,args:t}}function pt(c){return{kind:"List",elem:c}}function ee(c,t){return{kind:"Map",key:c,value:t}}function ne(c){return{kind:"Set",elem:c}}function se(c){return{kind:"Tuple",elems:c}}function fe(c,t){return{kind:"Param",name:c,index:t}}function L(c){if(c.kind==="Var"&&c.instance){let t=L(c.instance);return c.instance=t,t}return c}function st(c){let t=L(c);switch(t.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return t;case"Enum":return lt(t.name,t.args.map(st));case"List":return pt(st(t.elem));case"Map":return ee(st(t.key),st(t.value));case"Set":return ne(st(t.elem));case"Tuple":return se(t.elems.map(st));case"Fn":return{kind:"Fn",params:t.params.map(st),ret:st(t.ret)}}}function Pn(c){switch(c){case"Int":return R;case"Float":return q;case"Bool":return D;case"String":return j;case"Unit":return et;case"Node":return Jt}}function b(c){switch(c.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return c.name;case"Enum":return c.args.length===0?c.name:`${c.name}<${c.args.map(b).join(", ")}>`;case"Param":return c.name;case"List":return`List<${b(c.elem)}>`;case"Map":return`Map<${b(c.key)}, ${b(c.value)}>`;case"Set":return`Set<${b(c.elem)}>`;case"Tuple":return`(${c.elems.map(b).join(", ")})`;case"Fn":return`fn(${c.params.map(b).join(", ")}) -> ${b(c.ret)}`}}function Y(c,t){let n=L(c);switch(n.kind){case"Param":{let s=t.get(n.name);return s?st(s):n}case"List":return pt(Y(n.elem,t));case"Map":return ee(Y(n.key,t),Y(n.value,t));case"Set":return ne(Y(n.elem,t));case"Tuple":return se(n.elems.map(s=>Y(s,t)));case"Enum":return lt(n.name,n.args.map(s=>Y(s,t)));case"Fn":return{kind:"Fn",params:n.params.map(s=>Y(s,t)),ret:Y(n.ret,t)};default:return n}}var re={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},ar=Object.keys(re);function Mn(c){return`__io__${c}`}function Cn(c){if(!c.startsWith("__io__"))return null;let t=c.slice(6);return Object.prototype.hasOwnProperty.call(re,t)?t:null}function Rn(c){return c==="io"||c==="std::io"||c==="std/io"?"io":null}var ie={sqrt:{params:["Float"],ret:"Float"},pow:{params:["Float","Float"],ret:"Float"},exp:{params:["Float"],ret:"Float"},log:{params:["Float"],ret:"Float"},log10:{params:["Float"],ret:"Float"},sin:{params:["Float"],ret:"Float"},cos:{params:["Float"],ret:"Float"},tan:{params:["Float"],ret:"Float"},floor:{params:["Float"],ret:"Float"},ceil:{params:["Float"],ret:"Float"},round:{params:["Float"],ret:"Float"},trunc:{params:["Float"],ret:"Float"},min:{params:["Numeric","Numeric"],ret:"Numeric"},max:{params:["Numeric","Numeric"],ret:"Numeric"},clamp:{params:["Numeric","Numeric","Numeric"],ret:"Numeric"},abs:{params:["Numeric"],ret:"Numeric"},sign:{params:["Numeric"],ret:"Numeric"},hypot:{params:["Float","Float"],ret:"Float"}},me={PI:Math.PI,E:Math.E},lr=Object.keys(ie);function De(c){return`__math__${c}`}function On(c){if(!c.startsWith("__math__"))return null;let t=c.slice(8);return Object.prototype.hasOwnProperty.call(ie,t)||Object.prototype.hasOwnProperty.call(me,t)?t:null}function An(c){return c==="math"||c==="std::math"||c==="std/math"?"math":null}var Bt={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"},event_key:{params:[],ret:"String"},event_shift:{params:[],ret:"Bool"},event_ctrl:{params:[],ret:"Bool"},event_alt:{params:[],ret:"Bool"},prevent_default:{params:[],ret:"Unit"},focus:{params:["Node"],ret:"Unit"},select:{params:["Node"],ret:"Unit"},copy_text:{params:["String"],ret:"Bool"},download:{params:["String","String"],ret:"Bool"},paste_text:{params:["String"],ret:"Unit"},event_x:{params:[],ret:"Int"},event_y:{params:[],ret:"Int"},capture:{params:["Node"],ret:"Unit"},element_at:{params:["Int","Int"],ret:"Node"}},ze=["fetch","set_timeout","set_interval","clear_timeout","clear_interval","paste_text"],Un=Object.keys(Bt);function jn(c){return`__web__${c}`}function ae(c){return`web_${c}`}function Jn(c){if(!c.startsWith("__web__"))return null;let t=c.slice(7);return Object.prototype.hasOwnProperty.call(Bt,t)?t:null}var Le={file:"<builtin>",line:0,col:0,offset:0},ge=new Set(["__time__now_ms","__time__now_secs","__time__sleep_ms","print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),Hn=new Set(["Int","Float","Bool","String"]),Ge=new Set(["Int","Float","Bool","String","Unit"]);function Kn(c,t={}){return new Ze(c,t).run()}var Ze=class{constructor(t,n={}){N(this,"program");N(this,"signatures",new Map);N(this,"structs",new Map);N(this,"enums",new Map);N(this,"typeNames",new Map);N(this,"exprTypes",new Map);N(this,"floatLits",new Set);N(this,"constraints",[]);N(this,"scopes",[]);N(this,"captureScopes",null);N(this,"fnScopes",[]);N(this,"blockFns",new WeakMap);N(this,"methods",new Map);N(this,"callTargets",new Map);N(this,"methodCalls",new Map);N(this,"fnRefs",new Map);N(this,"valueCalls",new Map);N(this,"exprOwners",new Map);N(this,"webCalls",new Map);N(this,"ioCalls",new Map);N(this,"mathCalls",new Map);N(this,"tensorShapes",new Map);N(this,"tensorBinary",new Map);N(this,"lambdaSigs",new Map);N(this,"methodRefs",new Map);N(this,"genericRefs",new Map);N(this,"callTypeArgs",new Map);N(this,"boxedLocals",new Map);N(this,"builtinValues",new Map);N(this,"fieldCalls",new Map);N(this,"collectingSignatures",!0);N(this,"pendingKeyChecks",[]);N(this,"lambdaCount",0);N(this,"ctx",null);N(this,"allowNoMain");this.program=t,this.allowNoMain=n.allowNoMain===!0}run(){Bn(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[fe("T",0)],pos:Le},{name:"Err",fields:[fe("E",1)],pos:Le}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[fe("T",0)],pos:Le},{name:"None",fields:[],pos:Le}]});for(let t of this.program.items){if(t.kind!=="struct"&&t.kind!=="enum")continue;let n=t.name.name,s=t.kind;if(Ge.has(n)||n==="List"||n==="Result"||n==="Option"||n==="Map"||n==="Set")throw f(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,t.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw f(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,t.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let t of this.program.items)if(t.kind==="struct"){if(t.fields.length===0)throw f("E0320",`struct \`${t.name.name}\` needs at least one field`,t.name.pos,t.name.name.length,"add fields, for example `x: Float`");let n={name:t.name.name,fields:[]};for(let s of t.fields){if(n.fields.some(r=>r.name===s.name.name))throw f("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${t.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(t.kind==="enum"){if(t.variants.length===0)throw f("E0321",`enum \`${t.name.name}\` needs at least one variant`,t.name.pos,t.name.name.length,"add variants, for example `None`");let n={name:t.name.name,variants:[]};for(let s of t.variants){if(n.variants.some(r=>r.name===s.name.name))throw f("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${t.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t;if(n.receiver){let r=n.name.name,i=L(this.resolveTypeExpr(n.receiver.type,[]));if(i.kind!=="Struct")throw f("E0320",`method receiver must be a struct, found \`${b(i)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw f("E0323",`method \`${i.name}.${r}\` cannot declare type parameters`,n.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let a=`${i.name}$${r}`;if(this.signatures.has(a)||this.methods.get(i.name)?.has(r))throw f("E0311",`method \`${r}\` is declared more than once on struct \`${i.name}\``,n.name.pos,r.length,"method names must be unique on a struct");n.name.name=a;let p=this.registerSignature(n,a,n.receiver),e=this.methods.get(i.name);e||(e=new Map,this.methods.set(i.name,e)),e.set(r,p);continue}let s=n.name.name;if(this.signatures.has(s))throw f("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(ge.has(s))throw f("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let t of this.program.items)t.kind==="fn"&&this.collectNested(t.body,t.name.name);this.collectingSignatures=!1,this.checkPendingKeyTypes();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let t of this.signatures.values())if(!t.declaredReturn){let n=L(t.returnType);n.kind==="Var"&&(n.instance=et)}for(let t of this.constraints)this.checkConstraint(t);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,mathCalls:this.mathCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary,lambdaSigs:this.lambdaSigs,methodRefs:this.methodRefs,genericRefs:this.genericRefs,callTypeArgs:this.callTypeArgs,boxedLocals:this.boxedLocals,builtinValues:this.builtinValues,fieldCalls:this.fieldCalls,methods:this.methods}}registerSignature(t,n,s){let r=[];for(let h of t.typeParams){if(r.includes(h.name))throw f("E0323",`type parameter \`${h.name}\` is declared more than once`,h.pos,h.name.length);if(Ge.has(h.name)||h.name==="List"||h.name==="Map"||h.name==="Set"||this.typeNames.has(h.name))throw f("E0323",`type parameter \`${h.name}\` has the same name as a type`,h.pos,h.name.length,"use a name like `T`");r.push(h.name)}let i=[],a=[];if(s){let h=this.resolveTypeExpr(s.type,r);i.push(h),a.push(s.name.name)}for(let h of t.params){if(a.includes(h.name.name))throw f("E0315",`parameter \`${h.name.name}\` is declared more than once`,h.name.pos,h.name.name.length,"give each parameter a different name");let u=this.resolveTypeExpr(h.type,r);if(u.kind==="Unit")throw f("E0301",`parameter \`${h.name.name}\` cannot have type \`Unit\``,h.type.pos,4,'Unit means "no value"; remove the parameter');i.push(u),a.push(h.name.name)}let p=t.returnType!==null,e=t.returnType?this.resolveTypeExpr(t.returnType,r):z(),d={name:n,typeParams:r,params:i,paramNames:a,returnType:e,declaredReturn:p,decl:t,nested:!1,captures:[],localNames:new Set(a)};return this.signatures.set(n,d),d}collectNested(t,n){let s=new Map;for(let r of t.stmts){if(r.kind!=="nested_fn")continue;let i=r.decl;if(i.receiver)throw f("E0320","a method must be declared at the top level",i.receiver.pos,i.receiver.name.name.length,"move the method out of the block, next to the struct");let a=i.name.name;if(s.has(a))throw f("E0311",`function \`${a}\` is declared more than once in this block`,i.name.pos,a.length,"nested function names must be unique in a block");let p=`${n}$${a}`,e=2;for(;this.signatures.has(p);)p=`${n}$${a}$${e}`,e+=1;if(ge.has(a))throw f("E0316",`\`${a}\` is a built-in function and cannot be redefined`,i.name.pos,a.length,"choose another function name");i.name.name=p;let d=this.registerSignature(i,p,null);d.nested=!0,s.set(a,d)}this.blockFns.set(t,s);for(let r of t.stmts)this.collectNestedInStmt(r,n)}collectNestedInStmt(t,n){t.kind==="nested_fn"?this.collectNested(t.decl.body,t.decl.name.name):t.kind==="if"?(this.collectNested(t.then,n),t.else&&("stmts"in t.else?this.collectNested(t.else,n):this.collectNestedInStmt(t.else,n))):t.kind==="while"?this.collectNested(t.body,n):t.kind==="for"&&this.collectNested(t.body,n)}resolveTypeExpr(t,n){let s=t.name;if(s==="fn"){if(!t.fnReturn)throw f("E0323","function type needs a return type",t.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:t.args.map(a=>this.resolveTypeExpr(a,n)),ret:this.resolveTypeExpr(t.fnReturn,n)}}if(s==="tuple"){if(t.args.length<2)throw f("E0329","a tuple type needs at least two element types",t.pos,1,"write `(Int, String)`");let a=t.args.map(p=>this.resolveTypeExpr(p,n));for(let p=0;p<a.length;p++)if(L(a[p]).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",t.args[p].pos,4,'Unit means "no value"; remove the element');return se(a)}if(s==="__web__Node"){if(t.args.length>0)throw f("E0323","type `Node` does not take type arguments",t.pos,4);return Jt}let r=n.indexOf(s);if(r>=0){if(t.args.length>0)throw f("E0323",`type parameter \`${s}\` does not take type arguments`,t.pos,s.length);return fe(s,r)}if(Ge.has(s)){if(t.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);return Pn(s)}if(s==="List"){if(t.args.length!==1)throw f("E0323","`List` needs one type argument",t.pos,4,"write `List<Int>`, `List<String>` and so on");return pt(this.resolveTypeExpr(t.args[0],n))}if(s==="Result"||s==="Option"){let a=s==="Result"?2:1;if(t.args.length!==a)throw f("E0323",`\`${s}\` needs ${a} type argument${a===1?"":"s"}`,t.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return lt(s,t.args.map(p=>this.resolveTypeExpr(p,n)))}if(s==="Map"){if(t.args.length!==2)throw f("E0323","`Map` needs two type arguments",t.pos,3,"write `Map<String, Int>`");let a=this.resolveTypeExpr(t.args[0],n),p=this.resolveTypeExpr(t.args[1],n);return this.validateKeyType(a,t.args[0].pos,"Map"),ee(a,p)}if(s==="Set"){if(t.args.length!==1)throw f("E0323","`Set` needs one type argument",t.pos,3,"write `Set<String>`");let a=this.resolveTypeExpr(t.args[0],n);return this.validateKeyType(a,t.args[0].pos,"Set"),ne(a)}if(t.args.length>0)throw f("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);let i=this.typeNames.get(s);if(i==="struct")return Ke(s);if(i==="enum")return lt(s);throw f("E0314",`unknown type \`${s}\``,t.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, Map<K, V>, Set<T>, tuples `(T1, T2)`, fn(T) -> R, and the structs and enums declared in this file")}validateKeyType(t,n,s){let r=L(t);if(!(r.kind==="Error"||r.kind==="Var"||r.kind==="IntLit"||r.kind==="Param")&&!(r.kind==="Int"||r.kind==="Float"||r.kind==="String")){if(r.kind==="Struct"){if(this.collectingSignatures){this.pendingKeyChecks.push({t,pos:n,owner:s});return}this.validateStructKey(r.name,n,s);return}throw f("E0328",`${s} keys must be \`String\`, \`Int\` or \`Float\`, found \`${b(r)}\``,n,s.length,"use a `String`, `Int` or `Float` key type")}}checkPendingKeyTypes(){let t=this.pendingKeyChecks;this.pendingKeyChecks=[];for(let n of t)this.validateKeyType(n.t,n.pos,n.owner)}validateStructKey(t,n,s){let r=this.methods.get(t),i=s==="Map"?"a Map key":"a Set element",a=`declare \`fn (k: ${t}) hash() -> Int\` and \`fn (k: ${t}) eq(other: ${t}) -> Bool\``,p=`${s} keys must be \`String\`, \`Int\`, \`Float\` or a struct with \`hash\` and \`eq\`, found \`${t}\` (${i})`,e=r?.get("hash");if(!e)throw f("E0328",`${p}: missing method \`hash\``,n,t.length,a);if(e.params.length!==1||L(e.returnType).kind!=="Int")throw f("E0328",`${p}: method \`hash\` must have signature \`fn (k: ${t}) hash() -> Int\``,n,t.length,a);let d=r?.get("eq");if(!d)throw f("E0328",`${p}: missing method \`eq\``,n,t.length,a);let h=d.params.length===2?L(d.params[1]):null;if(d.params.length!==2||h?.kind!=="Struct"||h.name!==t||L(d.returnType).kind!=="Bool")throw f("E0328",`${p}: method \`eq\` must have signature \`fn (k: ${t}) eq(other: ${t}) -> Bool\``,n,t.length,a)}checkTypeCycles(){let t=new Map,n=r=>{let i=this.structs.get(r);if(i)return i.fields.map(p=>({type:p.type,pos:p.pos}));let a=this.enums.get(r);if(a){let p=[];for(let e of a.variants)for(let d of e.fields)p.push({type:d,pos:e.pos});return p}return[]},s=(r,i)=>{t.set(r,1);for(let a of n(r)){let p=L(a.type);if(p.kind==="Struct"||p.kind==="Enum"){let e=p.name,d=t.get(e);if(d===1)throw f("E0320",`type \`${e}\` contains itself by value`,i??a.pos,e.length,`use \`List<${e}>\` to make a recursive type`);d===void 0&&s(e,i??a.pos)}}t.set(r,2)};for(let r of this.typeNames.keys())t.get(r)===void 0&&s(r)}lookupField(t,n){let s=this.structs.get(t);if(!s)return null;let r=s.fields.find(i=>i.name===n);return r?r.type:null}fieldNames(t){let n=this.structs.get(t);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(t){let n=this.enums.get(t);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s)return s}return null}bind(t,n){this.ctx&&(n.owner=this.ctx.sig),this.scopes[this.scopes.length-1].set(t,n),this.ctx&&this.ctx.sig.localNames.add(t)}lookupCapture(t){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(t);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(i=>i.name===t)&&r.captures.push({name:t,type:s.type,binding:s}),s}}return null}propagateCaptures(){let t=!0;for(;t;){t=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of n){let i=this.exprOwners.get(s);if(!(!i||!i.nested||i===r))for(let a of r.captures){if(i.localNames.has(a.name))continue;let p=i.captures.find(e=>e.name===a.name);if(p){a.mutable&&!p.mutable&&(p.mutable=!0,p.binding=a.binding,t=!0);continue}i.captures.push({...a}),t=!0}}}for(t=!0;t;){t=!1;for(let n of this.signatures.values())for(let s of n.captures)if(s.binding?.boxed&&!s.boxed&&(s.boxed=!0,t=!0),s.binding?.boxed&&s.binding.owner){let r=this.boxedLocals.get(s.binding.owner);r||(r=new Set,this.boxedLocals.set(s.binding.owner,r)),r.has(s.name)||(r.add(s.name),t=!0)}}}unify(t,n,s,r,i){let a=L(t),p=L(n);if(a===p)return a;if(a.kind==="Error"||p.kind==="Error")return Se;if(a.kind==="Var")return a.instance=p,p;if(p.kind==="Var")return p.instance=a,a;if((a.kind==="Int"||a.kind==="IntLit")&&(p.kind==="Int"||p.kind==="IntLit"))return R;if(a.kind==="Float"&&p.kind==="IntLit")return this.floatLits.add(p.expr),q;if(a.kind==="IntLit"&&p.kind==="Float")return this.floatLits.add(a.expr),q;if(a.kind==="Struct"&&p.kind==="Struct"&&a.name===p.name)return a;if(a.kind==="Enum"&&p.kind==="Enum"&&a.name===p.name){if(a.args.length===0)return a;if(a.args.length!==p.args.length)throw f("E0301",`type mismatch: expected \`${b(a)}\`, found \`${b(p)}\``,s,i,r);let e=a.args.map((d,h)=>this.unify(d,p.args[h],s,r,i));return lt(a.name,e)}if(a.kind==="Param"&&p.kind==="Param"&&a.name===p.name&&a.index===p.index)return a;if(a.kind==="List"&&p.kind==="List"){let e=this.unify(a.elem,p.elem,s,r,i);return pt(e)}if(a.kind==="Map"&&p.kind==="Map"){let e=this.unify(a.key,p.key,s,r,i),d=this.unify(a.value,p.value,s,r,i);return ee(e,d)}if(a.kind==="Set"&&p.kind==="Set"){let e=this.unify(a.elem,p.elem,s,r,i);return ne(e)}if(a.kind==="Tuple"&&p.kind==="Tuple"){if(a.elems.length!==p.elems.length)throw f("E0301",`type mismatch: expected \`${b(a)}\`, found \`${b(p)}\``,s,i,r);let e=a.elems.map((d,h)=>this.unify(d,p.elems[h],s,r,i));return se(e)}if(a.kind==="Fn"&&p.kind==="Fn"&&a.params.length===p.params.length){for(let e=0;e<a.params.length;e++)this.unify(a.params[e],p.params[e],s,r,i);return this.unify(a.ret,p.ret,s,r,i),a}throw f("E0301",`type mismatch: expected \`${b(a)}\`, found \`${b(p)}\``,s,i,r)}checkBlock(t){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(t)??new Map);for(let n of t.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(t,n){let s=this.lookupCapture(t);if(!s)return null;if(!s.mutable)throw f("E0318",`captured variable \`${t}\` is read-only inside a nested function`,n,t.length,`declare \`var ${t}\` in the outer function to change it from a closure`);let i=this.ctx.sig.captures.find(a=>a.name===t);if(i&&(i.mutable=!0,i.binding=s),s.boxed||(s.boxed=!0),s.owner){let a=this.boxedLocals.get(s.owner);a||(a=new Set,this.boxedLocals.set(s.owner,a)),a.add(t)}return s}checkNoBuiltinName(t,n,s){if(ge.has(t))throw f("E0316",`\`${t}\` is a built-in function and cannot be used as ${s}`,n,t.length,"choose another name")}bindPattern(t,n,s,r,i="a variable name"){if(t.kind==="wildcard")return;if(t.kind==="name"){let p=t.name.name;if(this.checkNoBuiltinName(p,t.name.pos,i),r.has(p))throw f("E0315",`binding \`${p}\` is given more than once`,t.name.pos,p.length,"give each tuple slot a different name");r.add(p),this.bind(p,{type:n,mutable:s});return}let a=L(n);if(a.kind==="Error"){for(let p of t.elems)this.bindPattern(p,Se,s,r,i);return}if(a.kind==="Var")throw f("E0329","cannot destructure a value whose type is not known yet",t.pos,1,"add a type annotation, for example `let (a, b): (Int, String) = value`");if(a.kind==="Param")throw f("E0329",`cannot destructure the type parameter \`${a.name}\` with a tuple pattern`,t.pos,1,"a generic function body cannot destructure a type parameter");if(a.kind!=="Tuple")throw f("E0329",`cannot destructure \`${b(a)}\` with a tuple pattern`,t.pos,1,"a tuple pattern needs a tuple value; bind it with a plain name instead");if(a.elems.length!==t.elems.length)throw f("E0329",`tuple pattern has ${t.elems.length} slot${t.elems.length===1?"":"s"}, but \`${b(a)}\` has ${a.elems.length}`,t.pos,1,`write a pattern with ${a.elems.length} slot${a.elems.length===1?"":"s"}, using \`_\` to ignore a slot`);for(let p=0;p<t.elems.length;p++)this.bindPattern(t.elems[p],a.elems[p],s,r,i)}checkStmt(t){switch(t.kind){case"let":case"var":{let n=t.pattern,s=n.kind==="name"?n.name:null;s&&this.checkNoBuiltinName(s.name,s.pos,"a variable name");let r=t.type?this.resolveTypeExpr(t.type,this.ctx.sig.typeParams):null;if(r&&L(r).kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,t.type.pos,4,'Unit means "no value"; remove the annotation'):f("E0301","a bound pattern cannot have type `Unit`",t.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(t.init,r??void 0),a;if(r)a=this.unify(r,i,t.init.pos,`the annotation says \`${b(r)}\`, but the value is \`${b(i)}\``);else{a=i;let p=L(a);if(n.kind!=="wildcard"&&p.kind==="Unit")throw s?f("E0301",`variable \`${s.name}\` cannot have type \`Unit\``,s.pos,s.name.length,'Unit means "no value"; remove the binding or use the expression directly'):f("E0301","this value cannot be bound: it has type `Unit`",t.init.pos,1,'Unit means "no value"; remove the binding or use the expression directly');p.kind==="IntLit"&&(a=R),s&&L(a).kind==="Var"&&this.constraints.push({kind:"varUnit",name:s.name,type:a,pos:s.pos})}n.kind==="name"?this.bind(n.name.name,{type:a,mutable:t.kind==="var",staticShape:this.staticShapeOf(t.init),intList:this.staticShapeList(t.init)}):n.kind==="tuple"&&this.bindPattern(n,a,t.kind==="var",new Set);return}case"assign":{let n=t.target;if(n.kind==="field"){this.checkFieldAssign(n,t.value);return}if(n.kind!=="ident")throw f("E0306","this assignment target is not supported",t.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s&&(s=this.capturedWrite(n.name,n.pos),!s))throw f("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw f("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let r=this.checkExpr(t.value,s.type);this.unify(s.type,r,t.value.pos,`\`${n.name}\` has type \`${b(s.type)}\``),s.staticShape=this.staticShapeOf(t.value),s.intList=this.staticShapeList(t.value);return}case"if":this.checkIf(t);return;case"while":this.checkCond(t.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(t.iterable),s=L(n);if(s.kind!=="List"){let r=s.kind==="Map"?"iterate with `for key in map.keys()`":s.kind==="Set"?"iterate with `for value in set.to_list()`":"iterate over a list, for example `for x in xs`";throw f("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${b(n)}\``,t.iterable.pos,1,r)}this.scopes.push(new Map),this.bindPattern(t.pattern,s.elem,!1,new Set,"a loop variable name"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(t.value===null)this.unify(n,et,t.pos,this.returnHelp());else{let s=this.checkExpr(t.value,n);this.unify(n,s,t.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw f("E0310","`break` is only allowed inside a loop",t.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw f("E0310","`continue` is only allowed inside a loop",t.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(t.decl.name.name),s=this.ctx,r=this.scopes,i=this.captureScopes;this.captureScopes=i?[...i,...r]:[...r],this.scopes=[new Map];for(let a=0;a<t.decl.params.length;a++)this.scopes[0].set(n.paramNames[a],{type:n.params[a],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(t.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=i,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(t.expr);return}}checkFieldAssign(t,n){if(t.base.kind!=="ident")throw f("E0306","a field can only be assigned on a variable",t.pos,1,"copy the value to a `var` first");let s=t.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,t.base.pos),f("E0302",`cannot find variable \`${s}\``,t.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(t.base,r.type),!r.mutable)throw f("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,t.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let i=L(r.type),a=t.field.name;if(i.kind==="Struct"){let p=this.lookupField(i.name,a);if(!p)throw f("E0320",`struct \`${i.name}\` has no field \`${a}\``,t.field.pos,a.length,`fields of \`${i.name}\`: ${this.fieldNames(i.name)}`);let e=this.checkExpr(n,p);this.unify(p,e,n.pos,`field \`${a}\` has type \`${b(p)}\``),this.exprTypes.set(t,p);return}if(i.kind==="Var"){let p=this.checkExpr(n),e=z();this.exprTypes.set(t,e),this.constraints.push({kind:"fieldAssign",base:r.type,field:a,result:e,value:p,pos:t.field.pos});return}throw f("E0320",`cannot assign to a field of \`${s}\`: \`${b(i)}\` is not a struct`,t.field.pos,a.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${b(this.ctx.sig.returnType)}\``:void 0}checkIf(t){this.checkCond(t.cond,"if"),this.checkBlock(t.then),t.else&&("stmts"in t.else?this.checkBlock(t.else):this.checkIf(t.else))}checkCond(t,n){let s=this.checkExpr(t,D);this.unify(D,s,t.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${b(s)}\``)}checkExpr(t,n){let s=this.checkExprInner(t,n);return this.exprTypes.set(t,s),s}checkExprInner(t,n){switch(t.kind){case"int":return{kind:"IntLit",expr:t};case"float":return q;case"bool":return D;case"string":return j;case"ident":{let s=this.lookup(t.name);if(s)return s.staticShape&&this.tensorShapes.set(t,s.staticShape),s.type;let r=this.lookupCapture(t.name);if(r)return r.staticShape&&this.tensorShapes.set(t,r.staticShape),r.type;let i=this.lookupFn(t.name)??this.signatures.get(t.name);if(i){if(i.typeParams.length>0){let a;if(t.typeArgs){if(t.typeArgs.length!==i.typeParams.length)throw f("E0323",`generic function \`${i.name}\` needs ${i.typeParams.length} type argument${i.typeParams.length===1?"":"s"}, but ${t.typeArgs.length} ${t.typeArgs.length===1?"was":"were"} given`,t.pos,t.name.length,`write \`${i.name}::<${i.typeParams.map(()=>"Int").join(", ")}>\``);let p=this.ctx?.sig.typeParams??[];a=t.typeArgs.map(e=>this.resolveTypeExpr(e,p))}else if(n){let p=L(n);if(p.kind==="Fn"&&p.params.length===i.params.length){let e=new Map;for(let u of i.typeParams)e.set(u,z());let d={kind:"Fn",params:i.params.map(u=>Y(u,e)),ret:Y(i.returnType,e)};this.unify(p,d,t.pos,`the expected function type is \`${b(p)}\``,t.name.length);let h=i.typeParams.map(u=>L(e.get(u)));h.every(u=>u.kind!=="Var"&&u.kind!=="Param")&&(a=h)}}return a||this.genericRefError(i,t.pos,t.name.length),this.genericRefs.set(t,{sig:i,typeArgs:a}),this.ctx&&this.exprOwners.set(t,this.ctx.sig),this.genericFnType(i,a)}return this.fnRefs.set(t,i),this.ctx&&this.exprOwners.set(t,this.ctx.sig),{kind:"Fn",params:i.params.slice(),ret:i.returnType}}if(ge.has(t.name))return this.checkBuiltinValue(t,n);throw f("E0302",`cannot find value \`${t.name}\` in this scope`,t.pos,t.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(t,n);case"method_call":return this.checkMethodCall(t);case"unary":{let s=this.checkExpr(t.operand,t.op==="-"?n&&L(n).kind==="Float"?q:void 0:D);if(t.op==="!")return this.unify(D,s,t.operand.pos,`\`!\` needs a \`Bool\`, found \`${b(s)}\``),D;let r=L(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:t.pos}),s;throw f("E0307",`unary \`-\` is not defined for \`${b(s)}\``,t.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(t,n);case"struct_lit":return this.checkStructLit(t);case"field":return this.checkField(t,n);case"tuple":{let s=[];for(let i of t.elems){let a=this.checkExpr(i,(n&&L(n).kind==="Tuple",void 0));if(L(a).kind==="Unit")throw f("E0301","a tuple element cannot have type `Unit`",i.pos,1,'Unit means "no value"; remove the element');s.push(a)}let r=se(s);if(n!==void 0){let i=L(n);if(i.kind==="Tuple"&&i.elems.length===t.elems.length){for(let a=0;a<t.elems.length;a++)this.unify(i.elems[a],s[a],t.elems[a].pos,`tuple element ${a+1} has type \`${b(i.elems[a])}\``);return i}}return r}case"fn_expr":return this.checkFnExpr(t);case"variant":return this.checkVariant(t,n);case"match":return this.checkMatch(t);case"try":return this.checkTry(t);case"list":return this.checkList(t,n);case"index":return this.checkIndex(t);case"if_expr":{this.checkCond(t.cond,"if");let s=this.checkExpr(t.thenExpr,n),r=this.checkExpr(t.elseExpr,n??s);return this.unify(s,r,t.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${b(L(s))}\` and the else branch is \`${b(L(r))}\``)}case"interp":{for(let s of t.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),i=L(r);if(i.kind==="Param")throw f("E0324",`cannot put the type parameter \`${i.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(i.kind!=="Int"&&i.kind!=="IntLit"&&i.kind!=="Float"&&i.kind!=="Bool"&&i.kind!=="String"&&i.kind!=="Var"&&i.kind!=="Error"&&!(i.kind==="Tuple"&&this.isPrintableTuple(i)))throw f("E0324",`cannot put \`${b(i)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool, String and printable tuples; convert the value with `str` first")}return j}}}isPrintableTuple(t){return t.elems.every(n=>{let s=L(n);return s.kind==="Int"||s.kind==="IntLit"||s.kind==="Float"||s.kind==="Bool"||s.kind==="String"||s.kind==="Var"||s.kind==="Error"?!0:s.kind==="Tuple"?this.isPrintableTuple(s):!1})}checkFnExpr(t){if(this.ctx&&this.ctx.sig.typeParams.length>0)throw f("E0326","anonymous functions inside generic functions are not supported yet",t.pos,2,"move the anonymous function to a non-generic function, or use a named function");let n=`__vel_lambda_${this.lambdaCount++}`;for(;this.signatures.has(n);)n=`__vel_lambda_${this.lambdaCount++}`;if(t.returnType!==null&&t.body.stmts.length>0){let e=t.body.stmts[t.body.stmts.length-1];e.kind==="expr_stmt"&&(t.body.stmts[t.body.stmts.length-1]={kind:"return",value:e.expr,pos:e.pos})}let s={kind:"fn",name:{name:n,pos:t.pos,endCol:t.endCol},receiver:null,typeParams:[],params:t.params,returnType:t.returnType,body:t.body,pos:t.pos},r=this.registerSignature(s,n,null);r.nested=!0,this.lambdaSigs.set(t,r),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let i=this.ctx,a=this.scopes,p=this.captureScopes;this.captureScopes=p?[...p,...a]:[...a],this.scopes=[new Map];for(let e=0;e<r.params.length;e++)this.scopes[0].set(r.paramNames[e],{type:r.params[e],mutable:!1});return this.ctx={sig:r,loopDepth:0},this.checkBlock(t.body),this.ctx=i,this.scopes=a,this.captureScopes=p,this.constraints.push({kind:"returnPath",sig:r}),{kind:"Fn",params:r.params.slice(),ret:r.returnType}}checkBuiltinValue(t,n){let s=n?L(n):null;if(!s||s.kind!=="Fn")throw f("E0304",`built-in \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,`call it, for example \`${t.name}(x)\`, or pass it where a function type is expected`);let r=new Map,i=[];for(let e=0;e<s.params.length;e++){let d=`__vel_bp_${e}`;r.set(d,{type:s.params[e],mutable:!1}),i.push({kind:"ident",name:d,pos:t.pos,endCol:t.endCol})}let a={kind:"call",callee:t.name,args:i,pos:t.pos,calleePos:t.pos,calleeEndCol:t.endCol};this.scopes.push(r);let p;try{p=this.checkBuiltin(a,s.ret)}finally{this.scopes.pop()}return this.unify(s.ret,p,t.pos,`built-in \`${t.name}\` used as a value returns \`${b(p)}\`, but the expected function returns \`${b(s.ret)}\``),this.builtinValues.set(t,s),s}lookupFn(t){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(t);if(s)return s}return null}checkStructLit(t){let n=t.structName,s=this.typeNames.get(n);if(s===void 0)throw f("E0320",`cannot find struct \`${n}\``,t.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw f("E0320",`\`${n}\` is an enum, not a struct`,t.namePos,n.length,`create a value with \`${n}::Variant\``);let r=this.structs.get(n),i=new Set,a=new Map;for(let p of t.fields){let e=p.name.name;if(i.has(e))throw f("E0320",`field \`${e}\` is given more than once`,p.name.pos,e.length,"give each field one value");i.add(e);let d=this.lookupField(n,e);if(d===null)throw f("E0320",`struct \`${n}\` has no field \`${e}\``,p.name.pos,e.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let h=this.checkExpr(p.value,d);this.unify(d,h,p.value.pos,`field \`${e}\` has type \`${b(d)}\``),a.set(e,p.value)}for(let p of r.fields)if(!i.has(p.name))throw f("E0320",`struct literal for \`${n}\` is missing field \`${p.name}\``,t.namePos,n.length,`add \`${p.name}: ...\`, or check the field name`);return Ke(n)}checkField(t,n){let s=this.checkExpr(t.base),r=L(s),i=t.field.name;if(/^[0-9]+$/.test(i)){let a=Number(i);if(r.kind==="Tuple"){if(a>=r.elems.length)throw f("E0329",`tuple \`${b(r)}\` has ${r.elems.length} fields, so .${a} is out of range`,t.field.pos,i.length,`use .0 to .${r.elems.length-1}`);return r.elems[a]}if(r.kind==="Error")return Se;throw r.kind==="Var"?f("E0329",`cannot access .${a} because the type of the value is not known yet`,t.field.pos,i.length,"add a type annotation to the variable"):r.kind==="Param"?f("E0329",`cannot access .${a} on the type parameter \`${r.name}\``,t.field.pos,i.length,"a generic function body cannot use tuple fields of a type parameter"):f("E0320",`cannot access field .${a} on a value of type \`${b(r)}\``,t.field.pos,i.length,"numeric field access works on tuples only")}if(r.kind==="Struct"){let a=this.lookupField(r.name,i);if(a===null){let p=this.methods.get(r.name)?.get(i);if(p)return this.methodRefs.set(t,p),{kind:"Fn",params:p.params.slice(1),ret:p.returnType};throw f("E0320",`struct \`${r.name}\` has no field \`${i}\``,t.field.pos,i.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`)}return a}if(r.kind==="Var"){let a=z();return this.constraints.push({kind:"fieldRead",base:s,field:i,result:a,pos:t.field.pos}),a}throw r.kind==="Param"?f("E0320",`cannot access a field on the type parameter \`${r.name}\``,t.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):f("E0320",`cannot access field \`${i}\` on a value of type \`${b(r)}\``,t.field.pos,i.length,"field access works on structs only")}checkVariant(t,n){let s=t.enumName;if(s==="Map"||s==="Set"){if(t.variant.name!=="new")throw f("E0321",`\`${s}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,s==="Map"?"create an empty map with `Map::new()`":"create an empty set with `Set::new()`");if(t.args.length!==0)throw f("E0321",`\`${s}::new\` takes no arguments`,t.pos,s.length,`write \`${s}::new()\``);let u=s==="Map"?ee(z(),z()):ne(z());n!==void 0&&this.unify(n,u,t.pos,`the expected type is \`${b(L(n))}\``,s.length);let m=L(u);return m.kind==="Map"&&this.validateKeyType(m.key,t.pos,"Map"),m.kind==="Set"&&this.validateKeyType(m.elem,t.pos,"Set"),u}let r=this.typeNames.get(s);if(r===void 0)throw f("E0321",`cannot find enum \`${s}\``,t.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(r==="struct")throw f("E0321",`\`${s}\` is a struct, not an enum`,t.enumPos,s.length,`create a value with \`${s} { ... }\``);let i=this.enums.get(s),a=i.variants.find(u=>u.name===t.variant.name);if(!a)throw f("E0321",`enum \`${s}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(t.args.length!==a.fields.length){let u=a.fields.length;throw f("E0321",`variant \`${s}::${a.name}\` takes ${u} ${u===1?"value":"values"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,u===0?`write \`${s}::${a.name}\` without parentheses`:void 0)}let p=i.typeParams??[],e=p.map(()=>z()),d=lt(s,e);n!==void 0&&this.unify(n,d,t.pos,`the expected type is \`${b(L(n))}\``,s.length);let h=new Map;p.forEach((u,m)=>h.set(u,e[m]));for(let u=0;u<t.args.length;u++){let m=t.args[u],x=Y(a.fields[u],h),_=this.checkExpr(m,x);this.unify(x,_,m.pos,`value ${u+1} of \`${s}::${a.name}\` has type \`${b(x)}\``)}return d}specializeEnum(t){let n=this.enums.get(t.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((r,i)=>s.set(r,t.args[i]??z())),{name:t.name,variants:n.variants.map(r=>({name:r.name,fields:r.fields.map(i=>Y(i,s)),pos:r.pos}))}}checkMatch(t){let n=this.checkExpr(t.scrutinee),s=L(n);if(s.kind==="Var")throw f("E0322","cannot match on a value whose type is not known yet",t.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw f("E0322",`cannot match on the type parameter \`${s.name}\``,t.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw f("E0322",`\`match\` needs an enum value, found \`${b(s)}\``,t.scrutinee.pos,1,"match works on enum values only");let r=this.specializeEnum(s);if(t.arms.length===0)throw f("E0322","`match` needs at least one arm",t.pos,5);let i=new Set,a=z();for(let e of t.arms)this.checkArm(e,s.name,r,i,a);let p=r.variants.filter(e=>!i.has(e.name));if(p.length>0){let e=b(s),d=p.map(h=>`\`${e}::${h.name}\``).join(", ");throw f("E0322",`\`match\` does not cover ${d}`,t.pos,5,`add ${p.length===1?"an arm":"arms"} for ${d}`)}return a}checkTry(t){let n=L(this.checkExpr(t.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw f("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",t.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,r=L(s.returnType),i=b(n),a=n.name==="Result"?`Result<..., ${b(n.args[1])}>`:"Option<...>";if(r.kind!=="Enum"||r.name!==n.name||r.args.length===0){let p=b(s.returnType),e;throw r.kind==="Var"&&!s.declaredReturn?e=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${a}\``:`declare the return type of \`${s.name}\` as \`-> ${a}\`, or handle the error with \`match\``:n.name==="Result"&&r.kind==="Enum"&&r.name==="Option"?e=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&r.kind==="Enum"&&r.name==="Result"?e=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${a}\``:e=`change the return type of \`${s.name}\` to \`${a}\`, or handle the error with \`match\``,f("E0327",`\`?\` on \`${i}\` cannot return from function \`${s.name}\`, which returns \`${p}\``,t.pos,1,e)}return n.name==="Result"&&this.unify(r.args[1],n.args[1],t.pos,`\`?\` returns the error from \`${i}\`; the error type must match the return type \`${b(r)}\``,1),L(n.args[0]??z())}checkArm(t,n,s,r,i){let a=t.pattern;if(a.enumName.name!==n)throw this.typeNames.get(a.enumName.name)===void 0?f("E0322",`cannot find enum \`${a.enumName.name}\``,a.enumName.pos,a.enumName.name.length):f("E0322",`pattern \`${a.enumName.name}::${a.variant.name}\` does not match an enum of type \`${n}\``,a.pos,a.enumName.name.length,`use \`${n}::...\` here`);let p=s.variants.find(d=>d.name===a.variant.name);if(!p)throw f("E0322",`enum \`${n}\` has no variant \`${a.variant.name}\``,a.variant.pos,a.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(r.has(p.name))throw f("E0322",`variant \`${n}::${p.name}\` is already covered by an earlier arm`,a.pos,n.length);if(r.add(p.name),a.bindings.length!==p.fields.length){let d=p.fields.length;throw f("E0322",`pattern \`${n}::${p.name}\` needs ${d} ${d===1?"binding":"bindings"}, but ${a.bindings.length} ${a.bindings.length===1?"was":"were"} given`,a.pos,n.length,d===0?`write \`${n}::${p.name}\` without parentheses`:`write \`${n}::${p.name}(${p.fields.map((h,u)=>`x${u+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let d=0;d<a.bindings.length;d++){let h=a.bindings[d];if(h.name!=="_"){if(this.checkNoBuiltinName(h.name,h.pos,"a binding name"),a.bindings.slice(0,d).some(u=>u.name===h.name))throw f("E0315",`binding \`${h.name}\` is given more than once`,h.pos,h.name.length,"give each binding a different name");this.bind(h.name,{type:p.fields[d],mutable:!1})}}let e=this.checkExpr(t.body,L(i).kind==="Var"?void 0:i);this.scopes.pop(),this.unify(i,e,t.body.pos,"all arms of a `match` must have the same type")}checkList(t,n){let s=n?L(n):null;if(s&&s.kind==="List"){let a=s.elem,p=L(a);for(let e=0;e<t.elems.length;e++){let d=t.elems[e],h=this.checkExpr(d,p.kind==="Var"||p.kind==="IntLit"?a:p);p=this.unify(a,h,d.pos,"all list elements must have the same type")}return pt(p)}if(t.elems.length===0)throw f("E0323","cannot infer the type of an empty list",t.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=t.elems[0],i=this.checkExpr(r);for(let a=1;a<t.elems.length;a++){let p=t.elems[a],e=this.checkExpr(p);i=this.unify(i,e,p.pos,"all list elements must have the same type")}return pt(i)}checkIndex(t){let n=this.checkExpr(t.base),s=this.checkExpr(t.index,R);this.unify(R,s,t.index.pos,`a list index must be \`Int\`, found \`${b(s)}\``);let r=L(n);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let i=z();return this.constraints.push({kind:"indexRead",base:n,result:i,pos:t.index.pos}),i}throw r.kind==="Param"?f("E0323",`cannot index into a value of the type parameter \`${r.name}\``,t.base.pos,1,"indexing works on `List` values only"):f("E0323",`only a \`List\` can be indexed, found \`${b(r)}\``,t.base.pos,1,"indexing works on `List` values only")}expectArgs(t,n){if(t.args.length!==n)throw f("E0303",t.args.length===0?`\`${t.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${t.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${t.args.length} were given`,t.pos,t.callee.length)}methodNames(t){let n=this.methods.get(t);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}genericFnType(t,n){let s=new Map;return t.typeParams.forEach((r,i)=>s.set(r,n[i])),{kind:"Fn",params:t.params.map(r=>Y(r,s)),ret:Y(t.returnType,s)}}genericRefError(t,n,s){let r=t.typeParams.map(()=>"Int").join(", "),i=t.typeParams.map(a=>`${a} = Int`).join(", ");throw f("E0326",`generic function \`${t.name}\` needs explicit type arguments to be used as a value`,n,s,`add type arguments: write \`${t.name}::<${r}>\` (${i}), or give the value an expected function type and assign it with \`let f: fn(...) -> ... = ${t.name}\``)}checkMethodCall(t){let n=this.checkExpr(t.base),s=L(n),r=t.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let p=b(s),e=s.name==="Option",d=s.args[0]??z(),h=e?null:s.args[1]??z(),u=(m,x)=>{if(t.args.length!==m)throw f("E0303",`method \`${p}.${r}\` takes ${m} ${m===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,x)};if(r==="unwrap"||r==="expect"){if(u(r==="unwrap"?0:1,r==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message'),r==="expect"){let x=t.args[0],_=this.checkExpr(x,j);this.unify(j,_,x.pos,"the message of `expect` has type `String`")}return d}if(r==="unwrap_or"){u(1,`call \`${p}.unwrap_or(default)\``);let m=t.args[0],x=this.checkExpr(m,d);return this.unify(d,x,m.pos,`the fallback of \`${p}.unwrap_or\` has type \`${b(d)}\``),d}if(r==="is_some"||r==="is_none"){if(!e)throw f("E0320",`\`${p}\` has no method \`${r}\``,t.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");return u(0,`call \`${p}.${r}()\` with no arguments`),D}if(r==="is_ok"||r==="is_err"){if(e)throw f("E0320",`\`${p}\` has no method \`${r}\``,t.method.pos,r.length,"use `is_some()`, `is_none()`, `unwrap_or(default)`, `map`, `and_then`, `ok_or` or `match` on Option values");return u(0,`call \`${p}.${r}()\` with no arguments`),D}if(r==="map"){u(1,`call \`${p}.map(function)\``);let m=z(),x={kind:"Fn",params:[d],ret:m},_=t.args[0],E=this.checkExpr(_,x);return this.unify(x,E,_.pos,`\`${p}.map\` needs a function from \`${b(d)}\` to a result type`),lt(e?"Option":"Result",e?[m]:[m,h])}if(r==="map_err"){if(e)throw f("E0320",`\`${p}\` has no method \`map_err\``,t.method.pos,r.length,"Option has no error value; use `map`, `and_then`, `ok_or`, `unwrap_or`, `is_some`, `is_none` or `match`");u(1,`call \`${p}.map_err(function)\``);let m=z(),x={kind:"Fn",params:[h],ret:m},_=t.args[0],E=this.checkExpr(_,x);return this.unify(x,E,_.pos,`\`${p}.map_err\` needs a function from \`${b(h)}\` to a new error type`),lt("Result",[d,m])}if(r==="and_then"){if(u(1,`call \`${p}.and_then(function)\``),e){let $=z(),F={kind:"Fn",params:[d],ret:lt("Option",[$])},M=t.args[0],I=this.checkExpr(M,F);return this.unify(F,I,M.pos,`\`${p}.and_then\` needs a function from \`${b(d)}\` to \`Option<...>\``),lt("Option",[$])}let m=z(),x={kind:"Fn",params:[d],ret:lt("Result",[m,h])},_=t.args[0],E=this.checkExpr(_,x);return this.unify(x,E,_.pos,`\`${p}.and_then\` needs a function from \`${b(d)}\` to \`Result<..., ${b(h)}>\``),lt("Result",[m,h])}if(r==="ok_or"){if(!e)throw f("E0320",`\`${p}\` has no method \`ok_or\``,t.method.pos,r.length,"use `is_ok()`, `is_err()`, `unwrap_or(default)`, `map`, `map_err`, `and_then` or `match` on Result values");u(1,`call \`${p}.ok_or(error)\``);let m=z(),x=t.args[0],_=this.checkExpr(x,m);this.unify(m,_,x.pos,"the error value of `ok_or` has one error type");let $=L(m).kind==="IntLit"?R:m;return lt("Result",[d,$])}throw f("E0320",`\`${p}\` has no method \`${r}\``,t.method.pos,r.length,e?"methods of Option: unwrap(), expect(message), unwrap_or(default), map(f), and_then(f), ok_or(error), is_some(), is_none()":"methods of Result: unwrap(), expect(message), unwrap_or(default), map(f), map_err(f), and_then(f), is_ok(), is_err()")}if(s.kind==="List"&&(r==="map"||r==="filter"||r==="fold"))return this.checkListMethod(t,s);if(s.kind==="Map")return this.checkMapMethod(t,s);if(s.kind==="Set")return this.checkSetMethod(t,s);if(s.kind==="Var")throw f("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,t.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw f("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,t.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw f("E0320",`cannot call method \`${r}\` on a value of type \`${b(n)}\``,t.method.pos,r.length,"methods work on structs only");let i=this.methods.get(s.name)?.get(r);if(!i){let p=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`,e=this.lookupField(s.name,r);if(e!==null){let d=L(e);if(d.kind==="Fn"){if(t.args.length!==d.params.length)throw f("E0303",`this function field takes ${d.params.length} argument${d.params.length===1?"":"s"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,`the field type is \`${b(e)}\``);for(let h=0;h<t.args.length;h++){let u=t.args[h],m=this.checkExpr(u,d.params[h]);this.unify(d.params[h],m,u.pos,`argument ${h+1} of function field \`${r}\` has type \`${b(d.params[h])}\``)}return this.fieldCalls.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig),d.ret}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,t.method.pos,r.length,`\`${r}\` is a field of type \`${b(e)}\`; call it with value.${r}() only when that type is a function`)}throw f("E0320",`struct \`${s.name}\` has no method \`${r}\``,t.method.pos,r.length,p)}this.methodCalls.set(t,i),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let a=i.params.length-1;if(t.args.length!==a)throw f("E0303",`method \`${s.name}.${r}\` takes ${a} ${a===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,`the signature is \`${r}(${i.params.slice(1).map(b).join(", ")}) -> ${b(i.returnType)}\``);for(let p=0;p<t.args.length;p++){let e=t.args[p],d=i.params[p+1],h=this.checkExpr(e,d);this.unify(d,h,e.pos,`argument ${p+1} of method \`${r}\` has type \`${b(d)}\``)}return i.returnType}checkListMethod(t,n){let s=t.method.name,r=n.elem;if(s==="map"||s==="filter"){if(t.args.length!==1)throw f("E0303",`method \`List.${s}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,`call it as \`list.${s}(function)\``);let h=s==="map"?z():D,u={kind:"Fn",params:[r],ret:h},m=t.args[0],x=this.checkExpr(m,u);return this.unify(u,x,m.pos,s==="map"?`\`List.map\` needs a function from \`${b(r)}\` to a result type`:`\`List.filter\` needs a function \`fn(${b(r)}) -> Bool\``),s==="map"?pt(h):pt(r)}if(t.args.length!==2)throw f("E0303",`method \`List.fold\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,"call it as `list.fold(initial, function)`");let i=t.args[0],a=t.args[1],p=this.checkExpr(i),e={kind:"Fn",params:[p,r],ret:p},d=this.checkExpr(a,e);return this.unify(e,d,a.pos,`\`List.fold\` needs a function \`fn(${b(p)}, ${b(r)}) -> ${b(p)}\``),p}checkWebCallback(t,n,s,r){let i=this.checkExpr(t),a=L(i),p=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(a.kind!=="Fn")throw f("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${b(i)}\``,t.pos,void 0,"pass a named function or a nested function with that signature");let e=a.params.length===n.length;if(e){for(let h=0;h<n.length;h++)if(L(a.params[h]).kind!==n[h]){e=!1;break}}let d=L(a.ret).kind;if(e&&d==="Var"&&(L(a.ret).instance=et),!(e&&(d==="Unit"||d==="Var")))throw f("E0301",`the ${r} callback of \`${s}\` must be \`${p}\`, found \`${b(i)}\``,t.pos,void 0,`the expected type is \`${p}\``)}checkMapMethod(t,n){let s=t.method.name,r=n.key,i=n.value,a=()=>lt("Option",[i]),e={insert:{args:[r,i],ret:()=>et},get:{args:[r],ret:a},get_or:{args:[r,i],ret:()=>i},get_or_insert:{args:[r,i],ret:()=>i},update:{args:[r,i,{kind:"Fn",params:[i],ret:i}],ret:()=>i},remove:{args:[r],ret:a},contains:{args:[r],ret:()=>D},length:{args:[],ret:()=>R},is_empty:{args:[],ret:()=>D},clear:{args:[],ret:()=>et},keys:{args:[],ret:()=>pt(r)},values:{args:[],ret:()=>pt(i)}}[s];if(!e)throw f("E0320",`\`${b(n)}\` has no method \`${s}\``,t.method.pos,s.length,"methods of Map: insert, get, get_or, get_or_insert, update, remove, contains, length, is_empty, clear, keys, values");if(t.args.length!==e.args.length){let d=e.args.length;throw f("E0303",`method \`Map.${s}\` takes ${d} ${d===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length)}for(let d=0;d<t.args.length;d++){let h=t.args[d],u=e.args[d],m=this.checkExpr(h,u);this.unify(u,m,h.pos,`argument ${d+1} of \`Map.${s}\` has type \`${b(u)}\``)}return this.validateKeyType(r,t.method.pos,"Map"),e.ret()}checkSetMethod(t,n){let s=t.method.name,r=n.elem,a={add:{args:[r],ret:()=>et},remove:{args:[r],ret:()=>D},contains:{args:[r],ret:()=>D},length:{args:[],ret:()=>R},clear:{args:[],ret:()=>et},to_list:{args:[],ret:()=>pt(r)}}[s];if(!a)throw f("E0320",`\`${b(n)}\` has no method \`${s}\``,t.method.pos,s.length,"methods of Set: add, remove, contains, length, clear, to_list");if(t.args.length!==a.args.length){let p=a.args.length;throw f("E0303",`method \`Set.${s}\` takes ${p} ${p===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length)}for(let p=0;p<t.args.length;p++){let e=t.args[p],d=a.args[p],h=this.checkExpr(e,d);this.unify(d,h,e.pos,`argument ${p+1} of \`Set.${s}\` has type \`${b(d)}\``)}return this.validateKeyType(r,t.method.pos,"Set"),a.ret()}checkCall(t,n){if(t.calleeExpr){let e=L(this.checkExpr(t.calleeExpr));if(e.kind!=="Fn")throw f("E0301",`this value of type \`${b(e)}\` is not a function and cannot be called`,t.calleeExpr.pos,void 0,"call a value whose type is `fn(...) -> T`");let d=e;if(t.args.length!==d.params.length)throw f("E0303",`this function takes ${d.params.length} argument${d.params.length===1?"":"s"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,void 0,`the function type is \`${b(e)}\``);for(let h=0;h<t.args.length;h++){let u=this.checkExpr(t.args[h],d.params[h]);this.unify(d.params[h],u,t.args[h].pos,`argument ${h+1} of this function call has type \`${b(d.params[h])}\``)}return d.ret}if(ge.has(t.callee))return this.checkBuiltin(t,n);let s=On(t.callee);if(s!==null){let e=`math::${s}`;if(Object.prototype.hasOwnProperty.call(me,s)){if(t.args.length!==0)throw f("E0303",`\`${e}\` is a constant and takes no arguments`,t.pos,e.length,`write \`${e}\` without parentheses`);return this.mathCalls.set(t,s),q}let d=ie[s],h=d.params.length;if(t.args.length!==h)throw f("E0303",`\`${e}\` takes ${h} ${h===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(${d.params.map((u,m)=>`arg${m+1}: ${u==="Numeric"?"Int or Float":u}`).join(", ")}) -> ${d.ret==="Numeric"?"Int or Float":d.ret}\``);if(s==="abs"||s==="sign"){let u=t.args[0],m=this.checkExpr(u),x=L(m),_;if(x.kind==="Float")_=q;else if(x.kind==="Int"||x.kind==="IntLit")_=R;else throw f("E0301",`\`${e}\` needs an \`Int\` or a \`Float\`, found \`${b(m)}\``,u.pos,1);return this.mathCalls.set(t,s),_}if(s==="min"||s==="max"||s==="clamp"){let u=t.args[0],m=this.checkExpr(u),x=L(m),_=x.kind==="Float"?q:x.kind==="Int"||x.kind==="IntLit"?void 0:null;if(_===null)throw f("E0301",`\`${e}\` needs \`Int\` or \`Float\` values of the same type, found \`${b(m)}\``,u.pos,1);let E=x.kind==="Float"?q:R;for(let $=1;$<t.args.length;$++){let F=t.args[$],M=this.checkExpr(F,_??void 0),I=this.unify(m,M,F.pos,`\`${e}\` needs all arguments to have the same numeric type`);L(I).kind==="Float"&&(E=q)}return this.mathCalls.set(t,s),E}for(let u=0;u<t.args.length;u++){let m=t.args[u];this.unify(q,this.checkExpr(m,q),m.pos,`argument ${u+1} of \`${e}\` has type \`Float\``)}return this.mathCalls.set(t,s),q}let r=Jn(t.callee);if(r==="on"){let e="web::on";if(t.args.length!==3)throw f("E0303",`\`${e}\` takes 3 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,"the signature is `web::on(node, event, handler)`");let d=t.args[0],h=t.args[1],u=t.args[2];this.unify(Jt,this.checkExpr(d,Jt),d.pos,"argument 1 of `web::on` has type `Node`"),this.unify(j,this.checkExpr(h,j),h.pos,"argument 2 of `web::on` has type `String`");let m=this.checkExpr(u),x=L(m);if(x.kind==="String")return this.webCalls.set(t,"on"),et;if(x.kind==="Fn"){let _=x.params.length===0||x.params.length===1&&L(x.params[0]).kind==="Node",E=L(x.ret).kind;if(_&&E==="Var"&&(L(x.ret).instance=et),_&&(E==="Unit"||E==="Var"))return this.webCalls.set(t,"on_closure"),et;throw f("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${b(m)}\``,u.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(j,m,u.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(t,"on"),et}if(r==="fetch"){let e="web::fetch";if(t.args.length<3||t.args.length>4)throw f("E0303",`\`${e}\` takes 3 or 4 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let d=t.args[0];if(this.unify(j,this.checkExpr(d,j),d.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(t.args[1],["String"],e,"on_done"),this.checkWebCallback(t.args[2],["String"],e,"on_error"),t.args.length===4){let h=t.args[3];this.unify(R,this.checkExpr(h,R),h.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(t,"fetch"),et}if(r==="set_timeout"||r==="set_interval"){let e=`web::${r}`;if(t.args.length!==2)throw f("E0303",`\`${e}\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(delay_ms, callback) -> Int\``);let d=t.args[0];return this.unify(R,this.checkExpr(d,R),d.pos,`argument 1 of \`${e}\` has type \`Int\``),this.checkWebCallback(t.args[1],[],e,"timer"),this.webCalls.set(t,r),R}if(r==="paste_text"){let e="web::paste_text";if(t.args.length!==1)throw f("E0303",`\`${e}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,"the signature is `web::paste_text(callback)` where callback is `fn(String) -> Unit`");return this.checkWebCallback(t.args[0],["String"],e,"paste"),this.webCalls.set(t,"paste_text"),et}if(r==="clear_timeout"||r==="clear_interval"){let e=`web::${r}`;if(t.args.length!==1)throw f("E0303",`\`${e}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(id) -> Unit\``);let d=t.args[0];return this.unify(R,this.checkExpr(d,R),d.pos,`argument 1 of \`${e}\` has type \`Int\``),this.webCalls.set(t,r),et}if(r!==null){let e=Bt[r],d=`web::${r}`;if(t.args.length!==e.params.length){let h=e.params.length;throw f("E0303",`\`${d}\` takes ${h} ${h===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,d.length,`the signature is \`${d}(${e.params.join(", ")}) -> ${e.ret}\``)}for(let h=0;h<t.args.length;h++){let u=t.args[h],m=e.params[h],x=m==="Node"?Jt:m==="String"?j:m==="Int"?R:m==="Bool"?D:et,_=this.checkExpr(u,x);this.unify(x,_,u.pos,`argument ${h+1} of \`${d}\` has type \`${m}\``)}return this.webCalls.set(t,r),e.ret==="Node"?Jt:e.ret==="String"?j:e.ret==="Int"?R:e.ret==="Bool"?D:et}let i=Cn(t.callee);if(i!==null){let e=re[i],d=`io::${i}`;if(t.args.length!==e.params.length){let u=e.params.length;throw f("E0303",`\`${d}\` takes ${u} ${u===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,d.length,`the signature is \`${d}(${e.params.join(", ")}) -> ${e.ret}\``)}let h=u=>u==="String"?j:u==="Int"?R:u==="Bool"?D:u==="Unit"?et:u==="Result<String, String>"?lt("Result",[j,j]):u==="Result<Bool, String>"?lt("Result",[D,j]):pt(j);for(let u=0;u<t.args.length;u++){let m=t.args[u],x=e.params[u],_=h(x),E=this.checkExpr(m,_);this.unify(_,E,m.pos,`argument ${u+1} of \`${d}\` has type \`${x}\``)}return this.ioCalls.set(t,i),h(e.ret)}let a=this.lookupFn(t.callee)??this.signatures.get(t.callee);if(!a){let e=this.lookup(t.callee)??this.lookupCapture(t.callee);if(e){let d=L(e.type);if(d.kind!=="Fn")throw f("E0304",`\`${t.callee}\` is not a function`,t.calleePos,t.callee.length,`\`${t.callee}\` is a variable of type \`${b(e.type)}\``);if(t.args.length!==d.params.length){let h=d.params.length;throw f("E0303",`function value \`${t.callee}\` takes ${h} ${h===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the type is \`${b(d)}\``)}this.valueCalls.set(t,e.type),this.ctx&&this.exprOwners.set(t,this.ctx.sig);for(let h=0;h<t.args.length;h++){let u=t.args[h],m=d.params[h],x=this.checkExpr(u,m);this.unify(m,x,u.pos,`argument ${h+1} of \`${t.callee}\` has type \`${b(m)}\``)}return d.ret}throw f("E0302",`cannot find function \`${t.callee}\``,t.calleePos,t.callee.length,`declare it with \`fn ${t.callee}(...) { ... }\``)}this.callTargets.set(t,a),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let p;if(t.typeArgs){if(a.typeParams.length===0)throw f("E0323",`function \`${a.name}\` does not take type arguments`,t.pos,t.callee.length);if(t.typeArgs.length!==a.typeParams.length)throw f("E0323",`generic function \`${a.name}\` needs ${a.typeParams.length} type argument${a.typeParams.length===1?"":"s"}, but ${t.typeArgs.length} ${t.typeArgs.length===1?"was":"were"} given`,t.pos,t.callee.length,`write \`${a.name}::<${a.typeParams.map(()=>"Int").join(", ")}>\``);let e=this.ctx?.sig.typeParams??[];p=t.typeArgs.map(d=>this.resolveTypeExpr(d,e)),this.callTypeArgs.set(t,p)}if(t.args.length!==a.params.length){let e=a.params.length,d=`${a.name}${a.typeParams.length?`<${a.typeParams.join(", ")}>`:""}(${a.params.map(b).join(", ")})`;throw f("E0303",`function \`${a.name}\` takes ${e} ${e===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the signature is \`${d}\``)}if(a.typeParams.length>0){let e=new Map;if(p)a.typeParams.forEach((h,u)=>e.set(h,p[u]));else for(let h of a.typeParams)e.set(h,z());for(let h=0;h<t.args.length;h++){let u=t.args[h],m=Y(a.params[h],e),x=this.checkExpr(u,m);this.unify(m,x,u.pos,`argument ${h+1} of \`${a.name}\` has type \`${b(m)}\``)}if(n&&!p){let h=L(n);h.kind!=="Var"&&h.kind!=="Error"&&a.typeParams.some(u=>L(e.get(u)).kind==="Var")&&this.unify(Y(a.returnType,e),n,t.pos,`the expected type is \`${b(h)}\``,t.callee.length)}for(let h of a.typeParams){let u=e.get(h);if(L(u).kind==="Var")throw f("E0323",`cannot infer type parameter \`${h}\` of \`${a.name}\``,t.calleePos,t.callee.length,`use \`${h}\` in a parameter type so it can be inferred from the arguments, or write \`${a.name}::<...>\` with explicit type arguments`)}p||this.callTypeArgs.set(t,a.typeParams.map(h=>e.get(h)));let d=z();return this.constraints.push({kind:"callReturn",result:d,sig:a,map:e,pos:t.pos}),d}for(let e=0;e<t.args.length;e++){let d=t.args[e],h=a.params[e],u=this.checkExpr(d,h);this.unify(h,u,d.pos,`argument ${e+1} of \`${a.name}\` has type \`${b(h)}\``)}return this.inferTensorCall(t,a.returnType),a.returnType}checkBuiltin(t,n){let s=t.callee;if(s==="panic"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e,j);return this.unify(j,d,e.pos,"the message of `panic` needs a `String`"),n??z()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1];this.unify(j,this.checkExpr(e,j),e.pos,`\`${s}\` needs a \`String\` as its first argument`);let h=s==="parse_int_or"?R:q;return this.unify(h,this.checkExpr(d,h),d.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),h}if(s==="print"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e);return this.constraints.push({kind:"print",arg:d,pos:e.pos}),et}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e),h=s==="to_string"?"str":s;return this.constraints.push({kind:h,arg:d,pos:e.pos}),s==="len"||s==="int"?R:s==="float"?q:j}if(s==="assert"){if(t.args.length<1||t.args.length>2)throw f("E0303",`\`assert\` takes 1 or 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let e=t.args[0],d=this.checkExpr(e,D);if(this.unify(D,d,e.pos,`\`assert\` needs a \`Bool\`, found \`${b(d)}\``),t.args.length===2){let h=t.args[1],u=this.checkExpr(h,j);this.unify(j,u,h.pos,`the \`assert\` message needs a \`String\`, found \`${b(u)}\``)}return et}if(s==="map"||s==="filter"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h);if(u.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${b(h)}\``,e.pos,1,`call it as \`${s}(list, function)\``);let m=s==="map"?z():D,x={kind:"Fn",params:[u.elem],ret:m},_=this.checkExpr(d,x);return this.unify(x,_,d.pos,s==="map"?`\`map\` needs a function from \`${b(u.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${b(u.elem)}) -> Bool\``),s==="map"?pt(m):pt(u.elem)}if(s==="fold"){this.expectArgs(t,3);let e=t.args[0],d=t.args[1],h=t.args[2],u=this.checkExpr(e),m=L(u);if(m.kind!=="List")throw f("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${b(u)}\``,e.pos,1,"call it as `fold(list, initial, function)`");let x=this.checkExpr(d),_={kind:"Fn",params:[x,m.elem],ret:x},E=this.checkExpr(h,_);return this.unify(_,E,h.pos,`\`fold\` needs a function \`fn(${b(x)}, ${b(m.elem)}) -> ${b(x)}\``),x}if(s==="split"||s==="replace"){this.expectArgs(t,s==="split"?2:3);for(let e of t.args)this.unify(j,this.checkExpr(e,j),e.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?pt(j):j}if(s==="join"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1];return this.unify(pt(j),this.checkExpr(e,pt(j)),e.pos,"`join` needs a `List<String>` as its first argument"),this.unify(j,this.checkExpr(d,j),d.pos,"the separator of `join` has type `String`"),j}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(t,1);let e=t.args[0];return this.unify(j,this.checkExpr(e,j),e.pos,`\`${s}\` needs a \`String\``),j}if(s==="starts_with"||s==="ends_with"){this.expectArgs(t,2);for(let e of t.args)this.unify(j,this.checkExpr(e,j),e.pos,`\`${s}\` needs \`String\` arguments`);return D}if(s==="parse_int"||s==="parse_float"){this.expectArgs(t,1);let e=t.args[0];return this.unify(j,this.checkExpr(e,j),e.pos,`\`${s}\` needs a \`String\``),lt("Result",[s==="parse_int"?R:q,j])}if(s==="from_int"||s==="from_float"){this.expectArgs(t,1);let e=t.args[0],d=s==="from_int"?R:q;return this.unify(d,this.checkExpr(e,d),e.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),j}if(s==="from_codepoint"){this.expectArgs(t,1);let e=t.args[0];return this.unify(R,this.checkExpr(e,R),e.pos,"`from_codepoint` needs an `Int` code point"),j}if(s==="char_at"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1];return this.unify(j,this.checkExpr(e,j),e.pos,"`char_at` needs a `String` as its first argument"),this.unify(R,this.checkExpr(d,R),d.pos,"the index of `char_at` has type `Int`"),j}if(s==="byte_at"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1];return this.unify(j,this.checkExpr(e,j),e.pos,"`byte_at` needs a `String` as its first argument"),this.unify(R,this.checkExpr(d,R),d.pos,"the index of `byte_at` has type `Int`"),R}if(s==="contains"||s==="index_of"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h);if(u.kind==="String")return this.unify(j,this.checkExpr(d,j),d.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?D:R;if(u.kind==="List"){let m=this.checkExpr(d,u.elem);this.unify(u.elem,m,d.pos,`the list contains \`${b(u.elem)}\``);let x=L(u.elem);if(x.kind!=="Var"&&x.kind!=="IntLit"&&!Hn.has(x.kind))throw f("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${b(x)}\``,e.pos,1,"use `find` with a predicate for other element types");return s==="contains"?D:R}throw f("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${b(h)}\``,e.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(t,3);let e=t.args[0],d=t.args[1],h=t.args[2],u=this.checkExpr(e),m=L(u);if(m.kind==="String")return this.unify(R,this.checkExpr(d,R),d.pos,"the start of `slice` has type `Int`"),this.unify(R,this.checkExpr(h,R),h.pos,"the end of `slice` has type `Int`"),j;if(m.kind==="List")return this.unify(R,this.checkExpr(d,R),d.pos,"the start of `slice` has type `Int`"),this.unify(R,this.checkExpr(h,R),h.pos,"the end of `slice` has type `Int`"),u;throw f("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${b(u)}\``,e.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e),h=L(d);if(h.kind!=="List")throw f("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${b(d)}\``,e.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return h.elem;if(s==="sort"){let u=L(h.elem);if(u.kind!=="Var"&&u.kind!=="IntLit"&&!Hn.has(u.kind))throw f("E0324",`\`sort\` supports Int, Float and String elements, found \`${b(u)}\``,e.pos,1,"use `sort_by` with a comparator for other element types")}return d}if(s==="insert"){this.expectArgs(t,3);let e=t.args[0],d=t.args[1],h=t.args[2],u=this.checkExpr(e),m=L(u);if(m.kind!=="List")throw f("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${b(u)}\``,e.pos,1,"call it as `insert(list, index, value)`");this.unify(R,this.checkExpr(d,R),d.pos,"the index of `insert` has type `Int`");let x=this.checkExpr(h,m.elem);return this.unify(m.elem,x,h.pos,`the list contains \`${b(m.elem)}\``),et}if(s==="remove_at"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h);if(u.kind!=="List")throw f("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${b(h)}\``,e.pos,1,"call it as `remove_at(list, index)`");return this.unify(R,this.checkExpr(d,R),d.pos,"the index of `remove_at` has type `Int`"),u.elem}if(s==="find"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h);if(u.kind!=="List")throw f("E0324",`\`find\` needs a \`List\` as its first argument, found \`${b(h)}\``,e.pos,1,"call it as `find(list, predicate)`");let m={kind:"Fn",params:[u.elem],ret:D},x=this.checkExpr(d,m);return this.unify(m,x,d.pos,`\`find\` needs a function \`fn(${b(u.elem)}) -> Bool\``),R}if(s==="sort_by"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h);if(u.kind!=="List")throw f("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${b(h)}\``,e.pos,1,"call it as `sort_by(list, less)`");let m={kind:"Fn",params:[u.elem,u.elem],ret:D},x=this.checkExpr(d,m);return this.unify(m,x,d.pos,`\`sort_by\` needs a comparator \`fn(${b(u.elem)}, ${b(u.elem)}) -> Bool\``),h}if(s==="abs"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e),h=L(d);if(h.kind==="Int"||h.kind==="IntLit")return R;if(h.kind==="Float")return q;throw f("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${b(d)}\``,e.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(t,1);let e=t.args[0];return this.unify(q,this.checkExpr(e,q),e.pos,`\`${s}\` needs a \`Float\``),q}if(s==="min"||s==="max"){this.expectArgs(t,2);let e=t.args[0],d=t.args[1],h=this.checkExpr(e),u=L(h),m=u.kind==="Float"?q:u.kind==="Int"||u.kind==="IntLit"?void 0:null;if(m===null)throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${b(h)}\``,e.pos,1,"pass two numbers of the same type");let x=this.checkExpr(d,m??void 0),_=this.unify(h,x,d.pos,`\`${s}\` needs both arguments to have the same numeric type`),E=L(_);if(E.kind==="Float")return q;if(E.kind==="Int"||E.kind==="IntLit")return R;throw f("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${b(_)}\``,d.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(t,s==="pow"?2:1);for(let e of t.args)this.unify(q,this.checkExpr(e,q),e.pos,`\`${s}\` needs \`Float\` arguments`);return q}if(s==="random"){this.expectArgs(t,1);let e=t.args[0];return this.unify(R,this.checkExpr(e,R),e.pos,"`random` needs an `Int` seed"),q}if(s==="hash"){this.expectArgs(t,1);let e=t.args[0],d=this.checkExpr(e),h=L(d);if(h.kind==="Var"||h.kind==="Error")return R;if(h.kind==="Int"||h.kind==="IntLit"||h.kind==="Float"||h.kind==="Bool"||h.kind==="String"||h.kind==="List"||h.kind==="Map"||h.kind==="Set"||h.kind==="Tuple")return R;if(h.kind==="Struct"){if(this.methods.get(h.name)?.has("hash"))return R;throw f("E0324",`\`hash\` needs a hashable value; struct \`${h.name}\` has no \`hash\` method`,e.pos,1,`declare \`fn (k: ${h.name}) hash() -> Int\` and \`fn (k: ${h.name}) eq(other: ${h.name}) -> Bool\``)}throw h.kind==="Param"?f("E0324",`\`hash\` cannot hash the type parameter \`${h.name}\``,e.pos,1,"a generic function body cannot hash a type parameter"):f("E0324",`\`hash\` needs a hashable value, found \`${b(h)}\``,e.pos,1,"hashable values are numbers, Bool, String, List, Map, Set, tuples and structs with a `hash` method")}if(s==="__time__now_ms"||s==="__time__now_secs")return this.expectArgs(t,0),R;if(s==="__time__sleep_ms"){this.expectArgs(t,1);let e=t.args[0];return this.unify(R,this.checkExpr(e,R),e.pos,"`time::sleep_ms` needs an `Int` number of milliseconds"),et}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(t,2);let r=t.args[0],i=t.args[1],a=this.checkExpr(r),p=L(a);if(p.kind==="List"){let e=this.checkExpr(i,p.elem);return this.unify(p.elem,e,i.pos,`the list contains \`${b(p.elem)}\``),et}if(p.kind==="Var"){let e=this.checkExpr(i);return this.constraints.push({kind:"push",list:a,value:e,pos:r.pos}),et}throw p.kind==="Param"?f("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${p.name}\``,r.pos,1,"a generic function body can only push to a value typed `List<T>`"):f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${b(p)}\``,r.pos,1,"call it as `push(list, value)`")}staticShapeOf(t){return this.tensorShapes.get(t)??null}staticShapeList(t){if(t.kind==="list"){let n=[];for(let s of t.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(t.kind==="ident"){let n=this.lookup(t.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(t,n,s){for(let r of t)if(r<=0)throw f("E0325",`tensor \`${n}\` shape mismatch: ${ut(t)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(t,n){let s=t.callee;if(!s.startsWith(te))return;let r=s.slice(te.length),i=t.args;if((r==="zeros"||r==="ones"||r==="filled")&&i.length===1){let a=this.staticShapeList(i[0]);a&&(this.validateStaticShape(a,r,i[0].pos),this.tensorShapes.set(t,a));return}if(r==="variable"&&i.length===3){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(t,a));return}if(r==="from_list"&&i.length===2){let a=this.staticShapeList(i[1]);a&&(this.validateStaticShape(a,r,i[1].pos),this.checkStaticElementCount(r,i[0],a,i[0].pos),this.tensorShapes.set(t,a));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p&&!qn(a,p))throw f("E0325",`tensor \`${r}\` shape mismatch: ${ut(a)} and ${ut(p)}`,t.pos,t.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");a?this.tensorShapes.set(t,a):p&&this.tensorShapes.set(t,p);return}if(r==="scale"&&i.length===2){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(t,a);return}if(r==="matmul"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeOf(i[1]);if(a&&p){if(a.length!==2||p.length!==2)throw f("E0325",`tensor \`matmul\` shape mismatch: ${ut(a)} and ${ut(p)} (both must be rank 2)`,t.pos,t.callee.length,"matmul needs two rank 2 matrices");if(a[1]!==p[0])throw f("E0325",`tensor \`matmul\` shape mismatch: ${ut(a)} and ${ut(p)} (inner dimensions ${a[1]} and ${p[0]} differ)`,t.pos,t.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(t,[a[0],p[1]])}return}if(r==="transpose"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`transpose\` shape mismatch: ${ut(a)} is rank ${a.length}, needs rank 2`,t.pos,t.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(t,[a[1],a[0]])}return}if(r==="reshape"&&i.length===2){let a=this.staticShapeOf(i[0]),p=this.staticShapeList(i[1]);if(p&&this.validateStaticShape(p,r,i[1].pos),a&&p){let e=Xe(a),d=Xe(p);if(e!==d)throw f("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${ut(a)} (${e} elements) to ${ut(p)} (${d} elements)`,t.pos,t.callee.length,"reshape needs the same number of elements")}p&&this.tensorShapes.set(t,p);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&i.length===1){let a=this.staticShapeOf(i[0]);a&&this.tensorShapes.set(t,a);return}if(r==="augment"&&i.length===1){let a=this.staticShapeOf(i[0]);if(a){if(a.length!==2)throw f("E0325",`tensor \`augment\` shape mismatch: ${ut(a)} is rank ${a.length}, needs rank 2`,t.pos,t.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(t,[a[0],a[1]+1])}return}if((r==="sum"||r==="mean")&&i.length===1){this.staticShapeOf(i[0])&&this.tensorShapes.set(t,[]);return}}checkStaticElementCount(t,n,s,r){if(n.kind!=="list")return;let i=Xe(s);if(n.elems.length!==i)throw f("E0325",`tensor \`${t}\` shape mismatch: list has ${n.elems.length} elements and shape ${ut(s)} needs ${i}`,r,t.length,"the list length must equal the product of the shape dimensions")}checkBinary(t,n){let s=t.op,r=n!==void 0&&L(n).kind==="Float";if(s==="&&"||s==="||"){let e=this.checkExpr(t.left,D);this.unify(D,e,t.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${b(e)}\` on the left`);let d=this.checkExpr(t.right,D);return this.unify(D,d,t.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${b(d)}\` on the right`),D}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let e=this.checkExpr(t.left,r?q:void 0),d=this.checkExpr(t.right,r?q:void 0),h=Wn(e),u=Wn(d);if(h||u){if(s==="%")throw f("E0307","`%` is not defined for `Tensor`",t.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(h&&u){let $=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",F=this.staticShapeOf(t.left),M=this.staticShapeOf(t.right);if(F&&M&&!qn(F,M))throw f("E0325",`tensor \`${$}\` shape mismatch: ${ut(F)} and ${ut(M)}`,t.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let I=this.unify(e,d,t.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(t,$),F?this.tensorShapes.set(t,F):M&&this.tensorShapes.set(t,M),I}if(s==="*"){if(h){let F=L(d);if(F.kind==="Float"||F.kind==="IntLit"){F.kind==="IntLit"&&this.unify(q,d,t.right.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale");let M=this.staticShapeOf(t.left);return M&&this.tensorShapes.set(t,M),e}throw f("E0307",`\`*\` between a Tensor and \`${b(d)}\` is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let $=L(e);if($.kind==="Float"||$.kind==="IntLit"){$.kind==="IntLit"&&this.unify(q,e,t.left.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale_rev");let F=this.staticShapeOf(t.right);return F&&this.tensorShapes.set(t,F),d}throw f("E0307",`\`*\` between \`${b(e)}\` and a Tensor is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let _=h?"left":"right";throw f("E0307",`\`${s}\` is not defined between a Tensor and \`${b(h?d:e)}\` on the ${_}`,t.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(q,e,t.left.pos),this.unify(q,d,t.right.pos));let m=this.unify(e,d,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${b(e)}\` and the right side is \`${b(d)}\``),x=L(m);if(x.kind==="Param")throw f("E0307",`\`${s}\` is not available for the type parameter \`${x.name}\``,t.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:m,pos:t.opPos}),s==="%"?R:m}let i=this.checkExpr(t.left),a=this.checkExpr(t.right,i),p=this.unify(i,a,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${b(i)}\` and the right side is \`${b(a)}\``);return this.constraints.push({kind:"binary",op:s,operand:p,pos:t.opPos}),D}checkConstraint(t){switch(t.kind){case"binary":{let n=L(t.operand);if(n.kind==="Error")return;let s=b(n),r=t.op;if(n.kind==="Param")throw f("E0307",`\`${r}\` is not available for the type parameter \`${n.name}\``,t.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||r==="+"&&n.kind==="String")return;let i=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw f("E0307",`\`${r}\` is not defined for \`${s}\``,t.pos,r.length,i)}if(r==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw f("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,t.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw f("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,t.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="List"||n.kind==="Map"||n.kind==="Set"||n.kind==="Tuple")return;throw f("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\`, lists, maps, sets and tuples, found \`${s}\``,t.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=L(t.operand);if(n.kind==="Param")throw f("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,t.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw f("E0307",`unary \`-\` is not defined for \`${b(n)}\``,t.pos,1,"unary `-` works on Int and Float")}case"print":{let n=L(t.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${b(n)}\``;throw f("E0301",`\`print\` cannot print a value of type ${s}`,t.pos,void 0,"`print` accepts Int, Float, Bool, String and printable tuples")}case"len":{let n=L(t.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,t.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):f("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${b(n)}\``,t.pos,3)}case"str":{let n=L(t.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error"||n.kind==="Tuple"&&this.isPrintableTuple(n))return;throw n.kind==="Param"?f("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `str` on a type parameter"):f("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\`, \`String\` and printable tuples, found \`${b(n)}\``,t.pos,3)}case"int":{let n=L(t.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `int` on a type parameter"):f("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${b(n)}\``,t.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=L(t.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?f("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,t.pos,5,"a generic function body cannot use `float` on a type parameter"):f("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${b(n)}\``,t.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=L(t.list);if(n.kind==="List"){this.unify(n.elem,t.value,t.pos,`the list contains \`${b(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw f("E0324",`\`push\` needs a \`List\` as its first argument, found \`${b(n)}\``,t.pos,1)}case"varUnit":{if(L(t.type).kind==="Unit")throw f("E0301",`variable \`${t.name}\` cannot have type \`Unit\``,t.pos,t.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=L(t.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!$e(t.sig.decl.body))throw f("E0312",`function \`${t.sig.name}\` can finish without returning a value of type \`${b(t.sig.returnType)}\``,t.sig.decl.name.pos,t.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot access field \`${t.field}\` on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot access field \`${t.field}\` on a value of type \`${b(n)}\``,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos);return}case"fieldAssign":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw f("E0320",`cannot assign to a field: \`${b(n)}\` is not a struct`,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw f("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos),this.unify(s,t.value,t.pos,`field \`${t.field}\` has type \`${b(s)}\``);return}case"indexRead":{let n=L(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw f("E0323",`cannot index into a value of the type parameter \`${n.name}\``,t.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw f("E0323",`only a \`List\` can be indexed, found \`${b(n)}\``,t.pos,1,"indexing works on `List` values only");this.unify(t.result,n.elem,t.pos);return}case"callReturn":{let n=Y(t.sig.returnType,t.map);this.unify(t.result,n,t.pos);return}}}checkMain(){let t=this.signatures.get("main");if(!t){let r=this.program.items[0];throw f("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(t.typeParams.length>0)throw f("E0317","`main` cannot have type parameters",t.decl.name.pos,4,"write `fn main() { ... }`");if(t.params.length!==0)throw f("E0317","`main` must not take parameters",t.decl.name.pos,4,"write `fn main() { ... }`");let n=L(t.returnType);n.kind==="Var"&&(n.instance=et);let s=L(t.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw f("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${b(t.returnType)}\``,t.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function $e(c){for(let t of c.stmts)if(Dn(t))return!0;return!1}function Dn(c){return c.kind==="return"?!0:c.kind==="if"&&c.else?"stmts"in c.else?$e(c.then)&&$e(c.else):$e(c.then)&&Dn(c.else):!1}function Wn(c){let t=L(c);return t.kind==="Struct"&&Vn(t.name)}function qn(c,t){if(c.length!==t.length)return!1;for(let n=0;n<c.length;n++)if(c[n]!==t[n])return!1;return!0}function ut(c){return"["+c.join(", ")+"]"}function Xe(c){let t=1;for(let n of c)t*=n;return t}function zn(c){return c.startsWith("List<")}function nt(c){return!c.startsWith("List<")||!c.endsWith(">")?null:c.slice(5,-1)}function Vs(c){let t=[],n=0,s=0;for(let r=0;r<c.length;r++){let i=c[r];i==="<"||i==="("?n++:i===">"||i===")"?n--:i===","&&n===0&&(t.push(c.slice(s,r)),s=r+1)}return t.push(c.slice(s)),t}function mt(c){return c.startsWith("Map<")&&c.endsWith(">")}function kt(c){return c.startsWith("Set<")&&c.endsWith(">")}function Pt(c){if(!mt(c))return null;let t=Vs(c.slice(4,-1));return t.length!==2?null:{key:t[0],value:t[1]}}function oe(c){return kt(c)?c.slice(4,-1):null}function Gn(c){return c==="Int"?0:c==="Float"?1:c==="String"?2:3}function Tt(c){return c.startsWith("fn(")}function Ht(c){if(!Tt(c))throw new Error(`internal error: ${c} is not a function type`);let t=(p,e)=>{let d=[],h=0,u=0;for(let m=0;m<p.length;m++){let x=p[m];x==="("||x==="<"?h++:x===")"||x===">"?h--:h===0&&p.startsWith(e,m)&&(d.push(p.slice(u,m)),m+=e.length-1,u=m+1)}return d.push(p.slice(u)),d},n=0,s=-1;for(let p=3;p<c.length;p++){let e=c[p];if(e==="("||e==="<")n++;else if(e===")"||e===">"){if(e===">"&&c[p-1]==="-")continue;if(e===")"&&n===0){s=p;break}n>0&&n--}}if(s<0||!c.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${c}`);let r=c.slice(3,s),i=r===""?[]:t(r,",").map(p=>p.trim()),a=c.slice(s+3).trim();return{params:i,ret:a}}function B(c){switch(c.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return c.type;case"call":return c.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":case"collection":return c.type;case"push":case"list_set":return"Unit"}}var g=127,k=126,X=124,ct=16,G=8,Wt=16,Mt=512,Ns={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",byte_at:"str_byte_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64","math.pow":"pow_f64","math.round":"round_f64","math.exp":"exp_f64","math.log":"log_f64","math.log10":"log10_f64","math.sin":"sin_f64","math.cos":"cos_f64","math.tan":"tan_f64","math.hypot":"hypot_f64",__time__now_ms:"time_now_ms",__time__now_secs:"time_now_secs"},Qe={str_split:{params:[g,g],results:[g]},str_join:{params:[g,g],results:[g]},str_trim:{params:[g],results:[g]},str_replace:{params:[g,g,g],results:[g]},str_contains:{params:[g,g],results:[g]},str_index_of:{params:[g,g],results:[k]},str_starts_with:{params:[g,g],results:[g]},str_ends_with:{params:[g,g],results:[g]},str_upper:{params:[g],results:[g]},str_lower:{params:[g],results:[g]},str_char_at:{params:[g,k],results:[g]},str_byte_at:{params:[g,k],results:[k]},from_codepoint:{params:[k],results:[g]},str_slice:{params:[g,k,k],results:[g]},list_index_of:{params:[g,k,g],results:[k]},list_sort:{params:[g,g],results:[g]},pow_f64:{params:[X,X],results:[X]},exp_f64:{params:[X],results:[X]},log_f64:{params:[X],results:[X]},log10_f64:{params:[X],results:[X]},sin_f64:{params:[X],results:[X]},cos_f64:{params:[X],results:[X]},tan_f64:{params:[X],results:[X]},hypot_f64:{params:[X,X],results:[X]},round_f64:{params:[X],results:[X]},random_f64:{params:[k],results:[X]},time_now_ms:{params:[],results:[k]},time_now_secs:{params:[],results:[k]},web_on_closure:{params:[k,g,g,g],results:[]},web_fetch:{params:[g,k,g,g],results:[]},web_set_timeout:{params:[k,g],results:[k]},web_set_interval:{params:[k,g],results:[k]},web_clear_timeout:{params:[k],results:[]},web_clear_interval:{params:[k],results:[]},web_paste_text:{params:[g],results:[]},io_args:{params:[],results:[g]}},Bs={Int:{name:"print_i64",params:[k],results:[]},Float:{name:"print_f64",params:[X],results:[]},Bool:{name:"print_bool",params:[g],results:[]},String:{name:"print_str",params:[g],results:[]}},it=class{constructor(){N(this,"bytes",[])}byte(t){this.bytes.push(t&255)}raw(t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}f64(t){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,t,!0);let s=new Uint8Array(n);for(let r of s)this.byte(r)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}str(t){let n=new TextEncoder().encode(t);this.uleb(n.length);for(let s of n)this.byte(s)}vec(t){this.uleb(t.length);for(let n of t)this.raw(n)}},H=class{constructor(){N(this,"b",[])}byte(t){this.b.push(t&255)}op(...t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let r=Number(s&0x7fn);s>>=7n;let i=(r&64)!==0,a=s===0n&&!i||s===-1n&&i;if(this.byte(a?r:r|128),a)break}}i32(t){this.byte(65),this.sleb(BigInt(t),32)}i64(t){this.byte(66),this.sleb(t,64)}lget(t){this.byte(32),this.uleb(t)}lset(t){this.byte(33),this.uleb(t)}gget(t){this.byte(35),this.uleb(t)}gset(t){this.byte(36),this.uleb(t)}call(t){this.byte(16),this.uleb(t)}br(t){this.byte(12),this.uleb(t)}brIf(t){this.byte(13),this.uleb(t)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}load8u(t=0){this.byte(45),this.uleb(0),this.uleb(t)}store8(t=0){this.byte(58),this.uleb(0),this.uleb(t)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(t){this.op(4,t)}elseOp(){this.byte(5)}end(){this.byte(11)}},Fe=["alloc","free_raw","retain","drop_string","str_hash","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure","map_new","map_hash","map_find","map_grow","map_insert","map_get","map_remove","map_len","map_collect"];function A(c,t){let n=[],s=0;for(;s<c.length;){let a=c[s],p=1;for(;s+p<c.length&&c[s+p]===a;)p++;let e=new it;e.uleb(p),e.byte(a),n.push(e.bytes),s+=p}let r=new it;r.vec(n),r.raw(t.b),r.byte(11);let i=new it;return i.uleb(r.bytes.length),i.raw(r.bytes),i.bytes}function Ps(c,t,n,s,r,i,a=!1){let p=[];{let e=new H;e.lget(0),e.i32(ct+7),e.op(106),e.i32(-8),e.op(113),e.lset(1),e.gget(2),e.lget(1),e.op(106),e.gset(2),a&&(e.gget(4),e.i64(1n),e.op(124),e.gset(4),e.gget(5),e.lget(1),e.op(173),e.op(124),e.gset(5)),e.lget(1),e.i32(3),e.op(118),e.lset(2),e.lget(2),e.i32(Mt-1),e.op(75),e.ifVoid(),e.i32(Mt-1),e.lset(2),e.end(),e.lget(2),e.lset(7),e.i32(0),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(7),e.i32(Mt),e.op(79),e.brIf(1),e.i32(Wt),e.lget(7),e.i32(2),e.op(116),e.op(106),e.load32(0),e.lset(8),e.i32(0),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(8),e.op(69),e.brIf(1),e.lget(8),e.load32(4),e.lget(1),e.op(79),e.ifVoid(),e.lget(8),e.lset(4),e.lget(3),e.op(69),e.ifVoid(),e.i32(Wt),e.lget(7),e.i32(2),e.op(116),e.op(106),e.lget(8),e.load32(12),e.store32(0),e.elseOp(),e.lget(3),e.lget(8),e.load32(12),e.store32(12),e.end(),e.br(4),e.end(),e.lget(8),e.lset(3),e.lget(8),e.load32(12),e.lset(8),e.br(0),e.end(),e.end(),e.lget(7),e.i32(1),e.op(106),e.lset(7),e.br(0),e.end(),e.end(),e.lget(4),e.op(69),e.ifVoid(),e.gget(0),e.lset(4),e.lget(4),e.lget(1),e.op(106),e.gset(0),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(75),e.ifVoid(),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(107),e.i32(65535),e.op(106),e.i32(16),e.op(118),e.op(64,0),e.op(26),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.lget(1),e.store32(4),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(0),e.store32(12),e.lget(4),e.i32(ct),e.op(106),e.op(15),e.end(),e.lget(4),e.load32(4),e.lget(1),e.op(107),e.lset(5),e.lget(5),e.i32(32),e.op(79),e.ifVoid(),e.lget(4),e.lget(1),e.store32(4),e.lget(4),e.lget(1),e.op(106),e.lset(6),e.lget(6),e.lget(5),e.store32(4),e.lget(6),e.i32(-1),e.store32(8),e.lget(5),e.i32(3),e.op(118),e.lset(7),e.lget(7),e.i32(Mt-1),e.op(75),e.ifVoid(),e.i32(Mt-1),e.lset(7),e.end(),e.lget(6),e.i32(Wt),e.lget(7),e.i32(2),e.op(116),e.op(106),e.load32(0),e.store32(12),e.i32(Wt),e.lget(7),e.i32(2),e.op(116),e.op(106),e.lget(6),e.store32(0),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(0),e.store32(12),e.lget(4),e.i32(ct),e.op(106),p.push(A([g,g,g,g,g,g,g,g],e))}{let e=new H;e.lget(0),e.i32(ct),e.op(107),e.lset(1),e.lget(1),e.i32(-1),e.store32(8),e.lget(1),e.load32(4),e.i32(3),e.op(118),e.lset(2),e.lget(2),e.i32(Mt-1),e.op(75),e.ifVoid(),e.i32(Mt-1),e.lset(2),e.end(),e.lget(1),e.i32(Wt),e.lget(2),e.i32(2),e.op(116),e.op(106),e.load32(0),e.store32(12),e.i32(Wt),e.lget(2),e.i32(2),e.op(116),e.op(106),e.lget(1),e.store32(0),p.push(A([g,g],e))}{let e=new H;e.lget(0),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.i32(ct),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.lget(0),e.op(15),e.end(),e.lget(0),e.i32(ct),e.op(107),e.lget(1),e.i32(1),e.op(106),e.store32(0),e.lget(0),p.push(A([g],e))}{let e=new H;e.lget(0),e.op(69),e.ifVoid(),e.op(15),e.end(),e.lget(0),e.i32(ct),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.op(15),e.end(),e.lget(1),e.i32(1),e.op(107),e.lset(1),e.lget(0),e.i32(ct),e.op(107),e.lget(1),e.store32(0),e.lget(1),e.op(69),e.ifVoid(),e.lget(0),e.call(c.free_raw),e.end(),p.push(A([g,g],e))}{let e=new H;e.lget(0),e.load32(0),e.op(173),e.lset(2),e.i64(0x14650fb0739d0383n),e.lset(3),e.i64(0n),e.lset(1),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(2),e.op(89),e.brIf(1),e.lget(3),e.lget(0),e.i32(4),e.op(106),e.lget(1),e.op(167),e.op(106),e.load8u(0),e.op(173),e.op(133),e.i64(0x100000001b3n),e.op(126),e.lset(3),e.lget(1),e.i64(1n),e.op(124),e.lset(1),e.br(0),e.end(),e.end(),e.lget(3),p.push(A([k,k,k],e))}{let e=new H;e.i32(0),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(3),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(3),e.op(106),e.lget(1),e.lget(3),e.op(106),e.load8u(0),e.store8(0),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),p.push(A([g],e))}{let e=new H;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(106),e.lset(5),a&&(e.gget(7),e.lget(5),e.op(173),e.op(124),e.gset(7)),e.lget(5),e.i32(5),e.op(106),e.call(c.alloc),e.lset(4),e.lget(4),e.i32(-8),e.op(106),e.i32(1),e.store32(0),e.lget(4),e.lget(5),e.store32(0),e.lget(4),e.i32(4),e.op(106),e.lget(0),e.i32(4),e.op(106),e.lget(2),e.call(c.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(2),e.op(106),e.lget(1),e.i32(4),e.op(106),e.lget(3),e.call(c.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),p.push(A([g,g,g,g],e))}{let e=new H;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.i32(0),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(4),e.op(106),e.load8u(4),e.lget(1),e.lget(4),e.op(106),e.load8u(4),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(4),e.i32(1),e.op(106),e.lset(4),e.br(0),e.end(),e.end(),e.i32(1),p.push(A([g,g,g],e))}{let e=new H;e.lget(0),e.i64(0n),e.op(83),e.lset(1),e.lget(1),e.ifResult(k),e.i64(0n),e.lget(0),e.op(125),e.op(5),e.lget(0),e.end(),e.lset(2),e.i32(1),e.lset(3),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(7),e.i64(10n),e.op(90),e.op(69),e.brIf(1),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),e.lget(3),e.lget(1),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(c.alloc),e.lset(4),e.lget(4),e.i32(-8),e.op(106),e.i32(1),e.store32(0),e.lget(4),e.lget(5),e.store32(0),e.lget(5),e.i32(3),e.op(106),e.lset(6),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(6),e.op(106),e.lget(7),e.i64(10n),e.op(130),e.op(167),e.i32(48),e.op(106),e.store8(0),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(6),e.i32(1),e.op(107),e.lset(6),e.lget(7),e.op(80),e.op(69),e.brIf(0),e.end(),e.end(),e.lget(1),e.ifVoid(),e.lget(4),e.i32(4),e.op(106),e.i32(45),e.store8(0),e.end(),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),p.push(A([g,k,g,g,g,g,k],e))}{let e=new H;e.lget(0),e.ifResult(g),e.i32(t),e.op(5),e.i32(n),e.end(),p.push(A([],e))}{let e=new H;e.i32(24),e.call(c.alloc),e.lset(1),e.lget(1),e.i32(-8),e.op(106),e.lget(0),e.store32(0),e.lget(1),e.i64(0n),e.store64(0),e.lget(1),e.i64(0n),e.store64(8),e.lget(1),e.i32(0),e.store32(16),e.lget(1),p.push(A([g],e))}{let e=new H;e.lget(0),e.load64(0),e.lset(2),e.lget(0),e.load64(8),e.lset(3),e.lget(2),e.lget(3),e.op(81),e.ifVoid(),e.lget(3),e.i64(0n),e.op(81),e.ifResult(k),e.i64(4n),e.elseOp(),e.lget(3),e.i64(2n),e.op(126),e.end(),e.lset(4),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.call(c.alloc),e.lset(5),e.lget(2),e.i64(0n),e.op(85),e.ifVoid(),e.lget(5),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.call(c.memcpy),e.end(),e.lget(0),e.load32(16),e.op(69),e.op(69),e.ifVoid(),e.lget(0),e.load32(16),e.call(c.free_raw),e.end(),e.lget(0),e.lget(5),e.store32(16),e.lget(0),e.lget(4),e.store64(8),e.end(),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.lget(2),e.i64(1n),e.op(124),e.store64(0),p.push(A([k,k,k,g],e))}{let e=new H;e.lget(0),e.load64(0),p.push(A([],e))}{let e=new H;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(1),e.lget(0),e.load64(0),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),p.push(A([],e))}{let e=new H;e.lget(0),e.load64(0),e.op(80),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load32(16),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),p.push(A([],e))}{let e=new H;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(85),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.i64(0n),e.call(c.list_push),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(4),e.op(83),e.op(69),e.brIf(1),e.lget(0),e.load32(16),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(5),e.i32(8),e.op(107),e.load64(0),e.store64(0),e.lget(4),e.i64(1n),e.op(125),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(2),e.store64(0),p.push(A([k,k,g],e))}{let e=new H;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(4),e.lget(4),e.load64(0),e.lset(2),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.i32(0),e.op(75),e.ifVoid(),e.lget(4),e.lget(4),e.i32(8),e.op(106),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.call(c.memcpy),e.end(),e.lget(0),e.lget(3),e.i64(1n),e.op(125),e.store64(0),e.lget(2),p.push(A([k,k,g],e))}{let e=new H;Qn(e),e.lget(0),e.lget(0),e.load32(G),e.op(17),e.uleb(s),e.uleb(0),e.lget(0),e.call(c.free_raw),p.push(A([g],e))}{let e=new H;e.i32(96),e.call(c.alloc),e.lset(4);for(let d of[0,8,16,24,32,40,48,56,64,72,80,88])e.lget(4),e.i64(0n),e.store64(d);e.lget(4),e.i32(-8),e.op(106),e.lget(3),e.store32(0),e.lget(4),e.lget(0),e.store64(48),e.lget(4),e.lget(1),e.store32(80),e.lget(4),e.lget(2),e.store32(84),e.lget(4),p.push(A([g],e))}{let e=new H;e.lget(0),e.load64(48),e.i64(3n),e.op(81),e.ifVoid(),e.lget(1),e.op(167),e.lget(0),e.load32(80),e.op(17),e.uleb(r),e.uleb(0),e.op(15),e.end(),e.lget(0),e.load64(48),e.i64(2n),e.op(81),e.ifVoid(),e.lget(1),e.op(167),e.load32(0),e.op(173),e.lset(5),e.i64(0x14650fb0739d0383n),e.lset(2),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),a&&(e.gget(9),e.i64(1n),e.op(124),e.gset(9)),e.lget(4),e.lget(5),e.op(89),e.brIf(1),e.lget(2),e.lget(1),e.op(167),e.i32(4),e.op(106),e.lget(4),e.op(167),e.op(106),e.load8u(0),e.op(173),e.op(133),e.i64(0x100000001b3n),e.op(126),e.lset(2),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(2),e.op(15),e.end(),e.lget(1),e.lset(2),e.lget(0),e.load64(48),e.i64(1n),e.op(81),e.ifVoid(),e.lget(2),e.i64(-9223372036854775808n),e.op(81),e.ifVoid(),e.i64(0n),e.lset(2),e.end(),e.end(),e.lget(2),e.lget(2),e.i64(30n),e.op(136),e.op(133),e.lset(2),e.lget(2),e.i64(0xbf58476d1ce4e5b9n),e.op(126),e.lset(2),e.lget(2),e.lget(2),e.i64(27n),e.op(136),e.op(133),e.lset(2),e.lget(2),e.i64(0x94d049bb133111ebn),e.op(126),e.lset(2),e.lget(2),e.lget(2),e.i64(31n),e.op(136),e.op(133),e.lset(2),e.lget(2),p.push(A([k,k,k,k],e))}{let e=new H;a&&(e.gget(10),e.i64(1n),e.op(124),e.gset(10));let d=(h,u)=>{e.lget(0),e.load64(16),e.op(167),e.lget(h),u&&(e.i64(1n),e.op(125)),e.i64(8n),e.op(126),e.op(167),e.op(106)};e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.load64(40),e.i64(1n),e.op(125),e.lset(2),e.lget(0),e.lget(1),e.call(c.map_hash),e.lget(2),e.op(131),e.lset(3),e.blockVoid(),e.loopVoid(),a&&(e.gget(8),e.i64(1n),e.op(124),e.gset(8)),e.lget(0),e.load64(32),e.op(167),e.lget(3),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(173),e.lset(4),e.lget(4),e.i64(0n),e.op(81),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.load64(48),e.i64(3n),e.op(81),e.ifResult(g),d(4,!0),e.load64(0),e.op(167),e.lget(1),e.op(167),e.lget(0),e.load32(84),e.op(17),e.uleb(i),e.uleb(0),e.elseOp(),e.lget(0),e.load64(48),e.i64(2n),e.op(81),e.ifResult(g),d(4,!0),e.load64(0),e.op(167),e.lget(1),e.op(167),e.call(c.eq),e.elseOp(),e.lget(0),e.load64(48),e.i64(1n),e.op(81),e.ifResult(g),d(4,!0),e.loadF64(0),e.lget(1),e.op(191),e.op(97),e.elseOp(),d(4,!0),e.load64(0),e.lget(1),e.op(81),e.end(),e.end(),e.end(),e.ifVoid(),e.lget(4),e.op(167),e.op(15),e.end(),e.lget(3),e.i64(1n),e.op(124),e.lget(2),e.op(131),e.lset(3),e.br(0),e.end(),e.end(),e.i32(0),p.push(A([k,k,k],e))}{let e=new H;e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.lget(0),e.load64(0),e.i64(1n),e.op(124),e.lget(0),e.load64(40),e.i64(3n),e.op(126),e.i64(4n),e.op(127),e.op(85),e.op(114),e.ifVoid(),e.lget(0),e.load64(40),e.i64(0n),e.op(81),e.ifResult(k),e.i64(8n),e.elseOp(),e.lget(0),e.load64(40),e.i64(2n),e.op(126),e.end(),e.lset(1),e.lget(1),e.i64(4n),e.op(126),e.op(167),e.call(c.alloc),e.lset(2),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(1),e.op(89),e.brIf(1),e.lget(2),e.lget(4),e.op(167),e.i32(4),e.op(108),e.op(106),e.i32(0),e.store32(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(1),e.i64(1n),e.op(125),e.lset(9),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.call(c.map_hash),e.lget(9),e.op(131),e.lset(8),e.blockVoid(),e.loopVoid(),e.lget(2),e.lget(8),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(2),e.lget(8),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(4),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(8),e.i64(1n),e.op(124),e.lget(9),e.op(131),e.lset(8),e.br(1),e.end(),e.end(),e.end(),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load64(32),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(3),e.call(c.free_raw),e.end(),e.lget(0),e.lget(2),e.op(173),e.store64(32),e.lget(0),e.lget(1),e.store64(40),a&&(e.lget(1),e.gget(11),e.op(85),e.ifVoid(),e.lget(1),e.gset(11),e.end()),e.end(),e.lget(0),e.load64(0),e.lget(0),e.load64(8),e.op(81),e.ifVoid(),e.lget(0),e.load64(8),e.i64(0n),e.op(81),e.ifResult(k),e.i64(4n),e.elseOp(),e.lget(0),e.load64(8),e.i64(2n),e.op(126),e.end(),e.lset(5),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.call(c.alloc),e.lset(6),e.lget(0),e.load64(16),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(6),e.lget(3),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.call(c.memcpy),e.lget(3),e.call(c.free_raw),e.end(),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.call(c.alloc),e.lset(7),e.lget(0),e.load64(24),e.op(167),e.lset(3),e.lget(3),e.ifVoid(),e.lget(7),e.lget(3),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.call(c.memcpy),e.lget(3),e.call(c.free_raw),e.end(),e.lget(0),e.lget(6),e.op(173),e.store64(16),e.lget(0),e.lget(7),e.op(173),e.store64(24),e.lget(0),e.lget(5),e.store64(8),e.end(),p.push(A([k,g,g,k,k,g,g,k,k],e))}{let e=new H;e.lget(0),e.call(c.map_grow),e.lget(0),e.lget(1),e.call(c.map_find),e.lset(4),e.lget(4),e.ifVoid(),e.lget(4),e.op(173),e.i64(1n),e.op(125),e.lset(5),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(8),e.lget(0),e.lget(8),e.store64(64),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(2),e.store64(0),e.i32(1),e.op(15),e.elseOp(),e.lget(0),e.load64(0),e.lset(5),e.lget(0),e.load64(16),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.load64(24),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(2),e.store64(0),e.lget(0),e.lget(5),e.i64(1n),e.op(124),e.store64(0),e.lget(0),e.load64(40),e.i64(1n),e.op(125),e.lset(7),e.lget(0),e.lget(1),e.call(c.map_hash),e.lget(7),e.op(131),e.lset(6),e.blockVoid(),e.loopVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(6),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(6),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(5),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(6),e.i64(1n),e.op(124),e.lget(7),e.op(131),e.lset(6),e.br(1),e.end(),e.end(),e.end(),e.i32(0),e.op(15),e.end(),e.i32(0),p.push(A([k,g,k,k,k,k],e))}{let e=new H;e.lget(0),e.lget(1),e.call(c.map_find),e.lset(2),e.lget(2),e.ifVoid(),e.lget(2),e.op(173),e.i64(1n),e.op(125),e.lset(3),e.lget(0),e.load64(24),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(4),e.lget(0),e.lget(4),e.store64(72),e.i32(1),e.op(15),e.end(),e.i32(0),p.push(A([g,k,k],e))}{let e=new H;e.lget(0),e.lget(1),e.call(c.map_find),e.lset(2),e.lget(2),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(2),e.op(173),e.i64(1n),e.op(125),e.lset(3),e.lget(0),e.load64(16),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.lget(7),e.store64(56),e.lget(0),e.load64(24),e.op(167),e.lget(3),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.lget(7),e.store64(64),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.i64(1n),e.op(124),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(1n),e.op(124),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(7),e.store64(0),e.lget(0),e.load64(24),e.op(167),e.lget(4),e.i64(1n),e.op(124),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(7),e.lget(0),e.load64(24),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(7),e.store64(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load64(40),e.lset(8),e.lget(8),e.i64(0n),e.op(85),e.ifVoid(),e.lget(8),e.i64(1n),e.op(125),e.lset(6),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(8),e.op(89),e.brIf(1),e.lget(0),e.load64(32),e.op(167),e.lget(4),e.op(167),e.i32(4),e.op(108),e.op(106),e.i32(0),e.store32(0),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.i64(0n),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(0),e.load64(0),e.op(89),e.brIf(1),e.lget(0),e.lget(0),e.load64(16),e.op(167),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.call(c.map_hash),e.lget(6),e.op(131),e.lset(5),e.blockVoid(),e.loopVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(5),e.op(167),e.i32(4),e.op(108),e.op(106),e.load32(0),e.op(69),e.ifVoid(),e.lget(0),e.load64(32),e.op(167),e.lget(5),e.op(167),e.i32(4),e.op(108),e.op(106),e.lget(4),e.i64(1n),e.op(124),e.op(167),e.store32(0),e.br(2),e.elseOp(),e.lget(5),e.i64(1n),e.op(124),e.lget(6),e.op(131),e.lset(5),e.br(1),e.end(),e.end(),e.end(),e.lget(4),e.i64(1n),e.op(124),e.lset(4),e.br(0),e.end(),e.end(),e.end(),e.i32(1),p.push(A([g,k,k,k,k,k,k],e))}{let e=new H;e.lget(0),e.load64(0),p.push(A([],e))}{let e=new H;e.i32(0),e.call(c.list_new),e.lset(3),e.lget(0),e.load64(0),e.lset(4),e.i64(0n),e.lset(5),e.blockVoid(),e.loopVoid(),e.lget(5),e.lget(4),e.op(89),e.brIf(1),e.lget(1),e.ifResult(k),e.lget(0),e.load64(24),e.elseOp(),e.lget(0),e.load64(16),e.end(),e.op(167),e.lget(5),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),e.lset(6),e.lget(2),e.ifVoid(),e.lget(6),e.i64(0n),e.op(82),e.ifVoid(),e.lget(6),e.op(167),e.call(c.retain),e.op(173),e.lset(6),e.end(),e.end(),e.lget(3),e.lget(6),e.call(c.list_push),e.lget(5),e.i64(1n),e.op(124),e.lset(5),e.br(0),e.end(),e.end(),e.lget(3),p.push(A([g,k,k,k],e))}return p}function gt(c,t){return t.structs.some(n=>n.name===c)}function wt(c,t){return t.enums.some(n=>n.name===c)}function dt(c,t){return c==="String"||c.startsWith("List<")||mt(c)||kt(c)||gt(c,t)||wt(c,t)||Tt(c)}function le(c,t){switch(c){case"Int":return k;case"Float":return X;case"Bool":return g;case"String":return g;case"Unit":return null;default:return dt(c,t)?g:null}}function It(c,t){return c.structs.find(n=>n.name===t)??null}function qt(c,t){return c.enums.find(n=>n.name===t)??null}function Zn(c,t){let n=It(c,t);if(!n)throw new Error(`internal error: unknown struct ${t}`);return Math.max(G,n.fields.length*G)}function xe(c,t,n){let s=It(c,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let r=s.fields.findIndex(i=>i.name===n);if(r<0)throw new Error(`internal error: unknown field ${t}.${n}`);return r*G}function Ms(c,t,n){let s=It(c,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let r=s.fields.find(i=>i.name===n);if(!r)throw new Error(`internal error: unknown field ${t}.${n}`);return r.type}function Ve(c,t){let n=qt(c,t);if(!n)throw new Error(`internal error: unknown enum ${t}`);let s=Math.max(0,...n.variants.map(r=>r.fields.length));return G*(1+s)}function ye(c,t){if(c==="Int"||c==="Float"||c==="Bool"||c==="Unit"||c==="String")return null;if(c.startsWith("List<")){let n=nt(c);return n===null?`the Wasm back end does not support the type \`${c}\``:ye(n,t)}if(mt(c)){let n=Pt(c);return n?ye(n.key,t)??ye(n.value,t):`the Wasm back end does not support the type \`${c}\``}if(kt(c)){let n=oe(c);return n===null?`the Wasm back end does not support the type \`${c}\``:ye(n,t)}return gt(c,t)||wt(c,t)||Tt(c)?null:`the Wasm back end does not support \`${c}\``}function Cs(c){let t=(i,a)=>{throw f("E0401",a,i,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(i,a)=>{let p=ye(i,c);p&&t(a,p)},s=i=>{switch(i.kind){case"string":case"int":case"float":case"bool":return;case"var":n(i.type,i.pos);return;case"call":n(i.type,i.pos);for(let a of i.args)s(a);return;case"closure":n(i.fnType,i.pos),n(i.type,i.pos);for(let a of i.captures)n(a.type,i.pos),s(a.value);return;case"call_fn":n(i.fnType,i.pos),n(i.type,i.pos),s(i.callee);for(let a of i.args)s(a);return;case"map":case"filter":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),i.kind==="map"&&n(i.outType,i.pos),s(i.list),s(i.fn);return;case"fold":n(i.fnType,i.pos),n(i.elemType,i.pos),n(i.accType,i.pos),n(i.type,i.pos),s(i.list),s(i.init),s(i.fn);return;case"print":n(i.argType,i.pos),s(i.arg);return;case"unary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.operand);return;case"binary":n(i.type,i.pos),n(i.operandType,i.pos),s(i.left),s(i.right);return;case"builtin":if(i.name==="__time__sleep_ms")throw f("E0401","the `time::sleep_ms` function works only in native builds",i.pos,1,"build or run this program with the default native target (std/time::sleep_ms uses nanosleep; the Wasm backend supports now_ms, now_secs and the pure date helpers)");n(i.type,i.pos);for(let a of i.argTypes)n(a,i.pos);for(let a of i.args)s(a);return;case"struct_lit":n(i.type,i.pos);for(let a of i.fields)n(a.type,i.pos),s(a.value);return;case"field":n(i.type,i.pos),s(i.base);return;case"variant":n(i.type,i.pos);for(let a of i.args)s(a);return;case"try":n(i.enumName,i.pos),n(i.type,i.pos),s(i.expr);return;case"match":n(i.scrutineeType,i.pos),n(i.type,i.pos),s(i.scrutinee);for(let a of i.arms){for(let p of a.bindings)n(p.type,i.pos);s(a.body)}return;case"list":n(i.type,i.pos),n(i.elemType,i.pos);for(let a of i.elems)s(a);return;case"index":n(i.baseType,i.pos),n(i.elemType,i.pos),n(i.type,i.pos),s(i.base),s(i.index);return;case"list_set":n(B(i.list),i.pos),n(i.elemType,i.pos),s(i.list),s(i.index),s(i.value);return;case"if_expr":n(i.type,i.pos),s(i.cond),s(i.thenExpr),s(i.elseExpr);return;case"push":n(B(i.list),i.pos),n(i.elemType,i.pos),s(i.list),s(i.value);return;case"collection":n(i.type,i.pos),n(i.keyType,i.pos),n(i.valueType,i.pos),i.base&&s(i.base);for(let a of i.args)s(a);return;case"web":n(i.type,i.pos);for(let a of i.args)s(a);return;case"io":if(i.op==="args"){n(i.type,i.pos);for(let a of i.args)s(a);return}throw f("E0401","the `io` module works only in native builds",i.pos,1,"build or run this program with the default native target (std/io reads files, stdin and environment variables; the Wasm backend supports only io::args)")}},r=i=>{for(let a of i.stmts)switch(a.kind){case"let":n(a.type,a.pos),s(a.init);break;case"assign":n(a.type,a.pos),s(a.value);break;case"field_assign":n(a.fieldType,a.pos),s(a.target),s(a.value);break;case"if":s(a.cond),r(a.then),a.else&&r(a.else);break;case"while":s(a.cond),r(a.body);break;case"for":n(B(a.iterable),a.pos),s(a.iterable),r(a.body);break;case"return":n(a.valueType,a.pos),a.value&&s(a.value);break;case"expr":s(a.expr);break;default:break}};for(let i of c.functions){n(i.returnType,i.pos);for(let a of i.params)n(a.type,i.pos);r(i.body)}}var Ye=class{constructor(t,n){N(this,"fn");N(this,"w",new it);N(this,"locals",[]);N(this,"paramCount");N(this,"scopes",[]);N(this,"scopeVars",[]);N(this,"labels",[]);N(this,"ctx");N(this,"mod");this.fn=t;let r=(t.captures?.length??0)>0?1:0;this.paramCount=r+t.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let i=0;i<t.params.length;i++)this.scopes[0].set(t.params[i].name,r+i);if(t.captures)for(let i=0;i<t.captures.length;i++){let a=t.captures[i],p=this.declareTemp(a.type);this.getLocal(0);let e=G*(2+i);a.type==="Int"?this.w.load64(e):a.type==="Float"?this.w.loadF64(e):this.w.load32(e),this.setLocal(p),this.scopes[0].set(a.name,p)}}op(...t){this.w.raw(t)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(t){let n=le(t,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${t}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(t,n){let s=le(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(t,r),r}bindVar(t,n){let s=this.bind(t,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s!==void 0)return s}throw new Error(`internal error: variable ${t} not found in Wasm back end`)}labelDepth(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(t){this.op(33),this.w.uleb(t)}getLocal(t){this.op(32),this.w.uleb(t)}i32(t){this.op(65),this.w.sleb(BigInt(t),32)}i64(t){this.op(66),this.w.sleb(t,64)}brIf(t){this.op(13),this.w.uleb(t)}br(t){this.op(12),this.w.uleb(t)}ifResult(t){this.op(4,t)}elseOp(){this.op(5)}isHeap(t){return dt(t,this.mod)}callHelper(t){this.op(16),this.w.uleb(this.ctx.helperIndex(t))}dropTop(t){this.isHeap(t)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(t)))}cloneTop(t){this.isHeap(t)&&(gt(t,this.mod)||wt(t,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(t))):this.callHelper("retain"))}releaseVars(t){for(let n=t.length-1;n>=0;n--){let s=t[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let t=this.scopeVars[this.scopeVars.length-1];t&&this.releaseVars(t)}releaseScopesAbove(t){for(let n=this.scopeVars.length-1;n>=t;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let t=this.scopeVars.length-1;t>=0;t--)this.releaseVars(this.scopeVars[t])}block(t){this.pushScope();for(let n of t.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(t){t==="Int"?this.w.load64(0):t==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(t){t==="Int"?this.w.store64(0):t==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=B(t.base);this.w.load32(xe(this.mod,n,t.field));return}throw new Error(`internal error: expression of kind ${t.kind} is not a struct lvalue`)}stampKind(t,n){n&&(this.getLocal(t),this.op(65),this.w.sleb(-8n,32),this.op(106),this.op(65),this.w.sleb(BigInt(n),32),this.w.store32(0))}gcMaybe(){this.op(16),this.w.uleb(this.ctx.gcMaybeIndex())}emitFieldAddress(t){this.emitBaseStructPtr(t.base);let n=B(t.base),s=xe(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(t){return t.kind==="var"?!0:t.kind==="field"?this.isBorrowableBase(t.base):!1}emitBorrowedHeapPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=B(t.base),s=xe(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${t.kind} is not a borrowed heap pointer`)}emitIndexAddress(t,n,s=!0){s&&(this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(t),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end()),this.getLocal(t),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(t){switch(t.kind){case"let":{this.expr(t.init);let n=this.bindVar(t.name,t.type);this.setLocal(n);return}case"assign":{let n=this.lookup(t.name);if(this.isHeap(t.type)){this.expr(t.value);let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.type),this.getLocal(s),this.setLocal(n)}else this.expr(t.value),this.setLocal(n);return}case"field_assign":{if(t.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(t.value);let n=this.declareTemp(t.fieldType);this.setLocal(n),this.emitFieldAddress(t.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(s),this.isHeap(t.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(t.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(t.fieldType);return}case"if":{this.expr(t.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(t.then),t.else&&(this.op(5),this.block(t.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.gcMaybe(),this.expr(t.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(t.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(t.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,B(t.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.gcMaybe(),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let i=t.varType;this.isHeap(i)?(this.w.load32(0),this.cloneTop(i)):this.emitLoadAt(i);let a=this.bindVar(t.varName,t.varType);this.setLocal(a);for(let p of t.body.stmts)this.stmt(p);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(t.value===null)this.releaseAllScopes(),this.op(15);else if(t.valueType==="Unit")this.expr(t.value),this.releaseAllScopes(),this.op(15);else{this.expr(t.value);let n=this.declareTemp(t.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(t.expr),B(t.expr)!=="Unit"&&(this.isHeap(B(t.expr))?this.dropTop(B(t.expr)):this.op(26));return}}}callImport(t){this.op(16),this.w.uleb(this.ctx.importIndex(t))}binary(t){let n=t.op;if(n==="&&"){this.expr(t.left),this.op(4,g),this.expr(t.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(t.left),this.op(4,g,65),this.w.sleb(1n,32),this.op(5),this.expr(t.right),this.op(11);return}let s=t.operandType;if(s==="String"){this.expr(t.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(t.right);let i=this.declareTemp("String");if(this.setLocal(i),this.getLocal(r),this.getLocal(i),n==="+"){this.callHelper("concat");let a=this.declareTemp("String");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let a=this.declareTemp("Bool");this.setLocal(a),this.getLocal(r),this.dropTop("String"),this.getLocal(i),this.dropTop("String"),this.getLocal(a);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(t.left),this.expr(t.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[n]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[n]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(t){this.expr(t.scrutinee);let n=this.declareTemp(t.scrutineeType);this.setLocal(n);let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type)),this.op(2,64);for(let r of t.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let a=0;a<r.bindings.length;a++){let p=r.bindings[a];if(p.name==="_")continue;this.getLocal(n);let e=G*(1+a);this.isHeap(p.type)?(this.w.load32(e),this.cloneTop(p.type)):(e!==0&&(this.op(65),this.w.sleb(BigInt(e),32),this.op(106)),this.emitLoadAt(p.type));let d=this.bindVar(p.name,p.type);this.setLocal(d)}let i=B(r.body);this.expr(r.body),s===null?(i!=="Unit"&&(this.isHeap(i)?this.dropTop(i):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(t.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(t){let n=t.name,s=t.args,r=t.argTypes,i=h=>{this.expr(s[h]);let u=this.declareTemp("String");return this.setLocal(u),u},a=h=>{this.expr(s[h]);let u=this.declareTemp("Int");return this.setLocal(u),u},p=h=>{this.expr(s[h]);let u=this.declareTemp("Float");return this.setLocal(u),u},e=h=>{this.getLocal(h),this.dropTop("String")},d=(h,u)=>{let m=[];for(let _=0;_<u;_++)m.push(i(_));for(let _ of m)this.getLocal(_);this.callImport(h);let x=this.declareTemp(t.type);this.setLocal(x);for(let _=m.length-1;_>=0;_--)e(m[_]);this.getLocal(x)};if(n==="split")return d("str_split",2),!0;if(n==="join"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=i(1);this.getLocal(h),this.getLocal(u),this.callImport("str_join");let m=this.declareTemp("String");return this.setLocal(m),e(u),this.getLocal(h),this.dropTop(r[0]),this.getLocal(m),!0}if(n==="trim"||n==="upper"||n==="lower")return d(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return d("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let h=i(0),u=i(1);this.getLocal(h),this.getLocal(u),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let m=this.declareTemp("Bool");return this.setLocal(m),e(u),e(h),this.getLocal(m),!0}if(n==="parse_int"||n==="parse_float"){let h=n==="parse_int",u=i(0);this.getLocal(u),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let m=this.declareTemp("Bool");this.setLocal(m);let x=t.type;this.op(65),this.w.sleb(BigInt(Ve(this.mod,x)),32),this.callHelper("alloc");let _=this.declareTemp(x);return this.setLocal(_),this.stampKind(_,this.ctx.typeKind(x)),this.getLocal(_),this.getLocal(m),this.op(69),this.w.store32(0),this.getLocal(m),this.ifVoid(),this.getLocal(_),this.i32(G),this.op(106),this.getLocal(u),this.callImport(h?"parse_i64":"parse_f64"),h?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(_),this.i32(G),this.op(106),this.i32(this.ctx.literalPtr(h?"invalid integer":"invalid float")),this.w.store32(0),this.end(),e(u),this.getLocal(_),!0}if(n==="parse_int_or"||n==="parse_float_or"){let h=n==="parse_int_or",u=i(0);this.getLocal(u),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let m=this.declareTemp("Bool");this.setLocal(m),this.getLocal(m),this.ifResult(h?k:X),this.getLocal(u),this.callImport(h?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let x=this.declareTemp(h?"Int":"Float");return this.setLocal(x),e(u),this.getLocal(x),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let h=i(0),u=a(1);this.getLocal(h),this.getLocal(u),this.callImport("str_char_at");let m=this.declareTemp("String");return this.setLocal(m),e(h),this.getLocal(m),!0}if(n==="byte_at"){let h=i(0),u=a(1);this.getLocal(h),this.getLocal(u),this.callImport("str_byte_at");let m=this.declareTemp("Int");return this.setLocal(m),e(h),this.getLocal(m),!0}if(n==="contains"||n==="index_of"){if(r[0]==="String"){let E=i(0),$=i(1);this.getLocal(E),this.getLocal($),this.callImport(n==="contains"?"str_contains":"str_index_of");let F=n==="contains"?"Bool":"Int",M=this.declareTemp(F);return this.setLocal(M),e($),e(E),this.getLocal(M),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]);this.expr(s[1]);let m=this.declareTemp(u);this.setLocal(m),this.getLocal(h),this.getLocal(m),u==="Float"?this.op(189):(u==="Bool"||this.isHeap(u))&&this.op(173);let x=u==="Int"||u==="IntLit"?0:u==="Float"?1:u==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(x),32),this.callImport("list_index_of");let _=this.declareTemp("Int");return this.setLocal(_),this.isHeap(u)&&(this.getLocal(m),this.dropTop(u)),this.getLocal(h),this.dropTop(r[0]),n==="index_of"?(this.getLocal(_),!0):(this.getLocal(_),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(r[0]==="String"){let F=i(0),M=a(1),I=a(2);this.getLocal(F),this.getLocal(M),this.getLocal(I),this.callImport("str_slice");let w=this.declareTemp("String");return this.setLocal(w),e(F),this.getLocal(w),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]),m=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.expr(s[1]),this.setLocal(m);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.expr(s[2]),this.setLocal(x),this.getLocal(m),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(m),this.end(),this.getLocal(x),this.getLocal(h),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(h),this.callHelper("list_len"),this.setLocal(x),this.end(),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let _=this.declareTemp(r[0]);this.setLocal(_);let E=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.getLocal(m),this.setLocal(E),this.blockVoid(),this.loopVoid(),this.getLocal(E),this.getLocal(x),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,E,u);return this.emitPushListElem(_,$,u),this.getLocal(E),this.i64(1n),this.op(124),this.setLocal(E),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(_),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]);if(n==="pop")this.getLocal(h),this.callHelper("list_pop");else{let x=a(1);if(n==="remove_at")this.getLocal(h),this.getLocal(x),this.callHelper("list_remove");else{this.expr(s[2]);let _=this.declareTemp(u);return this.setLocal(_),this.getLocal(h),this.getLocal(x),this.getLocal(_),u==="Float"?this.op(189):(u==="Bool"||this.isHeap(u))&&this.op(173),this.callHelper("list_insert"),this.getLocal(h),this.dropTop(r[0]),!0}}u==="Float"?this.op(191):(u==="Bool"||this.isHeap(u))&&this.op(167);let m=this.declareTemp(u);return this.setLocal(m),this.getLocal(h),this.dropTop(r[0]),this.getLocal(m),!0}if(n==="reverse"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let m=this.declareTemp(r[0]);this.setLocal(m);let x=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.getLocal(h),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(x),this.blockVoid(),this.loopVoid(),this.getLocal(x),this.i64(0n),this.op(83),this.brIf(1);let _=this.emitLoadListElem(h,x,u);return this.emitPushListElem(m,_,u),this.getLocal(x),this.i64(1n),this.op(125),this.setLocal(x),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(m),!0}if(n==="sort"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]),m=u==="Int"||u==="IntLit"?0:u==="Float"?1:2;this.getLocal(h),this.op(65),this.w.sleb(BigInt(m),32),this.callImport("list_sort");let x=this.declareTemp(r[0]);return this.setLocal(x),this.getLocal(h),this.dropTop(r[0]),this.getLocal(x),!0}if(n==="find"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]);this.expr(s[1]);let m=r[1],x=this.declareTemp(m);this.setLocal(x);let _=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.i64(-1n),this.setLocal(_);let E=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.i64(0n),this.setLocal(E),this.blockVoid(),this.loopVoid(),this.getLocal(E),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,E,u);this.callClosure(x,m,[{idx:$,type:u}]);let F=this.declareTemp("Bool");return this.setLocal(F),this.isHeap(u)&&(this.getLocal($),this.dropTop(u)),this.getLocal(F),this.ifVoid(),this.getLocal(E),this.setLocal(_),this.br(2),this.end(),this.getLocal(E),this.i64(1n),this.op(124),this.setLocal(E),this.br(0),this.end(),this.end(),this.getLocal(x),this.dropTop(m),this.getLocal(h),this.dropTop(r[0]),this.getLocal(_),!0}if(n==="sort_by"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let u=nt(r[0]);this.expr(s[1]);let m=r[1],x=this.declareTemp(m);this.setLocal(x),this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(r[0])),32),this.callHelper("list_new");let _=this.declareTemp(r[0]);this.setLocal(_);let E=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.i64(0n),this.setLocal(E),this.blockVoid(),this.loopVoid(),this.getLocal(E),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,E,u);this.emitPushListElem(_,$,u),this.getLocal(E),this.i64(1n),this.op(124),this.setLocal(E),this.br(0),this.end(),this.end();let F=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.getLocal(_),this.callHelper("list_len"),this.setLocal(F);let M=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let I=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let w=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let v=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let O=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let V=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let Z=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let W=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let J=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let C=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let tt=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let Ct=this.declareTemp("Int");this.locals[this.locals.length-1]=g;let vt=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let rt=this.declareTemp("Int");this.locals[this.locals.length-1]=k;let we=this.declareTemp("Bool"),St=vt,Lt=rt;u==="Float"?(St=this.declareTemp("Float"),Lt=this.declareTemp("Float")):(u==="Bool"||this.isHeap(u))&&(St=this.declareTemp(u),Lt=this.declareTemp(u));let Rt=(Q,ht,ve)=>{this.getLocal(ve),this.getLocal(ht),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(Ct),this.getLocal(Ct),this.getLocal(Q),this.w.load64(0),this.w.store64(0)},Ot=(Q,ht)=>{this.getLocal(M),this.getLocal(Q),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(ht)};return this.getLocal(F),this.i64(1n),this.op(85),this.ifVoid(),this.getLocal(_),this.w.load32(16),this.setLocal(M),this.getLocal(F),this.i64(8n),this.op(126),this.op(167),this.callHelper("alloc"),this.setLocal(I),this.i64(1n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(F),this.op(89),this.brIf(1),this.i64(0n),this.setLocal(v),this.blockVoid(),this.loopVoid(),this.getLocal(v),this.getLocal(F),this.op(89),this.brIf(1),this.getLocal(v),this.getLocal(w),this.op(124),this.setLocal(O),this.getLocal(O),this.getLocal(F),this.op(85),this.ifVoid(),this.getLocal(F),this.setLocal(O),this.end(),this.getLocal(v),this.getLocal(w),this.getLocal(w),this.op(124),this.op(124),this.setLocal(V),this.getLocal(V),this.getLocal(F),this.op(85),this.ifVoid(),this.getLocal(F),this.setLocal(V),this.end(),this.getLocal(v),this.setLocal(Z),this.getLocal(O),this.setLocal(W),this.getLocal(v),this.setLocal(J),this.blockVoid(),this.loopVoid(),this.getLocal(Z),this.getLocal(O),this.op(89),this.brIf(1),this.getLocal(W),this.getLocal(V),this.op(89),this.brIf(1),Ot(Z,C),Ot(W,tt),this.getLocal(C),this.w.load64(0),this.setLocal(vt),this.getLocal(tt),this.w.load64(0),this.setLocal(rt),u==="Float"?(this.getLocal(vt),this.op(191),this.setLocal(St),this.getLocal(rt),this.op(191),this.setLocal(Lt)):u==="Bool"||this.isHeap(u)?(this.getLocal(vt),this.op(167),this.setLocal(St),this.getLocal(rt),this.op(167),this.setLocal(Lt)):(this.getLocal(vt),this.setLocal(St),this.getLocal(rt),this.setLocal(Lt)),this.callClosure(x,m,[{idx:Lt,type:u},{idx:St,type:u}]),this.setLocal(we),this.getLocal(we),this.ifVoid(),Rt(tt,J,I),this.getLocal(W),this.i64(1n),this.op(124),this.setLocal(W),this.elseOp(),Rt(C,J,I),this.getLocal(Z),this.i64(1n),this.op(124),this.setLocal(Z),this.end(),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(Z),this.getLocal(O),this.op(89),this.brIf(1),Ot(Z,C),Rt(C,J,I),this.getLocal(Z),this.i64(1n),this.op(124),this.setLocal(Z),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.blockVoid(),this.loopVoid(),this.getLocal(W),this.getLocal(V),this.op(89),this.brIf(1),Ot(W,tt),Rt(tt,J,I),this.getLocal(W),this.i64(1n),this.op(124),this.setLocal(W),this.getLocal(J),this.i64(1n),this.op(124),this.setLocal(J),this.br(0),this.end(),this.end(),this.getLocal(v),this.getLocal(w),this.getLocal(w),this.op(124),this.op(124),this.setLocal(v),this.br(0),this.end(),this.end(),this.getLocal(M),this.getLocal(I),this.getLocal(F),this.i64(8n),this.op(126),this.op(167),this.callHelper("memcpy"),this.getLocal(w),this.i64(2n),this.op(126),this.setLocal(w),this.br(0),this.end(),this.end(),this.getLocal(I),this.callHelper("free_raw"),this.end(),this.getLocal(x),this.dropTop(m),this.getLocal(h),this.dropTop(r[0]),this.getLocal(_),!0}if(n.startsWith("math.")){let h=n.slice(5);if(h==="sqrt"||h==="floor"||h==="ceil"||h==="trunc")return this.expr(s[0]),this.op(h==="sqrt"?159:h==="floor"?156:h==="ceil"?155:157),!0;if(h==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(h==="pow"||h==="hypot"||h==="exp"||h==="log"||h==="log10"||h==="sin"||h==="cos"||h==="tan"){let u=p(0);if(h==="pow"||h==="hypot"){let m=p(1);this.getLocal(u),this.getLocal(m)}else this.getLocal(u);return this.callImport(`${h}_f64`),!0}if(h==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let u=this.declareTemp("Int");this.setLocal(u),this.getLocal(u),this.i64(0n),this.op(83),this.ifResult(k),this.i64(0n),this.getLocal(u),this.op(125),this.elseOp(),this.getLocal(u),this.end()}return!0}if(h==="min"||h==="max"){let u=r[0]==="Float"?"Float":"Int",m=u==="Float"?p(0):a(0),x=u==="Float"?p(1):a(1);return this.getLocal(m),this.getLocal(x),this.getLocal(m),this.getLocal(x),u==="Float"?this.op(h==="min"?99:100):this.op(h==="min"?83:85),this.op(27),!0}if(h==="clamp"){let u=r[0]==="Float"?"Float":"Int",m=u==="Float"?p(0):a(0),x=u==="Float"?p(1):a(1),_=u==="Float"?p(2):a(2),E=u==="Float"?X:k;return this.getLocal(m),this.getLocal(x),this.op(u==="Float"?99:83),this.ifResult(E),this.getLocal(x),this.elseOp(),this.getLocal(m),this.getLocal(_),this.op(u==="Float"?100:85),this.ifResult(E),this.getLocal(_),this.elseOp(),this.getLocal(m),this.end(),this.end(),!0}if(h==="sign"){if(r[0]==="Float"){this.expr(s[0]);let u=this.declareTemp("Float");this.setLocal(u),this.getLocal(u),this.op(68),this.w.f64(0),this.op(99),this.ifResult(X),this.op(68),this.w.f64(-1),this.elseOp(),this.getLocal(u),this.op(68),this.w.f64(0),this.op(100),this.ifResult(X),this.op(68),this.w.f64(1),this.elseOp(),this.op(68),this.w.f64(0),this.end(),this.end()}else{this.expr(s[0]);let u=this.declareTemp("Int");this.setLocal(u),this.getLocal(u),this.i64(0n),this.op(83),this.ifResult(k),this.i64(-1n),this.elseOp(),this.getLocal(u),this.i64(0n),this.op(85),this.ifResult(k),this.i64(1n),this.elseOp(),this.i64(0n),this.end(),this.end()}return!0}return!1}if(n==="__time__now_ms"||n==="__time__now_secs")return this.callImport(n==="__time__now_ms"?"time_now_ms":"time_now_secs"),!0;if(n==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let h=this.declareTemp("Int");this.setLocal(h),this.getLocal(h),this.i64(0n),this.op(83),this.ifResult(k),this.i64(0n),this.getLocal(h),this.op(125),this.elseOp(),this.getLocal(h),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let h=r[0]==="Float"?"Float":"Int",u=h==="Float"?p(0):a(0),m=h==="Float"?p(1):a(1);return this.getLocal(u),this.getLocal(m),this.getLocal(u),this.getLocal(m),h==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let h=p(0),u=p(1);return this.getLocal(h),this.getLocal(u),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(t){if(t.name==="panic"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(t.name==="eq"){let s=t.argTypes[0];this.expr(t.args[0]);let r=this.declareTemp(s);this.setLocal(r),this.expr(t.args[1]);let i=this.declareTemp(s);this.setLocal(i),this.getLocal(r),this.getLocal(i),s==="Int"?this.op(81):s==="Float"?this.op(97):s==="Bool"?this.op(70):s==="String"?this.callHelper("eq"):s==="Unit"?this.i32(1):(this.op(16),this.w.uleb(this.ctx.eqIndex(s)));let a=this.declareTemp("Bool");this.setLocal(a),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s),this.getLocal(i),this.dropTop(s)),this.getLocal(a);return}if(t.name==="hash"){let s=t.argTypes[0];this.expr(t.args[0]);let r=this.declareTemp(s);this.setLocal(r),s==="Int"?this.getLocal(r):s==="Float"?(this.getLocal(r),this.op(189)):s==="Bool"?(this.getLocal(r),this.op(173)):s==="String"?(this.getLocal(r),this.callHelper("str_hash")):s==="Unit"?this.i64(0n):(this.getLocal(r),this.op(16),this.w.uleb(this.ctx.hashIndex(s)));let i=this.declareTemp("Int");this.setLocal(i),this.isHeap(s)&&(this.getLocal(r),this.dropTop(s)),this.getLocal(i);return}if(this.extendedBuiltin(t))return;let n=t.argTypes[0];if(t.name==="assert"){this.expr(t.args[0]),this.op(69),this.op(4,64),t.args[1]?this.expr(t.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(t.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(t.name==="len"){let s=this.isBorrowableBase(t.args[0]);s?this.emitBorrowedHeapPtr(t.args[0]):this.expr(t.args[0]);let r=this.declareTemp(n);this.setLocal(r),this.getLocal(r),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),s||(this.getLocal(r),this.dropTop(n)),this.getLocal(i);return}if(t.name==="str"){if(n==="String"){this.expr(t.args[0]);return}if(n==="Int"){this.expr(t.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(t.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(t.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(t.name==="float"){if(n==="String"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(t.args[0]),this.op(185);return}if(t.name==="int"){if(n==="String"){this.expr(t.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}let s=this.declareTemp("Float");this.expr(t.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${t.name} reached the Wasm back end`)}callClosure(t,n,s){this.getLocal(t);for(let r of s)this.getLocal(r.idx);this.getLocal(t),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}inlineNamedClosure(t){return t.kind!=="closure"||t.captures.length>0||(this.mod.functions.find(s=>s.name===t.fnName)?.captures?.length??0)>0||this.ctx.closureDirect(t.fnName)===null?null:t}callNamedClosure(t,n){let s=this.ctx.closureDirect(t);if(s===null)throw new Error(`internal error: no direct closure wrapper for ${t}`);this.op(65),this.w.sleb(0n,32);for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(s)}emitLoadListElem(t,n,s){this.getLocal(t),this.getLocal(n),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(r);let i=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(i),i}emitPushListElem(t,n,s){this.getLocal(t),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(t){this.expr(t.list);let n=this.declareTemp(B(t.list));this.setLocal(n);let s=-1;t.kind==="fold"&&(s=this.declareTemp(t.accType),this.expr(t.init),this.setLocal(s)),this.expr(t.fn);let r=this.declareTemp(t.fnType);if(this.setLocal(r),t.kind==="map"||t.kind==="filter"){this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("list_new");let e=this.declareTemp(t.type);this.setLocal(e);let d=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.op(66),this.w.sleb(0n,64),this.setLocal(d),this.blockVoid(),this.loopVoid(),this.getLocal(d),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let h=this.emitLoadListElem(n,d,t.elemType);if(this.callClosure(r,t.fnType,[{idx:h,type:t.elemType}]),t.kind==="map"){let u=this.declareTemp(t.outType);this.setLocal(u),this.isHeap(t.elemType)&&(this.getLocal(h),this.dropTop(t.elemType)),this.emitPushListElem(e,u,t.outType)}else{let u=this.declareTemp("Bool");this.setLocal(u),this.getLocal(u),this.ifVoid(),this.emitPushListElem(e,h,t.elemType),this.isHeap(t.elemType)&&(this.op(5),this.getLocal(h),this.dropTop(t.elemType)),this.end()}this.getLocal(d),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(d),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(B(t.list)),this.getLocal(e);return}let i=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.op(66),this.w.sleb(0n,64),this.setLocal(i),this.blockVoid(),this.loopVoid(),this.getLocal(i),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let a=this.emitLoadListElem(n,i,t.elemType);this.callClosure(r,t.fnType,[{idx:s,type:t.accType},{idx:a,type:t.elemType}]);let p=this.declareTemp(t.accType);this.setLocal(p),this.isHeap(t.accType)&&(this.getLocal(s),this.dropTop(t.accType)),this.getLocal(p),this.setLocal(s),this.isHeap(t.elemType)&&(this.getLocal(a),this.dropTop(t.elemType)),this.getLocal(i),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(i),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(B(t.list)),this.getLocal(s)}collection(t){let n=t.keyType,s=t.valueType,r=this.isHeap(n),i=this.isHeap(s);if(t.op==="new"){let I=Gn(n);if(this.i64(BigInt(I)),I===3){let w=this.ctx.keyTablePos(n);if(!w)throw new Error(`internal error: missing key table entry for ${n}`);this.op(65),this.w.sleb(BigInt(w.hashTablePos),32),this.op(65),this.w.sleb(BigInt(w.eqTablePos),32)}else this.op(65),this.w.sleb(0n,32),this.op(65),this.w.sleb(0n,32);this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("map_new");return}let a=B(t.base);this.expr(t.base);let p=this.declareTemp(a);this.setLocal(p);let e=(I,w)=>{this.expr(I);let v=this.declareTemp(w==="Unit"?"Int":w);return w==="Unit"&&this.i64(0n),this.setLocal(v),v},d=(I,w)=>{w==="Unit"?this.i64(0n):w==="Int"?this.getLocal(I):w==="Float"?(this.getLocal(I),this.op(189)):w==="Bool"||w==="String"||this.isHeap(w)?(w==="Bool"||w==="String"||this.isHeap(w))&&(w==="Bool"?(this.getLocal(I),this.op(173)):(w==="String"||this.isHeap(w))&&(this.getLocal(I),this.op(173))):this.i64(0n)},h=(I,w)=>{let v=e(I,w),O=this.declareTemp("Int");return d(v,w),this.setLocal(O),{typed:v,bits:O}},u=(I,w)=>{w!=="Unit"&&this.isHeap(w)&&(this.getLocal(I),this.dropTop(w))},m=(I,w,v)=>{if(w==="Unit"){let V=this.declareTemp("Int");return this.i64(0n),this.setLocal(V),V}let O=this.declareTemp(w);return this.getLocal(p),this.w.load64(I),w==="Int"||(w==="Float"?this.op(191):(w==="Bool"||this.isHeap(w))&&(this.op(167),v&&this.isHeap(w)&&this.cloneTop(w))),this.setLocal(O),O},x=()=>{if(r){let I=this.declareTemp(n);this.getLocal(p),this.w.load64(56),this.op(167),this.setLocal(I),this.getLocal(I),this.dropTop(n)}},_=(I,w,v)=>{let O=this.declareTemp(t.type);this.i32(Ve(this.mod,t.type)),this.callHelper("alloc"),this.setLocal(O),this.stampKind(O,this.ctx.typeKind(t.type)),this.getLocal(I),this.ifVoid(),this.getLocal(O),this.i32(0),this.w.store32(0);let V=w();return this.getLocal(O),this.i32(G),this.op(106),v==="Unit"?this.i64(0n):this.getLocal(V),v==="Unit"?this.w.store64(0):this.emitStoreAt(v),this.elseOp(),this.getLocal(O),this.i32(1),this.w.store32(0),this.getLocal(O),this.i32(G),this.op(106),this.i64(0n),this.w.store64(0),this.end(),O},E=()=>{this.getLocal(p),this.dropTop(a)};if(t.op==="insert"||t.op==="add"){let I=h(t.args[0],n),w=0,v=0;if(t.op==="insert"){let V=h(t.args[1],s);w=V.bits,v=V.typed}else w=this.declareTemp("Int"),this.i64(1n),this.setLocal(w);this.getLocal(p),this.getLocal(I.bits),this.getLocal(w),this.callHelper("map_insert");let O=this.declareTemp("Bool");if(this.setLocal(O),this.getLocal(O),this.ifVoid(),u(I.typed,n),t.op==="insert"&&i){let V=m(64,s,!1);u(V,s)}this.end(),t.op,E();return}if(t.op==="get"){let I=h(t.args[0],n);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_get");let w=this.declareTemp("Bool");this.setLocal(w),u(I.typed,n);let v=_(w,()=>m(72,s,!0),s);E(),this.getLocal(v);return}if(t.op==="get_or"){let I=h(t.args[0],n),w=e(t.args[1],s);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_get");let v=this.declareTemp("Bool");this.setLocal(v);let O=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(v),this.ifVoid();let V=m(72,s,!0);this.getLocal(V),this.setLocal(O),u(w,s),this.elseOp(),this.getLocal(w),this.setLocal(O),this.end(),u(I.typed,n),E(),this.getLocal(O);return}let $=(I,w,v)=>{w==="Unit"?this.i64(0n):w==="Int"?this.getLocal(I):w==="Float"?(this.getLocal(I),this.op(189)):w==="Bool"?(this.getLocal(I),this.op(173)):this.isHeap(w)?(this.getLocal(I),v&&this.cloneTop(w),this.op(173)):this.i64(0n)},F=(I,w,v)=>{let O=this.declareTemp(w==="Unit"?"Int":w);return w==="Unit"?this.i64(0n):w==="Int"?(this.getLocal(I),this.w.load64(0)):w==="Float"?(this.getLocal(I),this.w.load64(0),this.op(191)):w==="Bool"?(this.getLocal(I),this.w.load32(0)):(this.getLocal(I),this.w.load32(0),v&&this.isHeap(w)&&this.cloneTop(w)),this.setLocal(O),O},M=I=>{let w=this.declareTemp("Int");return this.locals[this.locals.length-1]=g,this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(I),this.i32(1),this.op(107),this.i32(3),this.op(116),this.op(106),this.setLocal(w),w};if(t.op==="get_or_insert"){let I=h(t.args[0],n),w=e(t.args[1],s);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_find");let v=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(v);let O=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(v),this.ifVoid();let V=M(v),Z=F(V,s,!0);this.getLocal(Z),this.setLocal(O),u(w,s),u(I.typed,n),this.elseOp(),this.getLocal(p),this.getLocal(I.bits),$(w,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(w),this.setLocal(O),this.end(),E(),this.getLocal(O);return}if(t.op==="update"){let I=h(t.args[0],n),w=e(t.args[1],s),v=B(t.args[2]),O=this.inlineNamedClosure(t.args[2]),V=O?-1:e(t.args[2],v);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_find");let Z=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(Z);let W=this.declareTemp(s==="Unit"?"Int":s);this.getLocal(Z),this.ifVoid();let J=M(Z),C=F(J,s,!0);if(O?this.callNamedClosure(O.fnName,[{idx:C,type:s}]):this.callClosure(V,v,[{idx:C,type:s}]),s==="Unit")u(C,s),this.i64(0n),this.setLocal(W),u(I.typed,n),u(w,s);else{let tt=this.declareTemp(s);this.setLocal(tt),u(C,s),i&&(this.getLocal(J),this.w.load32(0),this.dropTop(s)),this.getLocal(J),$(tt,s,i),this.w.store64(0),this.getLocal(tt),this.setLocal(W),u(I.typed,n),u(w,s)}if(this.elseOp(),O?this.callNamedClosure(O.fnName,[{idx:w,type:s}]):this.callClosure(V,v,[{idx:w,type:s}]),s==="Unit")u(w,s),this.getLocal(p),this.getLocal(I.bits),this.i64(0n),this.callHelper("map_insert"),this.op(26),this.i64(0n),this.setLocal(W);else{let tt=this.declareTemp(s);this.setLocal(tt),u(w,s),this.getLocal(p),this.getLocal(I.bits),$(tt,s,i),this.callHelper("map_insert"),this.op(26),this.getLocal(tt),this.setLocal(W)}this.end(),O||u(V,v),E(),this.getLocal(W);return}if(t.op==="remove"){let I=h(t.args[0],n);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_remove");let w=this.declareTemp("Bool");if(this.setLocal(w),u(I.typed,n),t.container==="map"){let v=_(w,()=>(x(),m(64,s,!1)),s);E(),this.getLocal(v)}else this.getLocal(w),this.ifVoid(),x(),this.end(),E(),this.getLocal(w);return}if(t.op==="contains"){let I=h(t.args[0],n);this.getLocal(p),this.getLocal(I.bits),this.callHelper("map_find"),this.op(69),this.op(69);let w=this.declareTemp("Bool");this.setLocal(w),u(I.typed,n),E(),this.getLocal(w);return}if(t.op==="length"){this.getLocal(p),this.callHelper("map_len");let I=this.declareTemp("Int");this.setLocal(I),E(),this.getLocal(I);return}if(t.op==="is_empty"){this.getLocal(p),this.callHelper("map_len"),this.i64(0n),this.op(81);let I=this.declareTemp("Bool");this.setLocal(I),E(),this.getLocal(I);return}if(t.op==="clear"){let I=this.declareTemp("Int"),w=this.declareTemp("Int");this.getLocal(p),this.w.load64(0),this.setLocal(I),r&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(I),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(16),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(n),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end()),t.container==="map"&&i&&(this.i64(0n),this.setLocal(w),this.blockVoid(),this.loopVoid(),this.getLocal(w),this.getLocal(I),this.op(89),this.brIf(1),this.getLocal(p),this.w.load64(24),this.op(167),this.getLocal(w),this.i64(8n),this.op(126),this.op(167),this.op(106),this.w.load64(0),this.op(167),this.dropTop(s),this.getLocal(w),this.i64(1n),this.op(124),this.setLocal(w),this.br(0),this.end(),this.end());for(let v of[16,24,32]){let O=this.declareTemp("Bool");this.getLocal(p),this.w.load64(v),this.op(167),this.setLocal(O),this.getLocal(O),this.ifVoid(),this.getLocal(O),this.callHelper("free_raw"),this.end()}for(let v of[0,8,16,24,32,40])this.getLocal(p),this.i64(0n),this.w.store64(v);E();return}if(t.op==="keys"||t.op==="values"||t.op==="to_list"){let I=t.op==="values"?1:0,w=t.op==="values"?s:n;this.getLocal(p),this.i32(I),this.i32(this.isHeap(w)?1:0),this.callHelper("map_collect");let v=this.declareTemp(t.type);this.setLocal(v),this.stampKind(v,this.ctx.typeKind(t.type)),E(),this.getLocal(v);return}throw new Error(`internal error: unknown collection op ${t.op}`)}expr(t){switch(t.kind){case"int":this.op(66),this.w.sleb(t.value,64);return;case"float":this.op(68),this.w.f64(t.value);return;case"bool":this.op(65),this.w.sleb(t.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(t.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(t.name);this.getLocal(n),this.isHeap(t.type)&&this.cloneTop(t.type);return}case"call":{let n=[];for(let r of t.args){let i=B(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(t.name));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"print":{if(t.argType==="String"){this.expr(t.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(t.argType);if(!n)throw new Error(`internal error: no print import for ${t.argType}`);this.expr(t.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(t.op==="-"){t.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(t.operand),this.op(125)):(this.expr(t.operand),this.op(154));return}this.expr(t.operand),this.op(69);return}case"binary":this.binary(t);return;case"builtin":this.builtin(t);return;case"collection":this.collection(t);return;case"struct_lit":{let n=[];for(let i of t.fields){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({ft:i.type,vt:a})}let s=Zn(this.mod,t.name);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(t.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(t.type));for(let i=0;i<t.fields.length;i++){let a=t.fields[i],p=a.type,e=n[i].vt;this.getLocal(r);let d=xe(this.mod,t.name,a.name);d!==0&&(this.op(65),this.w.sleb(BigInt(d),32),this.op(106)),this.getLocal(e),this.emitStoreAt(p)}this.getLocal(r);return}case"field":{let n=B(t.base),s=Ms(this.mod,n,t.field),r=xe(this.mod,n,t.field);if(this.isBorrowableBase(t.base)){t.base.kind==="var"?this.getLocal(this.lookup(t.base.name)):this.emitBaseStructPtr(t.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(t.base);let i=this.declareTemp(n);this.setLocal(i),this.isHeap(s)?(this.getLocal(i),this.w.load32(r),this.cloneTop(s)):(this.getLocal(i),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let a=this.declareTemp(s);this.setLocal(a),this.getLocal(i),this.dropTop(n),this.getLocal(a);return}case"variant":{let n=[];for(let i of t.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),n.push({at:a,vt:p})}let s=Ve(this.mod,t.enumName);this.op(65),this.w.sleb(BigInt(s),32),this.callHelper("alloc");let r=this.declareTemp(t.type);this.setLocal(r),this.stampKind(r,this.ctx.typeKind(t.type)),this.getLocal(r),this.op(65),this.w.sleb(BigInt(t.variantIndex),32),this.w.store32(0);for(let i=0;i<n.length;i++){let a=n[i].at,p=n[i].vt;this.getLocal(r);let e=G*(1+i);this.op(65),this.w.sleb(BigInt(e),32),this.op(106),this.getLocal(p),this.emitStoreAt(a)}this.getLocal(r);return}case"match":this.match(t);return;case"try":{this.expr(t.expr);let n=this.declareTemp(t.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(t.type)?(this.getLocal(n),this.w.load32(G),this.cloneTop(t.type)):t.type==="Int"?(this.getLocal(n),this.w.load64(G)):t.type==="Float"?(this.getLocal(n),this.w.loadF64(G)):(this.getLocal(n),this.w.load32(G));let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.enumName),this.getLocal(s);return}case"if_expr":{this.expr(t.cond);let n=t.type==="Int"?k:t.type==="Float"?X:t.type==="Unit"?64:g;this.op(4,n),this.expr(t.thenExpr),this.op(5),this.expr(t.elseExpr),this.op(11);return}case"list":{this.op(65),this.w.sleb(BigInt(this.ctx.typeKind(t.type)),32),this.callHelper("list_new");let n=this.declareTemp(t.type);this.setLocal(n);for(let s of t.elems){let r=t.elemType;this.expr(s);let i=this.declareTemp(r);this.setLocal(i),this.getLocal(n),this.getLocal(i),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(t.base);n?this.emitBorrowedHeapPtr(t.base):this.expr(t.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=g,this.setLocal(s),this.expr(t.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.setLocal(r),this.emitIndexAddress(s,r,t.unchecked!==!0);let i=this.declareTemp("Int");if(this.locals[this.locals.length-1]=g,this.setLocal(i),this.isHeap(t.elemType)){this.getLocal(i),this.w.load32(0),this.cloneTop(t.elemType);let a=this.declareTemp(t.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(a)}else{this.getLocal(i),this.emitLoadAt(t.elemType);let a=this.declareTemp(t.elemType);this.setLocal(a),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(a)}return}case"list_set":{let n=B(t.list);this.expr(t.list);let s=this.declareTemp(n);this.locals[this.locals.length-1]=g,this.setLocal(s),this.expr(t.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=k,this.setLocal(r),this.expr(t.value);let i=this.declareTemp(t.elemType);this.setLocal(i),this.isHeap(t.elemType)&&(this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.w.load32(0),this.op(16),this.w.uleb(this.ctx.dropIndex(t.elemType))),this.getLocal(s),this.getLocal(r),this.callHelper("list_at"),this.getLocal(i),t.elemType==="Float"?this.op(189):(t.elemType==="Bool"||this.isHeap(t.elemType))&&this.op(173),this.w.store64(0),this.getLocal(s),this.dropTop(n);return}case"io":if(t.op==="args"){this.callImport("io_args");return}throw new Error("internal error: io call reached the Wasm back end");case"web":{if(t.op==="fetch"){let r=[];for(let i of t.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),r.length===4?this.getLocal(r[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(r[1].idx),this.getLocal(r[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(r[0].idx),this.dropTop("String");return}if(t.op==="paste_text"){let r=[];for(let i of t.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),r.push({idx:p,type:a})}this.getLocal(r[0].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_paste_text"));return}if(t.op==="set_timeout"||t.op==="set_interval"){let r=[];for(let a of t.args){let p=B(a);this.expr(a);let e=this.declareTemp(p);this.setLocal(e),r.push({idx:e,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(ae(t.op)));let i=this.declareTemp(t.type);this.setLocal(i),this.getLocal(i);return}if(t.op==="on_closure"){let r=[];for(let a of t.args){let p=B(a);this.expr(a);let e=this.declareTemp(p);this.setLocal(e),r.push({idx:e,type:p})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.getLocal(r[2].idx);let i=Ht(r[2].type).params.length;this.op(65),this.w.sleb(BigInt(i),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(r[1].idx),this.dropTop("String");return}let n=[];for(let r of t.args){let i=B(r);this.expr(r);let a=this.declareTemp(i);this.setLocal(a),n.push({idx:a,type:i})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(ae(t.op)));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let i=n[r];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let i of t.captures){this.expr(i.value);let a=this.declareTemp(i.type);this.setLocal(a),n.push({idx:a,type:i.type})}this.op(65),this.w.sleb(BigInt(G*(2+t.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.stampKind(s,this.ctx.closureKind(t.fnName));let r=this.ctx.closureInfo(t.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(G);for(let i=0;i<n.length;i++){let a=t.captures[i];this.getLocal(s);let p=G*(2+i);p!==0&&(this.op(65),this.w.sleb(BigInt(p),32),this.op(106)),this.getLocal(n[i].idx),this.emitStoreAt(a.type)}this.getLocal(s);return}case"call_fn":{this.expr(t.callee);let n=this.declareTemp(t.fnType);this.setLocal(n);let s=[];for(let i of t.args){let a=B(i);this.expr(i);let p=this.declareTemp(a);this.setLocal(p),s.push({idx:p,type:a})}this.callClosure(n,t.fnType,s);let r=null;t.type!=="Unit"&&(r=this.declareTemp(t.type),this.setLocal(r));for(let i=s.length-1;i>=0;i--){let a=s[i];this.isHeap(a.type)&&(this.getLocal(a.idx),this.dropTop(a.type))}this.getLocal(n),this.dropTop(t.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(t);return;case"push":{let n=B(t.list);this.expr(t.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(t.value);let r=this.declareTemp(t.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),t.elemType==="Float"?this.op(189):t.elemType==="Bool"?this.op(173):this.isHeap(t.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let t=[],n=0;for(;n<this.locals.length;){let i=this.locals[n],a=1;for(;n+a<this.locals.length&&this.locals[n+a]===i;)a++;let p=new it;p.uleb(a),p.byte(i),t.push(p.bytes),n+=a}let s=new it;s.vec(t),s.raw(this.w.bytes),s.byte(11);let r=new it;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function Qn(c){c.lget(0),c.op(69),c.ifVoid(),c.op(15),c.end(),c.lget(0),c.i32(ct),c.op(107),c.load32(0),c.lset(1),c.lget(1),c.i32(0),c.op(72),c.ifVoid(),c.op(15),c.end(),c.lget(1),c.i32(1),c.op(107),c.lset(1),c.lget(0),c.i32(ct),c.op(107),c.lget(1),c.store32(0),c.lget(1),c.ifVoid(),c.op(15),c.end()}function Xn(c,t,n,s,r,i,a,p){n==="Int"||n==="Float"?(c.lget(r),c.lget(s),c.load64(i),c.store64(i)):n==="Bool"?(c.lget(r),c.lget(s),c.load32(i),c.store32(i)):gt(n,t)||wt(n,t)?(c.lget(r),c.lget(s),c.load32(i),c.call(a(n)),c.store32(i)):(n==="String"||n.startsWith("List<")||Tt(n)||mt(n)||kt(n))&&(c.lget(r),c.lget(s),c.load32(i),c.call(p),c.store32(i))}function Yn(c,t={}){let n=t.profile===!0;Cs(c);let s=new Set,r=!1,i=!1,a=!1,p=!1,e=!1,d=!1,h=!1,u=new Set,m=new Set,x=new Map,_=[],E=Wt+Mt*4,$=o=>{let l=x.get(o);if(l!==void 0)return l;let S=new TextEncoder().encode(o),y=4+S.length+1,T=E,P=T+ct,U=[];U.push(255,255,255,255),U.push(y&255,y>>>8&255,y>>>16&255,y>>>24&255),U.push(0,0,0,0,0,0,0,0);let K=S.length;U.push(K&255,K>>>8&255,K>>>16&255,K>>>24&255);for(let ot of S)U.push(ot);return U.push(0),x.set(o,P),_.push({ptr:T,bytes:U}),E=T+U.length+7&-8,P},F=$("true"),M=$("false"),I=new Set,w=new Set,v=o=>{if(w.has(o))return;w.add(o),dt(o,c)&&I.add(o);let l=nt(o);if(l!==null&&v(l),mt(o)){let P=Pt(o);P&&(v(P.key),v(P.value))}let S=oe(o);if(S!==null&&v(S),Tt(o)){let P=Ht(o);for(let U of P.params)v(U);v(P.ret)}let y=It(c,o);if(y)for(let P of y.fields)v(P.type);let T=qt(c,o);if(T)for(let P of T.variants)for(let U of P.fields)v(U)},O=new Map,V=o=>{switch(o.kind){case"closure":{let l=c.functions.find(S=>S.name===o.fnName);if(!l)throw new Error(`internal error: closure target ${o.fnName} not found`);O.set(o.fnName,l),v(o.fnType),v(o.type);for(let S of o.captures)v(S.type),V(S.value);return}case"call_fn":v(o.fnType),v(o.type),V(o.callee);for(let l of o.args)V(l);return;case"map":case"filter":v(o.type),v(o.fnType),v(o.elemType),o.kind==="map"&&v(o.outType),V(o.list),V(o.fn);return;case"fold":v(o.type),v(o.fnType),v(o.elemType),v(o.accType),V(o.list),V(o.init),V(o.fn);return;case"string":$(o.value),v("String");return;case"int":v("Int");return;case"float":v("Float");return;case"bool":v("Bool");return;case"var":v(o.type);return;case"print":s.add(o.argType),v(o.argType),V(o.arg);return;case"call":v(o.type),o.args.forEach(V);return;case"unary":v(o.type),v(o.operandType),V(o.operand);return;case"binary":v(o.type),v(o.operandType),V(o.left),V(o.right);return;case"builtin":{o.name==="str"&&o.argTypes[0]==="Float"&&(r=!0),o.name==="int"&&o.argTypes[0]==="String"&&(i=!0),o.name==="float"&&o.argTypes[0]==="String"&&(a=!0),(o.name==="parse_int"||o.name==="parse_int_or")&&(i=!0,p=!0,$("invalid integer")),(o.name==="parse_float"||o.name==="parse_float_or")&&(a=!0,e=!0,$("invalid float")),o.name==="panic"&&(d=!0),o.name==="from_float"&&(r=!0),o.name==="assert"&&(h=!0);let l=Ns[o.name];l&&u.add(l),o.name==="slice"&&o.argTypes[0]==="String"&&u.add("str_slice"),(o.name==="contains"||o.name==="index_of")&&(o.argTypes[0]==="String"?u.add(o.name==="contains"?"str_contains":"str_index_of"):u.add("list_index_of")),v(o.type);for(let S of o.argTypes)v(S);o.args.forEach(V);return}case"web":m.add(o.op),v(o.type);for(let l of o.args)V(l);return;case"io":o.op==="args"&&u.add("io_args"),v(o.type);for(let l of o.args)V(l);return;case"struct_lit":v(o.type);for(let l of o.fields)v(l.type),V(l.value);return;case"field":v(o.type),V(o.base);return;case"variant":v(o.type);for(let l of o.args)V(l);return;case"try":v(o.enumName),v(o.type),V(o.expr);return;case"match":v(o.scrutineeType),v(o.type),V(o.scrutinee);for(let l of o.arms){for(let S of l.bindings)v(S.type);V(l.body)}return;case"list":v(o.type),v(o.elemType);for(let l of o.elems)V(l);return;case"index":v(o.baseType),v(o.elemType),v(o.type),V(o.base),V(o.index);return;case"list_set":v(B(o.list)),v(o.elemType),V(o.list),V(o.index),V(o.value);return;case"if_expr":v(o.type),V(o.cond),V(o.thenExpr),V(o.elseExpr);return;case"push":v(B(o.list)),v(o.elemType),V(o.list),V(o.value);return;case"collection":v(o.type),v(o.keyType),v(o.valueType),o.base&&V(o.base);for(let l of o.args)V(l);return}},Z=o=>{for(let l of o.stmts)switch(l.kind){case"let":v(l.type),V(l.init);break;case"assign":v(l.type),V(l.value);break;case"field_assign":v(l.fieldType),V(l.target),V(l.value);break;case"if":V(l.cond),Z(l.then),l.else&&Z(l.else);break;case"while":V(l.cond),Z(l.body);break;case"for":v(B(l.iterable)),v(l.varType),V(l.iterable),Z(l.body);break;case"return":v(l.valueType),l.value&&V(l.value);break;case"expr":V(l.expr);break;default:break}};for(let o of c.structs)for(let l of o.fields)v(l.type);for(let o of c.enums)for(let l of o.variants)for(let S of l.fields)v(S);for(let o of c.functions){v(o.returnType);for(let l of o.params)v(l.type);if(o.captures)for(let l of o.captures)v(l.type);Z(o.body)}let W=[],J=new Map,C=(o,l)=>{let S=`${o.join(",")}=>${l.join(",")}`,y=J.get(S);if(y!==void 0)return y;let T=W.length;return W.push({params:o,results:l}),J.set(S,T),T},tt=[],Ct=new Map,vt=new Map,rt=(o,l,S)=>{let y=C(l,S);vt.set(o,tt.length),tt.push({mod:"env",name:o,typeIdx:y})};for(let o of["Int","Float","Bool","String"]){if(!s.has(o))continue;let l=Bs[o];rt(l.name,l.params,l.results),Ct.set(o,l.name)}r&&rt("str_f64",[X],[g]),i&&rt("parse_i64",[g],[k]),a&&rt("parse_f64",[g],[X]),p&&rt("parse_i64_ok",[g],[g]),e&&rt("parse_f64_ok",[g],[g]),d&&rt("panic",[g],[]),h&&rt("assert_fail",[g,k],[]);for(let o of u){let l=Qe[o];rt(o,l.params,l.results)}let we=new Set(ze);for(let o of Un){if(!m.has(o)||we.has(o))continue;let l=Bt[o],S=P=>P==="String"||P==="Bool"?g:P==="Node"||P==="Int"?k:0,y=l.params.map(S),T=l.ret==="Unit"?[]:[S(l.ret)];rt(ae(o),y,T)}if(m.has("on_closure")){let o=Qe.web_on_closure;rt("web_on_closure",o.params,o.results)}for(let o of ze){if(!m.has(o))continue;let l=Qe[ae(o)];rt(ae(o),l.params,l.results)}n&&(rt("profile_gc_start",[],[]),rt("profile_gc_end",[],[]));let St=n?vt.get("profile_gc_start"):-1,Lt=n?vt.get("profile_gc_end"):-1,Rt=tt.length,Ot={alloc:C([g],[g]),free_raw:C([g],[]),retain:C([g],[g]),drop_string:C([g],[]),str_hash:C([g],[k]),memcpy:C([g,g,g],[]),concat:C([g,g],[g]),eq:C([g,g],[g]),from_i64:C([k],[g]),from_bool:C([g],[g]),list_new:C([g],[g]),list_push:C([g,k],[]),list_len:C([g],[k]),list_at:C([g,k],[g]),list_pop:C([g],[k]),list_insert:C([g,k,k],[]),list_remove:C([g,k],[k]),drop_closure:C([g],[]),map_new:C([k,g,g,g],[g]),map_hash:C([g,k],[k]),map_find:C([g,k],[g]),map_grow:C([g],[]),map_insert:C([g,k,k],[g]),map_get:C([g,k],[g]),map_remove:C([g,k],[g]),map_len:C([g],[k]),map_collect:C([g,g,g],[g])},Q={};Fe.forEach((o,l)=>{Q[o]=Rt+l});let ht=[...I].filter(o=>o!=="String"&&!Tt(o)).sort(),ve=Rt+Fe.length,Re=new Map;Re.set("String",Q.drop_string),ht.forEach((o,l)=>Re.set(o,ve+l));let Dt=o=>{if(Tt(o))return Q.drop_closure;let l=Re.get(o);if(l===void 0)throw new Error(`internal error: no drop function for ${o}`);return l},he=[...c.structs.map(o=>o.name),...c.enums.map(o=>o.name)],on=ve+ht.length,ln=new Map;he.forEach((o,l)=>ln.set(o,on+l));let Oe=o=>{let l=ln.get(o);if(l===void 0)throw new Error(`internal error: no clone function for ${o}`);return l},$t=[...I].filter(o=>o!=="String").sort(),pn=on+he.length,cn=pn+$t.length,Ae=new Map,Ue=new Map;$t.forEach((o,l)=>{Ae.set(o,pn+l),Ue.set(o,cn+l)});let fs=C([g,g],[g]),ms=C([g],[k]),Te=cn+$t.length,ue=Te+1,hn=ue+1,un=hn+1,dn=un+1,fn=C([g,g],[]),gs=C([g],[]),mn=C([],[]),xs=ht.length+he.length+$t.length*2+5,gn=dn+1,xn=new Map,Et=new Map;for(let o=0;o<c.functions.length;o++){let l=c.functions[o],S=[];(l.captures?.length??0)>0&&S.push(g);for(let T of l.params){let P=le(T.type,c);if(P===null)throw new Error(`internal error: bad parameter type in ${l.name}`);S.push(P)}let y=le(l.returnType,c);xn.set(l.name,C(S,y===null?[]:[y])),Et.set(l.name,gn+o)}let At=[],yn=new Map,_n=new Map,bn=new Map,ft=[],Ft=gn+c.functions.length,ys=C([g],[]);for(let o of O.values()){let l=`fn(${o.params.map(bt=>bt.type).join(",")})->${o.returnType}`,S=[g];for(let bt of o.params){let Qt=le(bt.type,c);if(Qt===null)throw new Error(`internal error: bad closure parameter type in ${o.name}`);S.push(Qt)}let y=le(o.returnType,c);bn.set(l,C(S,y===null?[]:[y]));let T=null,P=null;(o.captures?.length??0)===0&&(T=Ft++,P=C(S,y===null?[]:[y]));let U=Ft++,K=(o.captures?.length??0)>0?Et.get(o.name):T;T!==null&&_n.set(o.name,T);let ot=ft.length;ft.push(K);let _t=ft.length;ft.push(U),yn.set(o.name,{call:ot,drop:_t}),At.push({target:o,wrapperIdx:T,dropIdx:U,wrapperTypeIdx:P,fnType:l})}let _s=m.has("on_closure"),Vt=m.has("fetch"),kn=m.has("paste_text"),zt=Vt||kn,Gt=_s||Vt||kn||m.has("set_timeout")||m.has("set_interval"),je=-1,Je=-1,wn=null,vn=null;Gt&&(je=C([g],[]),Je=C([g,k],[]),wn=Ft++,vn=Ft++);let He=-1,We=-1,Tn=null,En=null;Vt&&(He=C([g,k,g],[]),Tn=Ft++),zt&&(We=C([g,g],[]),En=Ft++);let In=C([g],[k]),Sn=C([g,g],[g]),Ut=[];for(let o of I){let l=Pt(o),S=l?l.key:oe(o);S!=null&&gt(S,c)&&!Ut.includes(S)&&Ut.push(S)}Ut.sort();let Ln=new Map;for(let o of Ut){let l=Ft++,S=Ft++,y=ft.length;ft.push(l);let T=ft.length;ft.push(S),Ln.set(o,{hashTablePos:y,eqTablePos:T,hashIdx:l,eqIdx:S})}let jt=new Map;jt.set("String",1),ht.forEach((o,l)=>jt.set(o,2+l));let $n=new Map;At.forEach((o,l)=>$n.set(o.target.name,2+ht.length+l));let bs=o=>jt.get(o)??0,qe=E+7&-8,ks=Math.max(1,Math.ceil((qe+4096)/65536)),yt=[];{let o=new it;o.uleb(W.length);for(let l of W){o.byte(96),o.uleb(l.params.length);for(let S of l.params)o.byte(S);o.uleb(l.results.length);for(let S of l.results)o.byte(S)}yt.push({id:1,data:o.bytes})}if(tt.length>0){let o=new it;o.uleb(tt.length);for(let l of tt)o.str(l.mod),o.str(l.name),o.byte(0),o.uleb(l.typeIdx);yt.push({id:2,data:o.bytes})}{let o=new it,l=At.reduce((T,P)=>T+(P.wrapperIdx!==null?1:0)+1,0);o.uleb(Fe.length+xs+c.functions.length+l+(Gt?2:0)+(Vt?1:0)+(zt?1:0)+Ut.length*2);for(let T of Fe)o.uleb(Ot[T]);let S=C([g],[]);for(let T=0;T<ht.length;T++)o.uleb(S);let y=C([g],[g]);for(let T=0;T<he.length;T++)o.uleb(y);for(let T=0;T<$t.length;T++)o.uleb(fs);for(let T=0;T<$t.length;T++)o.uleb(ms);o.uleb(fn),o.uleb(fn),o.uleb(gs),o.uleb(mn),o.uleb(mn);for(let T of c.functions)o.uleb(xn.get(T.name));for(let T of At)T.wrapperIdx!==null&&o.uleb(T.wrapperTypeIdx),o.uleb(S);Gt&&(o.uleb(je),o.uleb(Je)),Vt&&o.uleb(He),zt&&o.uleb(We);for(let T=0;T<Ut.length;T++)o.uleb(In),o.uleb(Sn);yt.push({id:3,data:o.bytes})}{let o=new it;o.uleb(1),o.byte(112),o.byte(0),o.uleb(ft.length),yt.push({id:4,data:o.bytes})}{let o=new it;o.uleb(1),o.byte(0),o.uleb(ks),yt.push({id:5,data:o.bytes})}{let o=new it;o.uleb(n?12:4),o.byte(g),o.byte(1),o.byte(65),o.sleb(BigInt(qe),32),o.byte(11);for(let l=1;l<=2;l++)o.byte(g),o.byte(1),o.byte(65),o.sleb(0n,32),o.byte(11);if(o.byte(g),o.byte(1),o.byte(65),o.sleb(65536n,32),o.byte(11),n)for(let l=4;l<=11;l++)o.byte(k),o.byte(1),o.byte(66),o.sleb(0n,64),o.byte(11);yt.push({id:6,data:o.bytes})}{let o=c.functions.filter(S=>!S.name.includes("$")&&!S.name.startsWith("__mod")),l=new it;l.uleb(o.length+2+(Gt?3:0)+(Vt?1:0)+(zt?1:0)+(n?8:0));for(let S of o)l.str(S.name),l.byte(0),l.uleb(Et.get(S.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(Q.alloc),n&&["__vel_profile_alloc_count","__vel_profile_alloc_bytes","__vel_profile_gc_runs","__vel_profile_str_copy_bytes","__vel_profile_map_probes","__vel_profile_map_hash_bytes","__vel_profile_map_finds","__vel_profile_max_bucket_cap"].forEach((y,T)=>{l.str(y),l.byte(3),l.uleb(4+T)}),Gt&&(l.str("__vel_drop_closure"),l.byte(0),l.uleb(Q.drop_closure),l.str("__vel_call_closure0"),l.byte(0),l.uleb(wn),l.str("__vel_call_closure1"),l.byte(0),l.uleb(vn)),Vt&&(l.str("__vel_call_closure2is"),l.byte(0),l.uleb(Tn)),zt&&(l.str("__vel_call_closure1s"),l.byte(0),l.uleb(En)),yt.push({id:7,data:l.bytes})}if(ft.length>0){let o=new it;o.uleb(1),o.uleb(0),o.byte(65),o.sleb(0n,32),o.byte(11),o.uleb(ft.length);for(let l of ft)o.uleb(l);yt.push({id:9,data:o.bytes})}let at=[];for(let o of ht){let l=new H;if(Qn(l),gt(o,c))It(c,o).fields.forEach((K,ot)=>{dt(K.type,c)&&(l.lget(0),l.load32(ot*G),l.call(Dt(K.type)))}),l.lget(0),l.call(Q.free_raw);else if(wt(o,c)){let U=qt(c,o);l.lget(0),l.load32(0),l.lset(2),U.variants.forEach((K,ot)=>{K.fields.length!==0&&(l.lget(2),l.i32(ot),l.op(70),l.ifVoid(),K.fields.forEach((_t,bt)=>{dt(_t,c)&&(l.lget(0),l.load32(G*(1+bt)),l.call(Dt(_t)))}),l.end())}),l.lget(0),l.call(Q.free_raw)}else if(mt(o)||kt(o)){let U=Pt(o),K=U?U.key:oe(o),ot=U?U.value:null,_t=(bt,Qt)=>{dt(Qt,c)&&(l.i64(0n),l.lset(2),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(0),l.load64(0),l.op(89),l.brIf(1),l.lget(0),l.load64(bt),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.op(167),l.call(Dt(Qt)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end())};_t(16,K),ot!==null&&_t(24,ot);for(let bt of[16,24,32])l.lget(0),l.load64(bt),l.op(167),l.lset(3),l.lget(3),l.ifVoid(),l.lget(3),l.call(Q.free_raw),l.end();l.lget(0),l.call(Q.free_raw)}else{let U=nt(o);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),dt(U,c)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(Dt(U)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(Q.free_raw),l.end(),l.lget(0),l.call(Q.free_raw)}let S=wt(o,c),y=mt(o)||kt(o),T=!gt(o,c)&&!wt(o,c)&&!y,P=[g];S&&P.push(g),y&&P.push(k,g),T&&P.push(k,g,k),at.push(A(P,l))}for(let o of he){let l=new H;if(gt(o,c)){let S=It(c,o);l.i32(Zn(c,o)),l.call(Q.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(jt.get(o)),l.store32(0),S.fields.forEach((y,T)=>{Xn(l,c,y.type,0,1,T*G,Oe,Q.retain)}),l.lget(1),at.push(A([g],l))}else{let S=qt(c,o);l.i32(Ve(c,o)),l.call(Q.alloc),l.lset(1),l.lget(1),l.i32(-8),l.op(106),l.i32(jt.get(o)),l.store32(0),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),S.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(2),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{Xn(l,c,P,0,1,G*(1+U),Oe,Q.retain)}),l.end())}),l.lget(1),at.push(A([g,g],l))}}let Xt=(o,l,S,y)=>{o.lget(S),l==="Int"?o.load64(y):l==="Float"?o.loadF64(y):o.load32(y)},ws=(o,l,S,y)=>{S(),y(),l==="Int"?o.op(81):l==="Float"?o.op(97):l==="Bool"?o.op(70):l==="String"?o.call(Q.eq):o.call(Ae.get(l))},Nt=(o,l,S,y)=>{ws(o,l,S,y),o.op(69),o.ifVoid(),o.i32(0),o.op(15),o.end()},Ee=(o,l,S,y)=>{o.lget(S),l==="Int"?o.load64(y):l==="Float"?(o.loadF64(y),o.op(189)):l==="Bool"?(o.load32(y),o.op(173)):l==="String"?(o.load32(y),o.call(Q.str_hash)):l==="Unit"?(o.op(26),o.i64(0n)):(o.load32(y),o.call(Ue.get(l)))},de=(o,l)=>{o.lget(1),l(),o.op(133),o.i64(0x100000001b3n),o.op(126),o.lset(1)};for(let o of $t){let l=new H;if(gt(o,c)){let S=It(c,o),y=Et.get(`${o}$eq`);y!==void 0?(l.lget(0),l.lget(1),l.call(y)):(S.fields.forEach((T,P)=>{let U=P*G;Nt(l,T.type,()=>Xt(l,T.type,0,U),()=>Xt(l,T.type,1,U))}),l.i32(1)),at.push(A([],l))}else if(wt(o,c)){let S=qt(c,o);l.lget(0),l.load32(0),l.lget(1),l.load32(0),l.op(70),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),S.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{let K=G*(1+U);Nt(l,P,()=>Xt(l,P,0,K),()=>Xt(l,P,1,K))}),l.end())}),l.i32(1),at.push(A([],l))}else if(mt(o)||kt(o)){let S=Pt(o),y=S?S.value:"Bool";l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(1),l.lget(4),l.call(Q.map_find),l.lset(5),l.lget(5),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),l.lget(1),l.load64(24),l.op(167),l.lget(5),l.i32(1),l.op(107),l.op(173),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(7),y==="Int"?Nt(l,"Int",()=>{l.lget(6),l.load64(0)},()=>{l.lget(7),l.load64(0)}):y==="Float"?Nt(l,"Float",()=>{l.lget(6),l.loadF64(0)},()=>{l.lget(7),l.loadF64(0)}):y==="Bool"?Nt(l,"Bool",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):y==="String"?Nt(l,"String",()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}):Nt(l,y,()=>{l.lget(6),l.load32(0)},()=>{l.lget(7),l.load32(0)}),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),at.push(A([k,k,k,g,g,g],l))}else if(Tt(o))l.lget(0),l.lget(1),l.op(70),at.push(A([],l));else{let S=nt(o);l.lget(0),l.load64(0),l.lget(1),l.load64(0),l.op(81),l.op(69),l.ifVoid(),l.i32(0),l.op(15),l.end(),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.lget(1),l.load32(16),l.lset(5),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),Nt(l,S,()=>Xt(l,S,4,0),()=>Xt(l,S,5,0)),l.lget(4),l.i32(8),l.op(106),l.lset(4),l.lget(5),l.i32(8),l.op(106),l.lset(5),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.i32(1),at.push(A([k,k,g,g],l))}}for(let o of $t){let l=new H;if(gt(o,c)){let S=It(c,o),y=Et.get(`${o}$hash`);y!==void 0?(l.lget(0),l.call(y)):(l.i64(0x14650fb0739d0383n),l.lset(1),S.fields.forEach((T,P)=>{de(l,()=>Ee(l,T.type,0,P*G))}),l.lget(1)),at.push(A([k],l))}else if(wt(o,c)){let S=qt(c,o);l.i64(0x14650fb0739d0383n),l.lset(1),de(l,()=>{l.lget(0),l.load32(0),l.op(173)}),S.variants.forEach((y,T)=>{y.fields.length!==0&&(l.lget(0),l.load32(0),l.i32(T),l.op(70),l.ifVoid(),y.fields.forEach((P,U)=>{de(l,()=>Ee(l,P,0,G*(1+U)))}),l.end())}),l.lget(1),at.push(A([k],l))}else if(mt(o)||kt(o)){let S=Pt(o),y=S?S.value:"Bool";l.i64(0n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(0),l.load64(16),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load64(0),l.lset(4),l.lget(0),l.load64(24),l.op(167),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(6),Ee(l,y,6,0),l.lset(5),l.lget(1),l.lget(0),l.lget(4),l.call(Q.map_hash),l.lget(5),l.i64(0x9e3779b97f4a7c15n),l.op(126),l.op(133),l.op(124),l.lset(1),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),l.lget(1),l.lget(3),l.op(133),at.push(A([k,k,k,k,k,g],l))}else if(Tt(o))l.lget(0),l.op(173),at.push(A([],l));else{let S=nt(o);l.i64(0x14650fb0739d0383n),l.lset(1),l.i64(0n),l.lset(2),l.lget(0),l.load64(0),l.lset(3),l.lget(0),l.load32(16),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(2),l.lget(3),l.op(89),l.brIf(1),l.lget(4),l.lget(2),l.i64(8n),l.op(126),l.op(167),l.op(106),l.lset(5),de(l,()=>Ee(l,S,5,0)),l.lget(2),l.i64(1n),l.op(124),l.lset(2),l.br(0),l.end(),l.end(),de(l,()=>l.lget(3)),l.lget(1),at.push(A([k,k,k,g,g],l))}}{{let o=new H;o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(-ct),o.op(106),o.lset(2),o.lget(2),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(2),o.load32(8),o.lset(4),o.lget(4),o.i32(0),o.op(76),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(0),o.op(70),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(1),o.op(107),o.store32(12),o.end(),o.lget(1),o.i32(1),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(2),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(1),o.call(ue),o.end(),o.end(),o.lget(1),o.i32(2),o.op(70),o.ifVoid(),o.lget(2),o.load32(12),o.i32(-2147483648),o.op(113),o.ifVoid(),o.lget(2),o.lget(2),o.load32(0),o.i32(1),o.op(107),o.store32(0),o.end(),o.end(),at.push(A([g,g,g],o))}{let o=new H,l=(y,T)=>{o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.i32(y),o.op(70),o.ifVoid(),T(),o.op(15),o.end()},S=(y,T,P=!1)=>{o.lget(y),T&&(o.i32(T),o.op(106)),P?(o.load64(0),o.op(167)):o.load32(0),o.lget(1),o.call(Te)};l(1,()=>{});for(let y of ht){let T=jt.get(y);if(gt(y,c)){let P=It(c,y);l(T,()=>{P.fields.forEach((U,K)=>{dt(U.type,c)&&S(0,K*G)})})}else if(wt(y,c)){let P=qt(c,y);l(T,()=>{o.lget(0),o.load32(0),o.lset(2),P.variants.forEach((U,K)=>{U.fields.every(ot=>!dt(ot,c))||(o.lget(2),o.i32(K),o.op(70),o.ifVoid(),U.fields.forEach((ot,_t)=>{dt(ot,c)&&S(0,G*(1+_t))}),o.end())})})}else if(mt(y)||kt(y)){let P=Pt(y),U=P?P.key:oe(y),K=P?P.value:null;l(T,()=>{o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(0),o.load64(0),o.op(89),o.brIf(1);let ot=(_t,bt)=>{dt(bt,c)&&(o.lget(0),o.load64(_t),o.op(167),o.lset(4),o.lget(4),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(Te))};ot(16,U),K!==null&&ot(24,K),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end()})}else{let P=nt(y);l(T,()=>{o.lget(0),o.load64(0),o.lset(5),o.lget(0),o.load32(16),o.lset(6),dt(P,c)&&(o.i64(0n),o.lset(3),o.blockVoid(),o.loopVoid(),o.lget(3),o.lget(5),o.op(89),o.brIf(1),o.lget(6),o.lget(3),o.i64(8n),o.op(126),o.op(167),o.op(106),o.load32(0),o.lget(1),o.call(Te),o.lget(3),o.i64(1n),o.op(124),o.lset(3),o.br(0),o.end(),o.end())})}}At.forEach((y,T)=>{let P=2+ht.length+T;l(P,()=>{(y.target.captures??[]).forEach((K,ot)=>{dt(K.type,c)&&S(0,G*(2+ot))})})}),at.push(A([g,k,g,k,g],o))}{let o=new H;o.lget(0),o.i32(-8),o.op(106),o.load32(0),o.lset(1);let l=y=>{o.lget(y),o.call(Q.free_raw)},S=(y,T)=>{o.lget(1),o.i32(y),o.op(70),o.ifVoid(),T(),o.op(15),o.end()};S(1,()=>l(0));for(let y of ht){let T=jt.get(y);gt(y,c)||wt(y,c)?S(T,()=>l(0)):mt(y)||kt(y)?S(T,()=>{for(let P of[16,24,32])o.lget(0),o.load64(P),o.op(167),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end();l(0)}):S(T,()=>{o.lget(0),o.load32(16),o.lset(2),o.lget(2),o.ifVoid(),l(2),o.end(),l(0)})}At.forEach((y,T)=>{S(2+ht.length+T,()=>l(0))}),l(0),at.push(A([g,g],o))}{let o=new H;n&&(o.gget(6),o.i64(1n),o.op(124),o.gset(6),o.call(St)),o.i32(0),o.lset(4);let l=S=>{o.i32(qe),o.lset(0),o.blockVoid(),o.loopVoid(),o.lget(0),o.gget(0),o.op(79),o.brIf(1),o.lget(0),o.lset(1),o.lget(1),o.load32(4),o.lset(1),o.lget(1),o.op(69),o.brIf(1),o.lget(0),o.load32(8),o.lset(2),o.lget(2),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.load32(0),o.lset(3),o.lget(3),o.i32(0),o.op(78),o.ifVoid(),S(),o.end(),o.end(),o.lget(0),o.lget(1),o.op(106),o.lset(0),o.br(0),o.end(),o.end()};l(()=>{o.lget(0),o.lget(3),o.store32(12)}),l(()=>{o.lget(0),o.i32(ct),o.op(106),o.i32(0),o.call(ue)}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(0),o.op(74),o.ifVoid(),o.lget(0),o.lget(3),o.i32(-2147483648),o.op(114),o.store32(12),o.lget(0),o.i32(ct),o.op(106),o.i32(1),o.call(ue),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(ct),o.op(106),o.i32(2),o.call(ue),o.end()}),l(()=>{o.lget(0),o.load32(12),o.lset(3),o.lget(3),o.i32(-2147483648),o.op(113),o.op(69),o.ifVoid(),o.lget(0),o.i32(ct),o.op(106),o.call(hn),o.elseOp(),o.lget(4),o.lget(1),o.op(106),o.lset(4),o.end()}),o.lget(4),o.i32(1),o.op(116),o.gset(3),o.gget(3),o.i32(65536),o.op(73),o.ifVoid(),o.i32(65536),o.gset(3),o.end(),o.i32(0),o.gset(2),n&&o.call(Lt),at.push(A([g,g,g,g,g],o))}{let o=new H;o.gget(2),o.gget(3),o.op(78),o.ifVoid(),o.call(un),o.end(),at.push(A([],o))}}{let o=new it,l=[];l.push(...Ps(Q,F,M,Ot.free_raw,In,Sn,n)),l.push(...at);let S={mod:c,fnIndex:y=>{let T=Et.get(y);if(T===void 0)throw new Error(`internal error: unknown function ${y}`);return T},importIndex:y=>{let T=vt.get(y);if(T===void 0)throw new Error(`internal error: missing import ${y}`);return T},helperIndex:y=>Q[y],dropIndex:Dt,cloneIndex:Oe,literalPtr:y=>{let T=x.get(y);if(T===void 0)throw new Error("internal error: missing string literal");return T},importNames:Ct,fnTypeIndex:y=>{let T=bn.get(y);if(T===void 0)throw new Error(`internal error: no closure type for ${y}`);return T},closureInfo:y=>{let T=yn.get(y);if(!T)throw new Error(`internal error: no closure entry for ${y}`);return T},closureDirect:y=>_n.get(y)??null,eqIndex:y=>{let T=Ae.get(y);if(T===void 0)throw new Error(`internal error: no eq helper for ${y}`);return T},hashIndex:y=>{let T=Ue.get(y);if(T===void 0)throw new Error(`internal error: no hash helper for ${y}`);return T},keyTablePos:y=>{let T=Ln.get(y);return T?{hashTablePos:T.hashTablePos,eqTablePos:T.eqTablePos}:null},typeKind:bs,closureKind:y=>$n.get(y)??0,gcMaybeIndex:()=>dn};for(let y of c.functions){let T=new Ye(y,S);T.gcMaybe(),T.block(y.body),l.push(T.finish())}for(let y of At){if(y.wrapperIdx!==null){let U=new H;for(let K=0;K<y.target.params.length;K++)U.lget(1+K);U.call(Et.get(y.target.name)),l.push(A([],U))}let T=new H,P=y.target.captures??[];for(let U=0;U<P.length;U++){let K=P[U];dt(K.type,c)&&(T.lget(0),T.load32(G*(2+U)),T.call(Dt(K.type)))}l.push(A([],T))}if(Gt){let y=new H;y.lget(0),y.lget(0),y.load32(0),y.op(17),y.uleb(je),y.uleb(0),l.push(A([],y));let T=new H;T.lget(0),T.lget(1),T.lget(0),T.load32(0),T.op(17),T.uleb(Je),T.uleb(0),l.push(A([],T))}if(Vt){let y=new H;y.lget(0),y.lget(1),y.lget(2),y.lget(0),y.load32(0),y.op(17),y.uleb(He),y.uleb(0),y.lget(2),y.call(Q.drop_string),l.push(A([],y))}if(zt){let y=new H;y.lget(0),y.lget(1),y.lget(0),y.load32(0),y.op(17),y.uleb(We),y.uleb(0),y.lget(1),y.call(Q.drop_string),l.push(A([],y))}for(let y of Ut){let T=new H;T.lget(0),T.call(Et.get(`${y}$hash`)),l.push(A([],T));let P=new H;P.lget(0),P.lget(1),P.call(Et.get(`${y}$eq`)),l.push(A([],P))}o.vec(l),yt.push({id:10,data:o.bytes})}{let o=new it;o.uleb(_.length);for(let l of _)o.byte(0),o.byte(65),o.sleb(BigInt(l.ptr),32),o.byte(11),o.vec(l.bytes.map(S=>[S]));yt.push({id:11,data:o.bytes})}let Zt=new it;Zt.raw([0,97,115,109]),Zt.raw([1,0,0,0]);for(let o of yt)Zt.byte(o.id),Zt.uleb(o.data.length),Zt.raw(o.data);return new Uint8Array(Zt.bytes)}function Rs(c){return c.kind==="int"&&c.value===0n}function ts(c){return c.kind==="int"&&c.value===1n}function tn(c,t){return c.kind==="var"&&c.name===t}function en(c){if(c.kind==="binary"&&c.op==="&&"){let t=en(c.left),n=en(c.right);return!t||!n||t.indexName!==n.indexName?null:{indexName:t.indexName,lists:new Set([...t.lists,...n.lists])}}return c.kind!=="binary"||c.op!=="<"||c.left.kind!=="var"||c.right.kind!=="builtin"||c.right.name!=="len"||c.right.args.length!==1||c.right.args[0].kind!=="var"?null:{indexName:c.left.name,lists:new Set([c.right.args[0].name])}}function Os(c,t){return c.kind!=="binary"||c.op!=="+"?!1:!!(tn(c.left,t)&&ts(c.right)||tn(c.right,t)&&ts(c.left))}function es(c,t){switch(c.kind){case"int":case"float":case"bool":case"string":case"var":return;case"call":case"variant":case"builtin":case"web":case"io":for(let n of c.args)t(n);return;case"print":t(c.arg);return;case"unary":t(c.operand);return;case"binary":t(c.left),t(c.right);return;case"struct_lit":for(let n of c.fields)t(n.value);return;case"field":t(c.base);return;case"match":t(c.scrutinee);for(let n of c.arms)t(n.body);return;case"list":for(let n of c.elems)t(n);return;case"index":t(c.base),t(c.index);return;case"if_expr":t(c.cond),t(c.thenExpr),t(c.elseExpr);return;case"push":t(c.list),t(c.value);return;case"closure":for(let n of c.captures)t(n.value);return;case"call_fn":t(c.callee);for(let n of c.args)t(n);return;case"map":case"filter":t(c.list),t(c.fn);return;case"fold":t(c.list),t(c.init),t(c.fn);return;case"try":t(c.expr);return;case"collection":c.base&&t(c.base);for(let n of c.args)t(n);return}}function Be(c,t){switch(c.kind){case"let":return c.name===t;case"for":return c.varName===t||Ne(c.body,t);case"assign":return c.name===t;case"field_assign":return!1;case"if":return Ne(c.then,t)||c.else!==null&&Ne(c.else,t);case"while":return Ne(c.body,t);case"return":case"break":case"continue":case"expr":return!1}}function Ne(c,t){return c.stmts.some(n=>Be(n,t))}function As(c,t){let n=s=>{if(s.kind==="index"&&s.base.kind==="var"&&t.has(s.base.name))return n(s.index);if(s.kind==="builtin"&&s.name==="len"&&s.args.length===1){let i=s.args[0];if(i.kind==="var"&&t.has(i.name))return!0}if(s.kind==="var"&&t.has(s.name))return!1;let r=!0;return es(s,i=>{r&&!n(i)&&(r=!1)}),r};switch(c.kind){case"let":return!t.has(c.name)&&n(c.init);case"for":return!t.has(c.varName)&&n(c.iterable)&&_e(c.body,t);case"assign":return t.has(c.name)?!1:n(c.value);case"field_assign":return c.target.kind==="var"&&t.has(c.target.name)?!1:n(c.target)&&n(c.value);case"if":return n(c.cond)&&_e(c.then,t)&&(c.else===null||_e(c.else,t));case"while":return n(c.cond)&&_e(c.body,t);case"return":return c.value===null||n(c.value);case"break":case"continue":return!0;case"expr":return n(c.expr)}}function _e(c,t){return c.stmts.every(n=>As(n,t))}function be(c,t){let n=s=>{switch(s.kind){case"let":return t.has(s.name);case"for":return t.has(s.varName)||be(s.body,t);case"if":return be(s.then,t)||s.else!==null&&be(s.else,t);case"while":return be(s.body,t);default:return!1}};return c.stmts.some(n)}function ke(c,t,n){let s=i=>{i.kind==="index"&&i.base.kind==="var"&&t.has(i.base.name)&&tn(i.index,n)&&(i.unchecked=!0),es(i,s)},r=i=>{switch(i.kind){case"let":s(i.init);return;case"assign":s(i.value);return;case"field_assign":s(i.target),s(i.value);return;case"if":s(i.cond),ke(i.then,t,n),i.else&&ke(i.else,t,n);return;case"while":s(i.cond),ke(i.body,t,n);return;case"for":s(i.iterable),ke(i.body,t,n);return;case"return":i.value&&s(i.value);return;case"break":case"continue":return;case"expr":s(i.expr);return}};for(let i of c.stmts)r(i)}function Pe(c){for(let t=0;t<c.stmts.length;t++){let n=c.stmts[t];n.kind==="while"&&js(c,t,n),Us(n)}}function Us(c){c.kind==="if"?(Pe(c.then),c.else&&Pe(c.else)):(c.kind==="while"||c.kind==="for")&&Pe(c.body)}function js(c,t,n){let s=en(n.cond);if(!s)return;let r=s.indexName,i=s.lists,a=-1;for(let h=t-1;h>=0;h--){let u=c.stmts[h];if(u.kind==="let"&&u.name===r){a=h;break}if(Be(u,r))return}if(a<0)return;let p=c.stmts[a];if(p.kind!=="let"||!p.mutable||p.type!=="Int"||!Rs(p.init)||i.has(p.name))return;for(let h=a+1;h<t;h++)if(Be(c.stmts[h],r))return;let e=n.body;if(e.stmts.length===0)return;let d=e.stmts[e.stmts.length-1];if(!(d.kind!=="assign"||d.name!==r||!Os(d.value,r))){for(let h=0;h<e.stmts.length-1;h++)if(Be(e.stmts[h],r))return;be(e,new Set([r,...i]))||_e(e,i)&&ke(e,i,r)}}function ns(c){for(let t of c.functions)Pe(t.body)}var Js=new Set(["__time__now_ms","__time__now_secs","__time__sleep_ms","len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","byte_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random","hash"]),nn=class{constructor(t){N(this,"res");N(this,"functions",[]);N(this,"instances",new Set);N(this,"extraEnums",[]);N(this,"enumNames",new Map);N(this,"enumShapes",new Map);N(this,"extraStructs",new Map);N(this,"tupleParts",new Map);N(this,"tupleStrFns",new Map);N(this,"builtinWrapperCount",0);N(this,"methodRefCount",0);N(this,"freshBind",0);N(this,"boxedNow",new Set);this.res=t}irTypeFrom(t){let n=st(t);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Map":return`Map<${this.irTypeFrom(n.key)},${this.irTypeFrom(n.value)}>`;case"Set":return`Set<${this.irTypeFrom(n.elem)}>`;case"Tuple":{let s=n.elems.map(i=>this.irTypeFrom(i)),r=`__Tuple_${s.map(i=>i.replace(/[^A-Za-z0-9]/g,"_")).join("__")}`;if(!this.extraStructs.has(r)){this.tupleParts.set(r,s);let i={name:r,fields:s.map((a,p)=>({name:`_${p}`,type:a}))};this.extraStructs.set(r,i)}return r}case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${b(n)} to IR`)}}irType(t,n){if(!t)throw new Error("internal error: missing type for expression");return this.irTypeFrom(Y(t,n))}typeKey(t){return b(st(t))}mangleType(t){let n=st(t);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Map"?`Map_${this.mangleType(n.key)}_${this.mangleType(n.value)}`:n.kind==="Set"?`Set_${this.mangleType(n.elem)}`:n.kind==="Tuple"?`Tuple_${n.elems.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:b(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(t){if(t.args.length===0)return t.name;let n=this.typeKey(t),s=this.enumNames.get(n);if(s)return s;let r=`${t.name}__${t.args.map(e=>this.mangleType(e)).join("__")}`;this.enumNames.set(n,r);let i=this.res.enums.get(t.name);if(!i||!i.typeParams)throw new Error(`internal error: cannot specialize enum ${t.name}`);let a=new Map;i.typeParams.forEach((e,d)=>a.set(e,t.args[d]??z()));let p=i.variants.map(e=>({name:e.name,fields:e.fields.map(d=>Y(d,a))}));return this.enumShapes.set(r,{base:t.name,variants:p}),this.extraEnums.push({name:r,variants:p.map(e=>({name:e.name,fields:e.fields.map(d=>this.irTypeFrom(d))}))}),r}enumShape(t){let n=this.enumShapes.get(t);if(n)return n;let s=this.res.enums.get(t);if(!s)throw new Error(`internal error: unknown enum ${t}`);return{base:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields}))}}matchPattern(t,n,s){let r=L(t),i=st(n);if(r.kind==="Param"){s.set(r.name,i);return}if(r.kind==="List"&&i.kind==="List"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Map"&&i.kind==="Map"&&(this.matchPattern(r.key,i.key,s),this.matchPattern(r.value,i.value,s)),r.kind==="Set"&&i.kind==="Set"&&this.matchPattern(r.elem,i.elem,s),r.kind==="Tuple"&&i.kind==="Tuple")for(let a=0;a<r.elems.length&&a<i.elems.length;a++)this.matchPattern(r.elems[a],i.elems[a],s);if(r.kind==="Fn"&&i.kind==="Fn"){for(let a=0;a<r.params.length&&a<i.params.length;a++)this.matchPattern(r.params[a],i.params[a],s);this.matchPattern(r.ret,i.ret,s)}}build(){let t=[];for(let s of this.res.structs.values())t.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(i=>this.irTypeFrom(i))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return t.push(...this.extraStructs.values()),{functions:this.functions,structs:t,enums:[...n,...this.extraEnums]}}buildFunction(t,n,s){let r=t.params.map((h,u)=>({name:t.paramNames[u],type:this.irType(h,s)})),i=this.irType(t.returnType,s),a=this.boxedNow,p=new Set(this.res.boxedLocals.get(t)??[]);for(let h of t.captures)h.boxed&&p.add(h.name);this.boxedNow=p;let e=this.block(t.decl.body,s);this.boxedNow=a;let d={name:n,params:r,returnType:i,body:e,pos:t.decl.name.pos};return t.captures.length>0&&(d.captures=t.captures.map(h=>{let u=this.irType(h.type,s);return{name:h.name,type:h.boxed?`List<${u}>`:u}})),d}instantiate(t,n,s){let r=`${t.name}$${n.map(p=>this.typeKey(p)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let i=new Map;t.typeParams.forEach((p,e)=>i.set(p,st(n[e])));let a={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:t.decl.name.pos};return this.functions.push(a),Object.assign(a,this.buildFunction(t,r,i)),r}block(t,n){let s=[];for(let r of t.stmts)r.kind!=="nested_fn"&&s.push(...this.stmt(r,n));return{stmts:s}}ifStmt(t,n){let s=null;return t.else&&("stmts"in t.else?s=this.block(t.else,n):s={stmts:[...this.stmt(t.else,n)]}),{kind:"if",cond:this.expr(t.cond,n),then:this.block(t.then,n),else:s,pos:t.pos}}destructurePattern(t,n,s,r){if(t.kind==="wildcard")return[];if(t.kind==="name")return[{kind:"let",name:t.name.name,mutable:s,type:B(n),init:n,pos:t.name.pos}];let i=B(n),a=this.tupleParts.get(i);if(!a)throw new Error(`internal error: cannot destructure non-tuple IR type ${i}`);let p=[];for(let e=0;e<t.elems.length;e++){let d={kind:"field",base:n,field:`_${e}`,type:a[e],pos:r};if(t.elems[e].kind==="tuple"){let h=`__pat_${this.freshBind++}`;p.push({kind:"let",name:h,mutable:!1,type:a[e],init:d,pos:r}),p.push(...this.destructurePattern(t.elems[e],{kind:"var",name:h,type:a[e],pos:r},s,r))}else p.push(...this.destructurePattern(t.elems[e],d,s,r))}return p}stmt(t,n){switch(t.kind){case"let":case"var":{let s=this.expr(t.init,n),r=t.kind==="var";if(t.pattern.kind==="name"){let e=t.pattern.name.name;if(this.boxedNow.has(e)){let d=B(s),h=`List<${d}>`,u={kind:"list",elems:[s],elemType:d,type:h,pos:t.init.pos};return[{kind:"let",name:e,mutable:r,type:h,init:u,pos:t.pattern.name.pos}]}return[{kind:"let",name:t.pattern.name.name,mutable:r,type:B(s),init:s,pos:t.pattern.name.pos}]}if(t.pattern.kind==="wildcard")return[{kind:"expr",expr:s,pos:t.pos}];let i=`__pat_${this.freshBind++}`,a={kind:"let",name:i,mutable:!1,type:B(s),init:s,pos:t.pos},p={kind:"var",name:i,type:B(s),pos:t.pos};return[a,...this.destructurePattern(t.pattern,p,r,t.pos)]}case"assign":{let s=this.expr(t.value,n),r=t.target;if(r.kind==="field"){let i=this.expr(r,n);return[{kind:"field_assign",target:i,field:r.field.name,fieldType:B(i),value:s,pos:t.pos}]}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");if(this.boxedNow.has(r.name)){let i=B(s),a=`List<${i}>`,p={kind:"var",name:r.name,type:a,pos:r.pos},e={kind:"int",value:0n,pos:t.pos};return[{kind:"expr",expr:{kind:"list_set",list:p,index:e,value:s,elemType:i,pos:t.pos},pos:t.pos}]}return[{kind:"assign",name:r.name,type:B(s),value:s,pos:t.pos}]}case"if":return[this.ifStmt(t,n)];case"while":return[{kind:"while",cond:this.expr(t.cond,n),body:this.block(t.body,n),pos:t.pos}];case"for":{let s=this.expr(t.iterable,n),r=nt(B(s));if(r===null)throw new Error("internal error: for loop over a non-list");let i=this.block(t.body,n);if(t.pattern.kind==="name")return[{kind:"for",varName:t.pattern.name.name,varType:r,iterable:s,body:i,pos:t.pos}];let a=`__for_${this.freshBind++}`,p={kind:"var",name:a,type:r,pos:t.pos},e=t.pattern.kind==="tuple"?this.destructurePattern(t.pattern,p,!1,t.pos):[];return[{kind:"for",varName:a,varType:r,iterable:s,body:{stmts:[...e,...i.stmts]},pos:t.pos}]}case"return":{if(!t.value)return[{kind:"return",value:null,valueType:"Unit",pos:t.pos}];let s=this.expr(t.value,n);return[{kind:"return",value:s,valueType:B(s),pos:t.pos}]}case"break":return[{kind:"break",pos:t.pos}];case"continue":return[{kind:"continue",pos:t.pos}];case"expr_stmt":return[{kind:"expr",expr:this.expr(t.expr,n),pos:t.pos}];case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(t,n){return this.irType(this.res.exprTypes.get(t),n)}instantiateCall(t,n,s){let r=this.res.callTargets.get(t),i=this.res.callTypeArgs.get(t);if(i){let e=i.map(d=>st(Y(d,s)));return this.instantiate(r,e,t.pos)}let a=new Map;for(let e=0;e<r.params.length;e++){let d=Y(this.res.exprTypes.get(t.args[e]),s);this.matchPattern(r.params[e],d,a)}let p=r.typeParams.map(e=>{let d=a.get(e);if(!d)throw new Error(`internal error: cannot infer type parameter ${e} of ${r.name}`);return st(d)});return this.instantiate(r,p,t.pos)}makeClosure(t,n,s,r,i){let a=t.captures.map(p=>{let e=this.irType(p.type,r),d=p.boxed?`List<${e}>`:e;return{name:p.name,type:d,value:{kind:"var",name:p.name,type:d,pos:s}}});return{kind:"closure",fnName:i??t.name,fnType:n,captures:a,type:n,pos:s}}concatExpr(t,n,s){return{kind:"binary",op:"+",left:t,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(t,n,s){let r=this.expr(t.base,s),i=this.exprType(t,s),a=t.method.name;if(a!=="unwrap"&&a!=="expect")return this.optionResultMethod(t,n,r,i,s);let p=` at ${t.method.pos.file}:${t.method.pos.line}`,e=n.name==="Option",d=`__unwrap_${this.freshBind++}`,h={kind:"var",name:d,type:i,pos:t.pos},u;if(a==="unwrap")if(e)u={kind:"string",value:`called unwrap on Option::None${p}`,pos:t.pos};else if(this.irTypeFrom(n.args[1]??z())==="String"){let F={kind:"var",name:d,type:"String",pos:t.pos};u=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:t.pos},F,t.pos),{kind:"string",value:p,pos:t.pos},t.pos)}else u={kind:"string",value:`called unwrap on Result::Err${p}`,pos:t.pos};else{let $=this.expr(t.args[0],s);if(e)u=this.concatExpr($,{kind:"string",value:p,pos:t.pos},t.pos);else if(this.irTypeFrom(n.args[1]??z())==="String"){let M={kind:"var",name:d,type:"String",pos:t.pos},I=this.concatExpr($,{kind:"string",value:": ",pos:t.pos},t.pos);u=this.concatExpr(this.concatExpr(I,M,t.pos),{kind:"string",value:p,pos:t.pos},t.pos)}else u=this.concatExpr($,{kind:"string",value:p,pos:t.pos},t.pos)}let m={kind:"builtin",name:"panic",args:[u],argTypes:["String"],type:i,pos:t.method.pos},x=e?"Some":"Ok",_=e?"None":"Err",E=e?"String":this.irTypeFrom(n.args[1]??z());return{kind:"match",scrutinee:r,scrutineeType:B(r),arms:[{variant:x,variantIndex:0,bindings:[{name:d,type:i}],body:h},{variant:_,variantIndex:1,bindings:e?[]:[{name:d,type:E}],body:m}],type:i,pos:t.pos}}irVariant(t,n,s,r,i,a){return{kind:"variant",enumName:t,variant:n,variantIndex:s,args:r,type:i,pos:a}}applyFn(t,n,s,r){let i=B(t);return{kind:"call_fn",callee:t,fnType:i,args:[n],type:s,pos:r}}optionResultMethod(t,n,s,r,i){let a=t.method.name,p=n.name==="Option",e=B(s),d=p?this.irTypeFrom(n.args[0]??z()):this.irTypeFrom(n.args[0]??z()),h=p?"Unit":this.irTypeFrom(n.args[1]??z()),u=p?"Some":"Ok",m=p?"None":"Err",x=st(Y(this.res.exprTypes.get(t),i)),_=x.kind==="Enum"&&x.args.length>0?this.irTypeFrom(x.args[0]):r,E=x.kind==="Enum"&&x.args.length>1?this.irTypeFrom(x.args[1]):h,$=t.pos,F=(J,C,tt,Ct)=>({variant:J,variantIndex:C,bindings:tt,body:Ct}),M=`__or_${this.freshBind++}`,I=`__or_e_${this.freshBind++}`,w={kind:"var",name:M,type:d,pos:$},v={kind:"var",name:I,type:h,pos:$},O=J=>({kind:"bool",value:J,pos:$}),V=`__or_none_${this.freshBind++}`,Z={kind:"var",name:V,type:"Unit",pos:$},W=J=>({kind:"match",scrutinee:s,scrutineeType:e,arms:J,type:r,pos:$});if(a==="unwrap_or"){let J=this.expr(t.args[0],i);return W(p?[F(u,0,[{name:M,type:d}],w),F(m,1,[],J)]:[F(u,0,[{name:M,type:d}],w),F(m,1,[{name:I,type:h}],J)])}if(a==="is_some"||a==="is_none"){let J=a==="is_some";return W([F("Some",0,[{name:V,type:d}],O(J)),F("None",1,[],O(!J))])}if(a==="is_ok"||a==="is_err"){let J=a==="is_ok";return W([F("Ok",0,[{name:V,type:d}],O(J)),F("Err",1,[{name:V,type:h}],O(!J))])}if(a==="map"){let J=this.expr(t.args[0],i);if(p){let tt=this.applyFn(J,w,_,$);return W([F("Some",0,[{name:M,type:d}],this.irVariant(r,"Some",0,[tt],r,$)),F("None",1,[],this.irVariant(r,"None",1,[],r,$))])}let C=this.applyFn(J,w,_,$);return W([F("Ok",0,[{name:M,type:d}],this.irVariant(r,"Ok",0,[C],r,$)),F("Err",1,[{name:I,type:h}],this.irVariant(r,"Err",1,[v],r,$))])}if(a==="map_err"){let J=this.expr(t.args[0],i),C=this.applyFn(J,v,E,$);return W([F("Ok",0,[{name:M,type:d}],this.irVariant(r,"Ok",0,[w],r,$)),F("Err",1,[{name:I,type:h}],this.irVariant(r,"Err",1,[C],r,$))])}if(a==="and_then"){let J=this.expr(t.args[0],i);if(p){let tt=this.applyFn(J,w,r,$);return W([F("Some",0,[{name:M,type:d}],tt),F("None",1,[],this.irVariant(r,"None",1,[],r,$))])}let C=this.applyFn(J,w,r,$);return W([F("Ok",0,[{name:M,type:d}],C),F("Err",1,[{name:I,type:h}],this.irVariant(r,"Err",1,[v],r,$))])}if(a==="ok_or"){let J=this.expr(t.args[0],i);return W([F("Some",0,[{name:M,type:d}],this.irVariant(r,"Ok",0,[w],r,$)),F("None",1,[],this.irVariant(r,"Err",1,[J],r,$))])}throw new Error(`internal error: unknown Option/Result method ${a}`)}tupleStrFn(t,n){let s=this.tupleStrFns.get(t);if(s)return s;let r=this.tupleParts.get(t);if(!r)throw new Error(`internal error: ${t} is not a tuple struct`);let i=`__vel_tuple_str_${this.tupleStrFns.size}`;this.tupleStrFns.set(t,i);let a={kind:"var",name:"__t",type:t,pos:n},p=[{kind:"string",value:"(",pos:n}];for(let h=0;h<r.length;h++){h>0&&p.push({kind:"string",value:", ",pos:n});let u={kind:"field",base:a,field:`_${h}`,type:r[h],pos:n};this.tupleParts.has(r[h])?p.push(this.tupleStrCall(u,n)):p.push({kind:"builtin",name:"str",args:[u],argTypes:[r[h]],type:"String",pos:n})}p.push({kind:"string",value:")",pos:n});let e=p[0];for(let h=1;h<p.length;h++)e=this.concatExpr(e,p[h],n);let d={name:i,params:[{name:"__t",type:t}],returnType:"String",body:{stmts:[{kind:"return",value:e,valueType:"String",pos:n}]},pos:n};return this.functions.push(d),i}tupleStrCall(t,n){let s=B(t);return{kind:"call",name:this.tupleStrFn(s,n),args:[t],type:"String",pos:n}}makeBuiltinClosure(t,n,s){let{params:r,ret:i}=Ht(n),a=r.map((u,m)=>`__bp${m}`),p=r.map((u,m)=>({kind:"var",name:a[m],type:u,pos:s})),e=`__vel_builtin_${t}_${this.builtinWrapperCount++}`,d;if(t==="print")d={kind:"print",arg:p[0],argType:r[0],pos:s};else if(t==="push"){let u=nt(r[0]);if(u===null)throw new Error("internal error: push builtin value without a list");d={kind:"push",list:p[0],value:p[1],elemType:u,pos:s}}else if(t==="map"||t==="filter"){let u=nt(r[0]);if(u===null)throw new Error(`internal error: ${t} builtin value without a list`);let m=r[1];if(t==="map"){let x=nt(i);if(x===null)throw new Error("internal error: map builtin value without a list result");d={kind:"map",list:p[0],fn:p[1],fnType:m,elemType:u,outType:x,type:i,pos:s}}else d={kind:"filter",list:p[0],fn:p[1],fnType:m,elemType:u,type:i,pos:s}}else if(t==="fold"){let u=nt(r[0]);if(u===null)throw new Error("internal error: fold builtin value without a list");d={kind:"fold",list:p[0],init:p[1],fn:p[2],fnType:r[2],elemType:u,accType:r[1],type:i,pos:s}}else d={kind:"builtin",name:t==="to_string"?"str":t,args:p,argTypes:r,type:i,pos:s};let h=i==="Unit"?[{kind:"expr",expr:d,pos:s}]:[{kind:"return",value:d,valueType:i,pos:s}];return this.functions.push({name:e,params:r.map((u,m)=>({name:a[m],type:u})),returnType:i,body:{stmts:h},pos:s}),{kind:"closure",fnName:e,fnType:n,captures:[],type:n,pos:s}}makeMethodRefClosure(t,n,s){let r=this.exprType(t,s),i=this.expr(t.base,s),a=B(i),p=n.params.slice(1).map((x,_)=>({name:`__mp${_}`,type:this.irType(x,s)})),e=this.irType(n.returnType,s),d=`__vel_mref_${this.methodRefCount++}`,h={kind:"var",name:"__self",type:a,pos:t.pos},u=p.map(x=>({kind:"var",name:x.name,type:x.type,pos:t.pos})),m={kind:"call",name:n.name,args:[h,...u],type:e,pos:t.pos};return this.functions.push({name:d,params:p,returnType:e,body:{stmts:[{kind:"return",value:m,valueType:e,pos:t.pos}]},captures:[{name:"__self",type:a}],pos:t.pos}),{kind:"closure",fnName:d,fnType:r,captures:[{name:"__self",type:a,value:i}],type:r,pos:t.pos}}expr(t,n){switch(t.kind){case"int":return this.res.floatLits.has(t)?{kind:"float",value:Number(t.value),pos:t.pos}:{kind:"int",value:t.value,pos:t.pos};case"float":return{kind:"float",value:t.value,pos:t.pos};case"bool":return{kind:"bool",value:t.value,pos:t.pos};case"string":return{kind:"string",value:t.value,pos:t.pos};case"ident":{if(this.res.builtinValues.get(t))return this.makeBuiltinClosure(t.name,this.exprType(t,n),t.pos);let r=this.res.genericRefs.get(t);if(r){let a=r.typeArgs.map(e=>st(Y(e,n))),p=this.instantiate(r.sig,a,t.pos);return this.makeClosure(r.sig,this.exprType(t,n),t.pos,n,p)}let i=this.res.fnRefs.get(t);if(i)return this.makeClosure(i,this.exprType(t,n),t.pos,n);if(this.boxedNow.has(t.name)){let a=this.exprType(t,n),p=`List<${a}>`,e={kind:"var",name:t.name,type:p,pos:t.pos},d={kind:"int",value:0n,pos:t.pos};return{kind:"index",base:e,index:d,baseType:p,elemType:a,type:a,pos:t.pos}}return{kind:"var",name:t.name,type:this.exprType(t,n),pos:t.pos}}case"method_call":{let s=this.res.fieldCalls.get(t);if(s){let h={kind:"field",base:this.expr(t.base,n),field:t.method.name,type:this.irType(s,n),pos:t.method.pos},u=t.args.map(m=>this.expr(m,n));return{kind:"call_fn",callee:h,fnType:B(h),args:u,type:this.exprType(t,n),pos:t.pos}}let r=L(this.res.exprTypes.get(t.base));if(r.kind==="Enum"&&(r.name==="Result"||r.name==="Option"))return this.unwrapExpr(t,r,n);let i=st(Y(this.res.exprTypes.get(t.base),n));if(i.kind==="List"&&(t.method.name==="map"||t.method.name==="filter"||t.method.name==="fold")){let d=this.expr(t.base,n),h=this.irTypeFrom(i.elem),u=this.exprType(t,n);if(t.method.name==="fold"){let _=this.expr(t.args[0],n),E=this.expr(t.args[1],n);return{kind:"fold",list:d,init:_,fn:E,fnType:B(E),elemType:h,accType:B(_),type:u,pos:t.pos}}let m=this.expr(t.args[0],n),x=B(m);if(t.method.name==="map"){let _=Ht(x).ret;return{kind:"map",list:d,fn:m,fnType:x,elemType:h,outType:_,type:u,pos:t.pos}}return{kind:"filter",list:d,fn:m,fnType:x,elemType:h,type:u,pos:t.pos}}if(i.kind==="Map"||i.kind==="Set"){let d=i.kind==="Map"?"map":"set",h=i.kind==="Map"?this.irTypeFrom(i.key):this.irTypeFrom(i.elem),u=i.kind==="Map"?this.irTypeFrom(i.value):"Bool",m=t.method.name;return{kind:"collection",container:d,op:m,base:this.expr(t.base,n),args:t.args.map(x=>this.expr(x,n)),keyType:h,valueType:u,type:this.exprType(t,n),pos:t.pos}}let a=this.res.methodCalls.get(t),p=this.expr(t.base,n),e=t.args.map(d=>this.expr(d,n));return{kind:"call",name:a.name,args:[p,...e],type:this.exprType(t,n),pos:t.pos}}case"call":{if(t.calleeExpr){let h=t.args.map(x=>this.expr(x,n)),u=this.expr(t.calleeExpr,n),m=B(u);return{kind:"call_fn",callee:u,fnType:m,args:h,type:this.exprType(t,n),pos:t.pos}}if(t.callee==="print"){let h=this.expr(t.args[0],n);return this.tupleParts.has(B(h))?{kind:"print",arg:this.tupleStrCall(h,t.pos),argType:"String",pos:t.pos}:{kind:"print",arg:h,argType:B(h),pos:t.pos}}if((t.callee==="str"||t.callee==="to_string")&&t.args.length===1){let h=this.expr(t.args[0],n);if(this.tupleParts.has(B(h)))return this.tupleStrCall(h,t.pos)}if(t.callee==="push"){let h=this.expr(t.args[0],n),u=this.expr(t.args[1],n),m=nt(B(h));if(m===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:h,value:u,elemType:m,pos:t.pos}}if(Js.has(t.callee)){let h=t.args.map(u=>this.expr(u,n));return{kind:"builtin",name:t.callee==="to_string"?"str":t.callee,args:h,argTypes:h.map(u=>B(u)),type:this.exprType(t,n),pos:t.pos}}if(t.callee==="map"||t.callee==="filter"){let h=this.expr(t.args[0],n),u=this.expr(t.args[1],n),m=B(u),x=nt(B(h));if(x===null)throw new Error("internal error: map/filter over a non-list");let _=this.exprType(t,n);if(t.callee==="map"){let E=Ht(m).ret;return{kind:"map",list:h,fn:u,fnType:m,elemType:x,outType:E,type:_,pos:t.pos}}return{kind:"filter",list:h,fn:u,fnType:m,elemType:x,type:_,pos:t.pos}}if(t.callee==="fold"){let h=this.expr(t.args[0],n),u=this.expr(t.args[1],n),m=this.expr(t.args[2],n),x=B(m),_=nt(B(h));if(_===null)throw new Error("internal error: fold over a non-list");let E=B(u);return{kind:"fold",list:h,init:u,fn:m,fnType:x,elemType:_,accType:E,type:this.exprType(t,n),pos:t.pos}}let s=t.args.map(h=>this.expr(h,n)),r=this.res.mathCalls.get(t);if(r!==void 0)return r==="PI"||r==="E"?{kind:"float",value:r==="PI"?Math.PI:Math.E,pos:t.pos}:{kind:"builtin",name:`math.${r}`,args:s,argTypes:s.map(h=>B(h)),type:this.exprType(t,n),pos:t.pos};let i=this.res.webCalls.get(t);if(i!==void 0)return{kind:"web",op:i,args:s,type:this.exprType(t,n),pos:t.pos};let a=this.res.ioCalls.get(t);if(a!==void 0)return{kind:"io",op:a,args:s,type:this.exprType(t,n),pos:t.pos};let p=this.res.valueCalls.get(t);if(p!==void 0){let h=this.irType(p,n);return{kind:"call_fn",callee:{kind:"var",name:t.callee,type:h,pos:t.calleePos},fnType:h,args:s,type:this.exprType(t,n),pos:t.pos}}let e=this.res.callTargets.get(t);if(e.captures.length>0){let h=this.irType({kind:"Fn",params:e.params,ret:e.returnType},n);return{kind:"call_fn",callee:this.makeClosure(e,h,t.calleePos,n),fnType:h,args:s,type:this.exprType(t,n),pos:t.pos}}return{kind:"call",name:e.typeParams.length>0?this.instantiateCall(t,s,n):e.name,args:s,type:this.exprType(t,n),pos:t.pos}}case"unary":{let s=this.expr(t.operand,n);return{kind:"unary",op:t.op,operand:s,type:this.exprType(t,n),operandType:B(s),pos:t.pos}}case"binary":{let s=this.expr(t.left,n),r=this.expr(t.right,n),i=this.res.tensorBinary.get(t);if(i!==void 0){let a=i==="scale_rev";return{kind:"call",name:te+(a?"scale":i),args:a?[r,s]:[s,r],type:this.exprType(t,n),pos:t.pos}}if(t.op==="=="||t.op==="!="){let a=st(Y(this.res.exprTypes.get(t.left),n));if(a.kind==="List"||a.kind==="Map"||a.kind==="Set"||a.kind==="Tuple"){let p={kind:"builtin",name:"eq",args:[s,r],argTypes:[B(s),B(r)],type:"Bool",pos:t.pos};return t.op==="=="?p:{kind:"unary",op:"!",operand:p,type:"Bool",operandType:"Bool",pos:t.pos}}}return{kind:"binary",op:t.op,left:s,right:r,type:this.exprType(t,n),operandType:B(s),pos:t.pos}}case"struct_lit":{let s=this.res.structs.get(t.structName),r=t.fields.map(i=>{let a=s.fields.find(p=>p.name===i.name.name);return{name:i.name.name,type:this.irType(a.type,n),value:this.expr(i.value,n)}});return{kind:"struct_lit",name:t.structName,fields:r,type:t.structName,pos:t.pos}}case"field":{let s=this.res.methodRefs.get(t);if(s)return this.makeMethodRefClosure(t,s,n);let r=this.expr(t.base,n),i=/^[0-9]+$/.test(t.field.name)?`_${t.field.name}`:t.field.name;return{kind:"field",base:r,field:i,type:this.exprType(t,n),pos:t.pos}}case"tuple":{let s=this.exprType(t,n),r=this.tupleParts.get(s);if(!r)throw new Error(`internal error: tuple expression has non-tuple type ${s}`);let i=t.elems.map((a,p)=>({name:`_${p}`,type:r[p],value:this.expr(a,n)}));return{kind:"struct_lit",name:s,fields:i,type:s,pos:t.pos}}case"fn_expr":{let s=this.res.lambdaSigs.get(t);if(!s)throw new Error("internal error: anonymous function has no signature");let r=this.exprType(t,n);return this.makeClosure(s,r,t.pos,n)}case"variant":{let s=st(Y(this.res.exprTypes.get(t),n));if(s.kind==="Map"||s.kind==="Set"){let e=s.kind==="Map"?"map":"set",d=s.kind==="Map"?this.irTypeFrom(s.key):this.irTypeFrom(s.elem),h=s.kind==="Map"?this.irTypeFrom(s.value):"Bool";return{kind:"collection",container:e,op:"new",base:null,args:[],keyType:d,valueType:h,type:this.irTypeFrom(s),pos:t.pos}}let r=this.exprType(t,n),a=this.enumShape(r).variants.findIndex(e=>e.name===t.variant.name),p=t.args.map(e=>this.expr(e,n));return{kind:"variant",enumName:r,variant:t.variant.name,variantIndex:a,args:p,type:r,pos:t.pos}}case"match":{let s=this.expr(t.scrutinee,n),r=B(s),i=this.enumShape(r),a=t.arms.map(p=>{let e=i.variants.findIndex(u=>u.name===p.pattern.variant.name),d=i.variants[e],h=p.pattern.bindings.map((u,m)=>({name:u.name,type:this.irType(d.fields[m],n)}));return{variant:d.name,variantIndex:e,bindings:h,body:this.expr(p.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:a,type:this.exprType(t,n),pos:t.pos}}case"try":{let s=this.expr(t.expr,n),r=B(s),i=L(this.res.exprTypes.get(t.expr));if(i.kind!=="Enum"||i.name!=="Result"&&i.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:r,enumKind:i.name==="Result"?"result":"option",type:this.exprType(t,n),pos:t.pos}}case"list":{let s=this.exprType(t,n),r=nt(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:t.elems.map(i=>this.expr(i,n)),elemType:r,type:s,pos:t.pos}}case"index":{let s=this.expr(t.base,n),r=this.expr(t.index,n),i=B(s),a=nt(i);if(a===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:i,elemType:a,type:this.exprType(t,n),pos:t.pos}}case"if_expr":{let s=this.expr(t.cond,n),r=this.expr(t.thenExpr,n),i=this.expr(t.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:i,type:this.exprType(t,n),pos:t.pos}}case"interp":{let s=[];for(let i of t.parts)if(typeof i=="string")s.push({kind:"string",value:i,pos:t.pos});else{let a=this.expr(i,n);B(a)==="String"?s.push(a):this.tupleParts.has(B(a))?s.push(this.tupleStrCall(a,i.pos)):s.push({kind:"builtin",name:"str",args:[a],argTypes:[B(a)],type:"String",pos:i.pos})}if(s.length===0)return{kind:"string",value:"",pos:t.pos};let r=s[0];for(let i=1;i<s.length;i++){let a=s[i];r={kind:"binary",op:"+",left:r,right:a,type:"String",operandType:"String",pos:t.pos}}return r}}}};function ss(c){let t=new nn(c).build();return ns(t),t}function Me(c){return!1}function rs(c){throw new Error("file imports are not available in the browser playground")}function Kt(...c){let t="";for(let s of c)s&&(s.startsWith("/")?t=s:t=t===""?s:`${t.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of t.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(t.startsWith("/")?"/":"")+n.join("/")}function pe(c){let t=c.lastIndexOf("/");return t<0?".":t===0?"/":c.slice(0,t)}function ce(c){let t=c.lastIndexOf("/");return t<0?c:c.slice(t+1)}function is(c){return String(c).replace(/^file:\/\//,"")}var Hs={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Ws(c){return Hs[c]}function as(c,t){let n=[],s=t.length,r=0,i=1,a=1,p=()=>({file:c,line:i,col:a,offset:r}),e=()=>{let h=t[r];return r+=1,h===`
`?(i+=1,a=1):a+=1,h},d=(h,u,m,x,_)=>{let E={kind:h,text:t.slice(x,r),line:u,col:m,offset:x,endOffset:r,endCol:a};_!==void 0&&(E.str=_),n.push(E)};for(;r<s;){let h=t[r];if(h===" "||h==="	"||h==="\r"){e();continue}if(h===`
`){let _=i,E=a,$=r;e(),d("newline",_,E,$);continue}if(h==="/"&&t[r+1]==="/"){for(;r<s&&t[r]!==`
`;)e();continue}if(h==="/"&&t[r+1]==="*"){let _=p();e(),e();let E=!1;for(;r<s;){if(t[r]==="*"&&t[r+1]==="/"){e(),e(),E=!0;break}e()}if(!E)throw f("E0104","unterminated block comment",_,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(h)){let _=i,E=a,$=r;for(;r<s&&/[A-Za-z0-9_]/.test(t[r]);)e();let F=t.slice($,r),M=Ws(F);d(M??"ident",_,E,$);continue}if(/[0-9]/.test(h)){let _=i,E=a,$=r;if(n[n.length-1]?.kind==="."){for(;r<s&&/[0-9_]/.test(t[r]);)e();d("int",_,E,$);continue}let F=!1,M=()=>{for(;r<s&&/[0-9_]/.test(t[r]);)e()};if(M(),t[r]==="."&&/[0-9]/.test(t[r+1]??"")&&(F=!0,e(),M()),t[r]==="e"||t[r]==="E"){let w=t[r+1]??"",v=t[r+2]??"";(/[0-9]/.test(w)||(w==="+"||w==="-")&&/[0-9]/.test(v))&&(F=!0,e(),(t[r]==="+"||t[r]==="-")&&e(),M())}if(r<s&&/[A-Za-z_]/.test(t[r]))throw f("E0105","invalid number literal",{file:c,line:_,col:E,offset:$},r-$,"numbers cannot contain letters; use `_` to separate digits");let I=t.slice($,r);if(/__|^_|_$|_\.|\._/.test(I))throw f("E0105","invalid number literal",{file:c,line:_,col:E,offset:$},I.length,"`_` can only separate digits");d(F?"float":"int",_,E,$);continue}if(h==='"'){let _=i,E=a,$=r;e();let F="",M=!1;for(;r<s;){let I=t[r];if(I==='"'){e(),M=!0;break}if(I===`
`)break;if(I==="\\"){let w=i,v=a,O=r;if(e(),r>=s)break;let V=e();switch(V){case"{":F+="\uE001";break;case"}":F+="\uE002";break;case"n":F+=`
`;break;case"t":F+="	";break;case"r":F+="\r";break;case"\\":F+="\\";break;case'"':F+='"';break;case"0":F+="\0";break;default:throw f("E0103",`invalid escape sequence \`\\${V}\``,{file:c,line:w,col:v,offset:O},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}F+=e()}if(!M)throw f("E0102","unterminated string literal",{file:c,line:_,col:E,offset:$},1,'add a closing `"` on the same line');d("string",_,E,$,F);continue}let u=t.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(u)){let _=i,E=a,$=r;e(),e(),d(u,_,E,$);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(h)){let _=i,E=a,$=r;e(),d(h,_,E,$);continue}throw f("E0101",`unexpected character \`${h}\``,p(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:i,col:a,offset:r,endOffset:r,endCol:a}),n}var os=["pub"],ls={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function xt(c,t){return c==="eof"?"end of file":c==="newline"?"end of line":c==="string"?"a string":c==="ident"?`\`${t}\``:`\`${t}\``}var Ce=class{constructor(t,n){N(this,"tokens");N(this,"i",0);N(this,"file");N(this,"noStructLit",!1);this.file=t,this.tokens=as(t,n)}peek(t=0){return this.tokens[Math.min(this.i+t,this.tokens.length-1)]}advance(){let t=this.peek();return t.kind!=="eof"&&(this.i+=1),t}check(t){return this.peek().kind===t}match(t){return this.check(t)?this.advance():null}posOf(t){return{file:this.file,line:t.line,col:t.col,offset:t.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(t,n,s){let r=this.peek();if(r.kind===t)return this.advance();throw f("E0201",`expected ${n}, found ${xt(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(t){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw os.includes(n.kind)||n.kind==="match"?f("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):f("E0201",`expected ${t}, found ${xt(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let t=[],n=[];for(this.skipSeparators();this.check("import");){if(t.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw f("E0202",`expected a newline after the import, found ${xt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let a=this.advance();r=this.posOf(a),this.expect("[","`[` after `#`");let p=this.peek();if(p.kind!=="ident"||p.text!=="test")throw f("E0202",`unknown attribute \`${p.text}\``,this.posOf(p),Math.max(1,p.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let i=this.peek();if(i.kind==="fn"){let a=this.parseFn();s&&(a.test=!0),n.push(a)}else if(i.kind==="struct"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(i.kind==="enum"){if(s)throw f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?f("E0202","`#[test]` can only mark a function",r??this.posOf(i),4,"put `#[test]` above a top-level `fn`"):i.kind==="import"?f("E0203","imports must come before other items",this.posOf(i),i.text.length,"move all `import` lines to the top of the file"):i.kind==="as"?f("E0203","`as` is only used in `import name as alias`",this.posOf(i),i.text.length):os.includes(i.kind)?f("E0203",`\`${i.text}\` declarations are planned and not supported yet`,this.posOf(i),i.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):f("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(i),Math.max(1,i.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let a=this.peek();throw f("E0202",`expected a newline after the declaration, found ${xt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}this.skipSeparators()}return{imports:t,items:n}}parseImport(){let t=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let i=this.check("::")?"::":"/";this.advance();let a=this.expectIdent("a module name part after `::`");s+=i+a.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let r=null;return this.check("as")&&(this.advance(),r=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:r,pos:this.posOf(t)}}parseStruct(){let t=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let a=this.parseType();if(s.push({name:i,type:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the field, found ${xt(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:r.offset}}parseEnum(){let t=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let i=this.expectIdent("a variant name"),a=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:i,fields:a,pos:i.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the variant, found ${xt(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:r.offset}}parseFn(){let t=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let e=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let d=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:e,type:d,pos:e.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let e=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let d=this.parseType();if(i.push({name:e,type:d,pos:e.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let a=null;this.match("->")&&(this.skipNewlines(),a=this.parseType()),this.skipNewlines();let p=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:r,params:i,returnType:a,body:p,pos:this.posOf(t),endCol:p.endCol}}parseType(){let t=this.peek();if(t.kind==="("){let i=this.advance(),a=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let p=this.expect(")","`)` to close the tuple type");if(a.length<2)throw f("E0329","a tuple type needs at least two element types",this.posOf(i),1,"write `(Int, String)`; a single type in parentheses is just that type");return{name:"tuple",args:a,pos:this.posOf(i),endCol:p.endCol}}if(t.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let a=this.parseType();return{name:"fn",args:i,fnReturn:a,pos:this.posOf(t),endCol:t.endCol}}if(t.kind!=="ident")throw f("E0201",`expected a type, found ${xt(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[t.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(t),endCol:t.endCol}}parseBlock(){let t=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: this block is not closed",this.posOf(t),1,"add a `}` to close the block");let r=this.parseStmt();if(n.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let i=this.peek();throw f("E0202",`expected a newline or \`;\` after the statement, found ${xt(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(t),endCol:t.endCol,endOffset:s.offset}}parseStmt(){let t=this.peek();switch(t.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(t),endCol:t.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(t)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(t)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw f("E0203",`\`${t.text}\` is reserved for a planned feature and not supported yet`,this.posOf(t),t.text.length,"see docs/spec/02-syntax.md");case"import":throw f("E0203","`import` is only allowed at the top of a file",this.posOf(t),t.text.length,"move the import to the top of the file");default:break}if(t.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(t)}}if(t.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let r=this.advance(),i={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let a={kind:"field",base:s,field:i,pos:this.posOf(t)},p=this.parseExpr();return{kind:"assign",target:a,value:p,pos:this.posOf(t)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let t=this.expect("for","`for`"),n=this.parseBindPattern("a loop variable or tuple pattern");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let i=this.parseBlock();return{kind:"for",pattern:n,iterable:r,body:i,pos:this.posOf(t),endCol:t.endCol}}parseBindPattern(t){if(this.peek().kind==="("){let r=this.advance(),i=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseBindPattern("a binding name or nested tuple pattern")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}let a=this.expect(")","`)` to close the tuple pattern");if(i.length<2)throw f("E0329","a tuple pattern needs at least two slots",this.posOf(r),1,"write `(a, b)`; use a plain name to bind one value");return{kind:"tuple",elems:i,pos:this.posOf(r)}}let s=this.expectIdent(t);return s.name==="_"?{kind:"wildcard",pos:s.pos}:{kind:"name",name:s,pos:s.pos}}parseLet(){let t=this.advance(),n=this.peek(),s=this.parseBindPattern("a variable name or tuple pattern"),r=null;this.match(":")&&(this.skipNewlines(),r=this.parseType());let i=s.kind==="name"?" "+s.name.name:" this pattern";this.expect("=",`\`=\` and a value after \`${t.text}${i}\``,`write \`${t.text}${i} = <value>\``);let a=this.parseExpr();return{kind:t.kind==="var"?"var":"let",pattern:s,type:r,init:a,pos:this.posOf(t)}}parseCond(){let t=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=t}}parseIf(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,i=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=i,{kind:"if",cond:n,then:s,else:r,pos:this.posOf(t),endCol:s.endCol}}parseWhile(){let t=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(t),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let t=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();t=this.binary("||",t,s,n)}return t}parseAnd(){let t=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();t=this.binary("&&",t,s,n)}return t}parseEquality(){let t=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();t=this.binary(n.text,t,s,n)}return t}parseComparison(){let t=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();t=this.binary(n.text,t,s,n)}return t}parseAdditive(){let t=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();t=this.binary(n.text,t,s,n)}return t}parseMultiplicative(){let t=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();t=this.binary(n.text,t,s,n)}return t}binary(t,n,s,r){return{kind:"binary",op:t,left:n,right:s,pos:n.pos,opPos:this.posOf(r)}}parseUnary(){let t=this.peek();if(t.kind==="-"||t.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:t.kind,operand:n,pos:this.posOf(t)}}return this.parsePostfix()}parsePostfix(){let t=this.parsePrimary();for(;;){if(this.check("(")){this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let r=t,i=r.kind==="ident"?ls[r.name]:void 0;i&&r.kind==="ident"?t={kind:"variant",enumName:i,enumPos:r.pos,variant:{name:r.name,pos:r.pos,endCol:r.endCol},args:n,pos:r.pos}:r.kind==="ident"?t={kind:"call",callee:r.name,typeArgs:r.typeArgs,args:n,pos:r.pos,calleePos:r.pos,calleeEndCol:r.endCol}:t={kind:"call",callee:"",calleeExpr:r,args:n,pos:r.pos,calleePos:r.pos};continue}if(this.check(".")){this.advance();let n;if(this.check("int")){let s=this.advance();n={name:s.text.replace(/_/g,""),pos:this.posOf(s),endCol:s.endCol}}else n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),t={kind:"method_call",base:t,method:n,args:s,pos:t.pos};continue}t={kind:"field",base:t,field:n,pos:t.pos};continue}if(this.check("?")){let n=this.advance();t={kind:"try",expr:t,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),t={kind:"index",base:t,index:s,pos:t.pos};continue}break}return t}parsePattern(){let t=this.expectIdent("an enum name"),n=t,s,r=ls[t.name];if(this.check("::")||!r){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let a=this.expectIdent("a variant name"),p=[t.name,a.name];for(;this.check("::");)this.advance(),a=this.expectIdent("a variant name"),p.push(a.name);n=a,s={name:p.slice(0,-1).join("::"),pos:t.pos,endCol:t.endCol}}else s={name:r,pos:t.pos,endCol:t.endCol};let i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:i,pos:s.pos}}parseMatch(){let t=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw f("E0202","unexpected end of file: the match is not closed",this.posOf(t),5,"add a `}` after the last arm");let i=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let a=this.parseExpr();if(s.push({pattern:i,body:a,pos:i.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let p=this.peek();throw f("E0202",`expected \`,\` or a newline after the match arm, found ${xt(p.kind,p.text)}`,this.posOf(p),Math.max(1,p.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(t),closeOffset:r.offset}}parseStructLit(t){return this.parseStructLitName(t.text,this.posOf(t),t.endCol)}parseStructLitName(t,n,s){this.expect("{","`{` to start the struct literal");let r=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let a=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let p=this.parseExpr();if(r.push({name:a,value:p}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=i}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:t,namePos:n,fields:r,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let t=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),t}parseIfExpr(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,f("E0202","an `if` expression needs an `else` branch",this.posOf(t),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let i;return this.check("if")?i=this.parseIfExpr():i=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:i,pos:this.posOf(t)}}parseIfExprBranch(){let t=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw f("E0202","an `if` expression branch needs one expression",this.posOf(t),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw f("E0202",`an \`if\` expression branch holds one expression, found ${xt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(t){let n=t.str??"",s=this.posOf(t),r=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:t.endCol};let i=[],a="",p=0,e=()=>{a.length>0&&(i.push(a),a="")};for(;p<n.length;){let d=n[p];if(d==="\uE001"){a+="{",p+=1;continue}if(d==="\uE002"){a+="}",p+=1;continue}if(d==="{"){e();let h=p;p+=1;let u=1,m=null,x=!1;for(;p<n.length&&u>0;){let $=n[p];if(m!==null)x?x=!1:$==="\\"?x=!0:$===m&&(m=null);else if($==='"'||$==="'")m=$;else if($==="{")u+=1;else if($==="}"&&(u-=1,u===0))break;p+=1}if(u!==0)throw f("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let _=n.slice(h+1,p);if(_.trim().length===0)throw f("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let E=qs(t.line,t.col,_);i.push(E),p+=1;continue}if(d==="}"){a+="}",p+=1;continue}a+=d,p+=1}return e(),i.length===1&&typeof i[0]=="string"?{kind:"string",value:i[0],pos:s,endCol:t.endCol}:{kind:"interp",parts:i,pos:s,endCol:t.endCol}}parseTypeArgList(){this.expect("<","`<` to start the type arguments");let t=[];if(this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),t.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}return this.expect(">","`>` to close the type arguments"),t}parsePrimary(){let t=this.peek();switch(t.kind){case"int":{this.advance();let n=t.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw f("E0105",`invalid integer literal \`${t.text}\``,this.posOf(t),t.text.length)}if(s>9223372036854775807n)throw f("E0105",`integer literal \`${t.text}\` is too large for Int (64-bit)`,this.posOf(t),t.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"float":{this.advance();let n=Number(t.text.replace(/_/g,""));if(!Number.isFinite(n))throw f("E0105",`float literal \`${t.text}\` is not a finite number`,this.posOf(t),t.text.length);return{kind:"float",value:n,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:t.kind==="true",pos:this.posOf(t),endCol:t.endCol};case"string":return this.advance(),this.parseInterpolatedString(t);case"ident":{this.advance();let n;if(this.check("::")&&this.peek(1).kind==="<")this.advance(),n=this.parseTypeArgList();else if(this.check("<")){let r=this.i;try{let i=this.parseTypeArgList(),a=this.peek().kind;a==="("||a==="."||a==="?"||a==="["||a==="newline"||a===";"||a===","||a===")"||a==="]"||a==="}"||a==="eof"?n=i:this.i=r}catch{this.i=r}}let s=[t];for(;this.check("::");){this.advance();let r=this.peek();if(r.kind!=="ident")throw f("E0201","expected a name after `::`",this.posOf(r),Math.max(1,r.text.length));this.advance(),s.push(r)}if(s.length>1){let r=s.map(d=>d.text),i=this.posOf(s[0]);if(r.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(r.join("::"),i,s[s.length-1].endCol);let a=this.check("("),p=a?this.parseArgList():[];if(r.length===2)return{kind:"variant",enumName:r[0],enumPos:i,variant:{name:r[1],pos:this.posOf(s[1]),endCol:s[1].endCol},args:p,called:a,pos:i};let e=s[s.length-1];return{kind:"variant",enumName:r.slice(0,-1).join("::"),enumPos:i,variant:{name:e.text,pos:this.posOf(e),endCol:e.endCol},args:p,called:a,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(t):t.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(t),variant:{name:"None",pos:this.posOf(t),endCol:t.endCol},args:[],pos:this.posOf(t)}:{kind:"ident",name:t.text,typeArgs:n,pos:this.posOf(t),endCol:t.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(t)}}case"fn":{let n=this.advance();this.expect("(","`(` after `fn` in an anonymous function");let s=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let a=this.expectIdent("a parameter name");this.expect(":","`:` and a parameter type","write a parameter as `x: Int`"),this.skipNewlines();let p=this.parseType();if(s.push({name:a,type:p,pos:a.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the anonymous function parameters");let r=null;this.skipNewlines(),this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let i=this.parseBlock();return{kind:"fn_expr",params:s,returnType:r,body:i,pos:this.posOf(n),endCol:n.endCol}}case"(":{let n=this.advance(),s=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let r=this.parseExpr();if(this.skipNewlines(),this.check(",")){let i=[r];for(;this.match(",")&&(this.skipNewlines(),!this.check(")"));)i.push(this.parseExpr()),this.skipNewlines();let a=this.expect(")","`)` to close the tuple");return{kind:"tuple",elems:i,pos:this.posOf(n),endCol:a.endCol}}return this.expect(")","`)` to close the expression"),r}finally{this.noStructLit=s}}default:throw f("E0202",`expected an expression, found ${xt(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}}};function sn(c,t){return new Ce(c,t).parseProgram()}function qs(c,t,n){let s=new Ce("<interpolation>",n);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let i=s.peek();throw f("E0202",`unexpected ${xt(i.kind,i.text)} in an interpolated expression`,{file:"<interpolation>",line:c,col:t,offset:0},Math.max(1,i.text.length))}return r}var ps=Kt(pe(is("file:///velith/compiler/src/modules.ts")),"../../stdlib"),cs=new Set(["tensor","nn","json","json_file","text","time","format"]);function Ks(c){return c.startsWith("std::")?c.slice(5):c.startsWith("std/")?c.slice(4):c}function Ds(c){let t=Math.max(c.lastIndexOf("::"),c.lastIndexOf("/"));return t>=0?c.slice(t+(c[t]===":"?2:1)):c}function zs(c,t){return c==="."||c===""||c==="/"?t:`${c.replace(/\/+$/,"")}/${t}`}var rn=class{constructor(t={}){N(this,"cache",new Map);N(this,"loading",new Map);N(this,"stack",[]);N(this,"completed",[]);N(this,"counter",0);N(this,"rootPath","");N(this,"builtinWeb",null);N(this,"builtinIo",null);N(this,"builtinMath",null);N(this,"options");this.options=t}get virtual(){return this.options.files!==void 0}virtualSource(t){let n=this.options.files;if(n){let s=n.get(t);if(s!==void 0)return s;if(t.startsWith("stdlib/")&&t.endsWith(".vel"))return this.options.stdlib?.get(t.slice(7,-4))}}overrideFor(t){if(!this.options.overrides)return;let n=this.options.overrides.get(t);return n!==void 0?n:this.options.overrides.get(Kt(t))}fileExists(t){return this.virtual?this.virtualSource(t)!==void 0:this.overrideFor(t)!==void 0?!0:Me(t)}stdlibNameForPath(t){let n=ce(t);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?pe(t)!=="stdlib"&&!t.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:pe(t)!==ps?null:cs.has(s)?s:null}loadRoot(t,n){let s=this.virtual?t:Kt(t);this.rootPath=s;let r=sn(t,n);this.loadModule(r,s,t,!0);let i=[];for(let a of this.completed)i.push(...a.items);return{imports:[],items:i}}loadModule(t,n,s,r){let i=this.cache.get(n);if(i)return i;this.loading.has(n)&&this.cycleError(t,n);let a=this.stdlibNameForPath(n),p=r?"":a!==null?`__std_${a}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let e=new Map;for(let x of t.imports){let _=x.module.name,E=x.alias?x.alias.name:Ds(_);if(e.has(E))throw f("E0406",`module alias \`${E}\` is imported more than once`,x.alias?x.alias.pos:x.module.pos,E.length,"give each import a different alias");let $=V=>{e.set(E,{alias:E,pos:x.pos,module:V}),_!==E&&!e.has(_)&&e.set(_,{alias:_,pos:x.pos,module:V})};if(_==="web"){$(this.webModule());continue}if(Rn(_)!==null){$(this.ioModule());continue}let F=Ks(_),M=this.virtual?zs(pe(n),`${_}.vel`):Kt(pe(n),`${_}.vel`);if(An(_)!==null&&(_!=="math"||!this.fileExists(M))){$(this.mathModule());continue}if(!this.fileExists(M)){let V=this.options.packages?.get(_)??this.options.packages?.get(_.replace(/_/g,"-"));if(V&&!this.virtual&&this.fileExists(V.entry))M=V.entry;else{let Z=!1;if(!this.virtual)for(let W of this.options.searchDirs??[]){let J=Kt(W,`${_}.vel`);if(Me(J)){M=J,Z=!0;break}}if(!Z)if(this.virtual)this.options.stdlib?.has(F)&&(M=`stdlib/${F}.vel`);else{let W=Kt(ps,`${F}.vel`);cs.has(F)&&Me(W)&&(M=W)}}}let I=this.loading.get(M);if(I!==void 0){let V=[...this.stack.slice(I),M].map(Z=>ce(Z)).join(" -> ");throw f("E0406",`circular import: ${V}`,x.module.pos,_.length,"remove one import from the cycle")}if(!this.fileExists(M)){let V=this.options.packages&&this.options.packages.size>0?`looked next to \`${ce(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${ce(s)}\` and in stdlib/`;throw f("E0406",`cannot find module file \`${_}.vel\``,x.module.pos,_.length,`${V}; create the file or fix the import name`)}let w;try{w=this.overrideFor(M)??(this.virtual?this.virtualSource(M)??"":rs(M,"utf8"))}catch{throw f("E0406",`cannot read module file \`${M}\``,x.module.pos,_.length)}let v=sn(M,w),O=this.loadModule(v,M,M,!1);$(O)}let d=new Map;for(let x of t.items){if(x.kind==="fn"&&x.receiver)continue;let _=x.name.name;if(d.has(_))continue;let E=p+_;d.set(_,{canonical:E,kind:x.kind,arity:x.kind==="fn"?x.params.length:void 0})}a==="time"&&d.set("sleep_ms",{canonical:"__time__sleep_ms",kind:"fn",arity:1});let h={path:n,prefix:p,isRoot:r,own:d,imports:e,localFns:new Set},u=[];for(let x of t.items)if(x.kind==="fn")x.receiver||(x.name.name=h.own.get(x.name.name)?.canonical??x.name.name),this.rewriteFn(x,h),u.push(x);else if(x.kind==="struct"){x.name.name=h.own.get(x.name.name)?.canonical??x.name.name;for(let _ of x.fields)_.type=this.rewriteType(_.type,h);u.push(x)}else{x.name.name=h.own.get(x.name.name)?.canonical??x.name.name;for(let _ of x.variants)_.fields=_.fields.map(E=>this.rewriteType(E,h));u.push(x)}let m={path:n,prefix:p,exports:d,items:u};return this.cache.set(n,m),this.loading.delete(n),this.stack.pop(),this.completed.push(m),m}webModule(){if(this.builtinWeb)return this.builtinWeb;let t=new Map;t.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(Bt))t.set(n,{canonical:jn(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:t,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let t=new Map;for(let n of Object.keys(re))t.set(n,{canonical:Mn(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:t,items:[]},this.builtinIo}mathModule(){if(this.builtinMath)return this.builtinMath;let t=new Map;for(let n of Object.keys(ie))t.set(n,{canonical:De(n),kind:"fn"});for(let n of Object.keys(me))t.set(n,{canonical:De(n),kind:"fn",arity:0});return this.builtinMath={path:"<builtin:math>",prefix:"__math__",exports:t,items:[]},this.builtinMath}cycleError(t,n){let s=this.loading.get(n)??0,r=[...this.stack.slice(s),n].map(a=>ce(a)).join(" -> "),i=t.items[0]?.pos??t.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw f("E0406",`circular import: ${r}`,i,1,"remove one import from the cycle")}resolveModuleExport(t,n,s,r){let i=t.imports.get(n);if(!i)throw f("E0406",`unknown module alias \`${n}\``,r,n.length,"add `import name` at the top of the file");let a=i.module.exports.get(s);if(!a)throw f("E0406",`module \`${n}\` has no export \`${s}\``,r,n.length,"all top-level functions, structs and enums in that file are exported");return a}resolveEnumName(t,n,s){if(t.includes("::")){let r=t.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(s,i,a,n);if(p.kind!=="enum")throw f("E0406",`module \`${i}\` export \`${a}\` is not an enum`,n,i.length);return p.canonical}return s.own.get(t)?.canonical??t}rewriteType(t,n){if(t.name==="fn")return{...t,args:t.args.map(r=>this.rewriteType(r,n)),fnReturn:t.fnReturn?this.rewriteType(t.fnReturn,n):t.fnReturn};let s=t.name;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(n,i,a,t.pos);if(p.kind==="fn")throw f("E0406",`module \`${i}\` export \`${a}\` is a function, not a type`,t.pos,i.length);s=p.canonical}else if(n.own.has(s)){let r=n.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of n.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...t,name:s,args:t.args.map(r=>this.rewriteType(r,n))}}collectLocalFns(t){let n=new Set,s=i=>{for(let a of i.stmts)a.kind==="nested_fn"?(n.add(a.decl.name.name),s(a.decl.body)):r(a)},r=i=>{i.kind==="if"?(s(i.then),i.else&&("stmts"in i.else?s(i.else):r(i.else))):(i.kind==="while"||i.kind==="for")&&s(i.body)};return s(t.body),n}rewriteFn(t,n){let s=this.collectLocalFns(t),r=n.localFns;n.localFns=s,t.receiver&&(t.receiver.type=this.rewriteType(t.receiver.type,n));for(let i of t.params)i.type=this.rewriteType(i.type,n);t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),n.localFns=r}rewriteBlock(t,n){for(let s of t.stmts)this.rewriteStmt(s,n)}rewriteStmt(t,n){switch(t.kind){case"let":case"var":t.type&&(t.type=this.rewriteType(t.type,n)),t.init=this.rewriteExpr(t.init,n);return;case"assign":t.target=this.rewriteExpr(t.target,n),t.value=this.rewriteExpr(t.value,n);return;case"if":this.rewriteIf(t,n);return;case"while":t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.body,n);return;case"for":t.iterable=this.rewriteExpr(t.iterable,n),this.rewriteBlock(t.body,n);return;case"nested_fn":for(let s of t.decl.params)s.type=this.rewriteType(s.type,n);t.decl.returnType&&(t.decl.returnType=this.rewriteType(t.decl.returnType,n)),this.rewriteBlock(t.decl.body,n);return;case"return":t.value&&(t.value=this.rewriteExpr(t.value,n));return;case"break":case"continue":return;case"expr_stmt":t.expr=this.rewriteExpr(t.expr,n);return}}rewriteIf(t,n){t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.then,n),t.else&&("stmts"in t.else?this.rewriteBlock(t.else,n):this.rewriteIf(t.else,n))}rewritePattern(t,n){t.enumName.name=this.resolveEnumName(t.enumName.name,t.enumName.pos,n)}rewriteExpr(t,n){switch(t.kind){case"int":case"float":case"bool":case"string":case"ident":return t;case"call":{if(t.calleeExpr)return t.calleeExpr=this.rewriteExpr(t.calleeExpr,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;if(!n.localFns.has(t.callee)){let s=n.own.get(t.callee);s&&s.kind==="fn"&&(t.callee=s.canonical)}return t.args=t.args.map(s=>this.rewriteExpr(s,n)),t}case"method_call":return t.base=this.rewriteExpr(t.base,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;case"unary":return t.operand=this.rewriteExpr(t.operand,n),t;case"binary":return t.left=this.rewriteExpr(t.left,n),t.right=this.rewriteExpr(t.right,n),t;case"struct_lit":{let s=t.structName;if(s.includes("::")){let r=s.split("::"),i=r[0],a=r.slice(1).join("::"),p=this.resolveModuleExport(n,i,a,t.namePos);if(p.kind!=="struct")throw f("E0406",`module \`${i}\` export \`${a}\` is not a struct`,t.namePos,i.length);s=p.canonical}else{let r=n.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return t.structName=s,t.fields=t.fields.map(r=>({...r,value:this.rewriteExpr(r.value,n)})),t}case"field":return t.base=this.rewriteExpr(t.base,n),t;case"variant":{let s=t.enumName;if(n.imports.has(s)){let r=this.resolveModuleExport(n,s,t.variant.name,t.enumPos);if(r.kind!=="fn")throw f("E0406",`module \`${s}\` export \`${t.variant.name}\` is not a function`,t.variant.pos,t.variant.name.length);return t.called===!0||t.args.length>0||r.arity===void 0||r.arity===0?{kind:"call",callee:r.canonical,args:t.args.map(a=>this.rewriteExpr(a,n)),calleePos:t.enumPos,calleeEndCol:t.variant.endCol,pos:t.pos}:{kind:"ident",name:r.canonical,pos:t.pos,endCol:t.variant.endCol}}return t.enumName=this.resolveEnumName(s,t.enumPos,n),t.args=t.args.map(r=>this.rewriteExpr(r,n)),t}case"match":t.scrutinee=this.rewriteExpr(t.scrutinee,n);for(let s of t.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return t;case"list":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"index":return t.base=this.rewriteExpr(t.base,n),t.index=this.rewriteExpr(t.index,n),t;case"if_expr":return t.cond=this.rewriteExpr(t.cond,n),t.thenExpr=this.rewriteExpr(t.thenExpr,n),t.elseExpr=this.rewriteExpr(t.elseExpr,n),t;case"tuple":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"fn_expr":for(let s of t.params)s.type=this.rewriteType(s.type,n);return t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),t;case"interp":return t.parts=t.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),t;case"try":return t.expr=this.rewriteExpr(t.expr,n),t}}};function hs(c,t,n={}){return new rn(n).loadRoot(c,t)}var us=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var an={format:`// Velith standard library: decimal-safe number formatting (v0.32).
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
`};var Gs=us,Xs=new Map(Object.entries(an));function Zs(c,t){return c.startsWith("stdlib/")&&c.endsWith(".vel")?an[c.slice(7,-4)]??"":t.get(c)??""}function Qs(c,t,n){if(c instanceof Yt){let i=c.diag,a=Fn(i,Zs(i.pos.file,n));return{ok:!1,diagnostics:[{code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,text:a}],code:i.code,file:i.pos.file,line:i.pos.line,col:i.pos.col,message:i.message,help:i.help,error:a}}let s=c instanceof Error?c.message:String(c),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:t,line:1,col:1,message:s,text:r}],code:"E0400",file:t,line:1,col:1,message:s,error:r}}function ds(c,t){let n=new Map;for(let r of c)n.set(r.name,r.source);let s=n.get(t);if(s===void 0){let r=`entry file \`${t}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:t,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:t,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=hs(t,s,{files:n,stdlib:Xs}),i=Kn(r),a=ss(i);return{ok:!0,wasm:Yn(a)}}catch(r){return Qs(r,t,n)}}function Ys(c){return ds([{name:"playground.vel",source:c}],"playground.vel")}return $s(tr);})();
