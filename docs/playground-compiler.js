"use strict";var VelithPlayground=(()=>{var At=Object.defineProperty;var xn=Object.getOwnPropertyDescriptor;var yn=Object.getOwnPropertyNames;var bn=Object.prototype.hasOwnProperty;var kn=(l,t,n)=>t in l?At(l,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):l[t]=n;var wn=(l,t)=>{for(var n in t)At(l,n,{get:t[n],enumerable:!0})},vn=(l,t,n,s)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of yn(t))!bn.call(l,r)&&r!==n&&At(l,r,{get:()=>t[r],enumerable:!(s=xn(t,r))||s.enumerable});return l};var Tn=l=>vn(At({},"__esModule",{value:!0}),l);var I=(l,t,n)=>kn(l,typeof t!="symbol"?t+"":t,n);var Un={};wn(Un,{PRESETS:()=>Mn,compile:()=>An,compileProject:()=>cn});var vt=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);I(this,"diag");this.name="CompileError",this.diag=n}};function d(l,t,n,s,r){return new vt({code:l,message:t,pos:n,length:s,help:r})}function Ne(l,t){let s=t.split(`
`)[l.pos.line-1]??"",r=String(l.pos.line),e=" ".repeat(r.length),i=s.replace(/\t/g," "),a=Math.max(1,l.pos.col),o=Math.max(1,l.length??1),c="^".repeat(Math.max(1,Math.min(o,i.length-a+1||o))),h=[];return h.push(`error[${l.code}]: ${l.message}`),h.push(`${e}--> ${l.pos.file}:${l.pos.line}:${a}`),h.push(`${e} |`),h.push(`${r} | ${i}`),h.push(`${e} | ${" ".repeat(a-1)}${c}`),l.help&&h.push(`${e} = help: ${l.help}`),h.join(`
`)}var Tt="__std_tensor__";var _n=`${Tt}Tensor`;function Oe(l){return l===_n}var B={kind:"Int"},j={kind:"Float"},J={kind:"Bool"},N={kind:"String"},W={kind:"Unit"},ft={kind:"Node"},Pe={kind:"Error"},Be=1;function K(){return{kind:"Var",id:Be++,instance:null}}function Re(){Be=1}function ne(l){return{kind:"Struct",name:l}}function lt(l,t=[]){return{kind:"Enum",name:l,args:t}}function tt(l){return{kind:"List",elem:l}}function Rt(l,t){return{kind:"Param",name:l,index:t}}function v(l){if(l.kind==="Var"&&l.instance){let t=v(l.instance);return l.instance=t,t}return l}function st(l){let t=v(l);switch(t.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Param":return t;case"Enum":return lt(t.name,t.args.map(st));case"List":return tt(st(t.elem));case"Fn":return{kind:"Fn",params:t.params.map(st),ret:st(t.ret)}}}function Ce(l){switch(l){case"Int":return B;case"Float":return j;case"Bool":return J;case"String":return N;case"Unit":return W;case"Node":return ft}}function b(l){switch(l.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":return l.name;case"Enum":return l.args.length===0?l.name:`${l.name}<${l.args.map(b).join(", ")}>`;case"Param":return l.name;case"List":return`List<${b(l.elem)}>`;case"Fn":return`fn(${l.params.map(b).join(", ")}) -> ${b(l.ret)}`}}function Q(l,t){let n=v(l);switch(n.kind){case"Param":{let s=t.get(n.name);return s?st(s):n}case"List":return tt(Q(n.elem,t));case"Enum":return lt(n.name,n.args.map(s=>Q(s,t)));case"Fn":return{kind:"Fn",params:n.params.map(s=>Q(s,t)),ret:Q(n.ret,t)};default:return n}}var _t={read_file:{params:["String"],ret:"Result<String, String>"},write_file:{params:["String","String"],ret:"Result<Bool, String>"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},zn=Object.keys(_t);function Me(l){return`__io__${l}`}function Ve(l){if(!l.startsWith("__io__"))return null;let t=l.slice(6);return Object.prototype.hasOwnProperty.call(_t,t)?t:null}function je(l){return l==="io"||l==="std::io"||l==="std/io"?"io":null}var ct={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"}},se=["fetch","set_timeout","set_interval","clear_timeout","clear_interval"],Je=Object.keys(ct);function Ae(l){return`__web__${l}`}function Et(l){return`web_${l}`}function Ue(l){if(!l.startsWith("__web__"))return null;let t=l.slice(7);return Object.prototype.hasOwnProperty.call(ct,t)?t:null}var Ut={file:"<builtin>",line:0,col:0,offset:0},Ct=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),He=new Set(["Int","Float","Bool","String"]),re=new Set(["Int","Float","Bool","String","Unit"]);function qe(l,t={}){return new ae(l,t).run()}var ae=class{constructor(t,n={}){I(this,"program");I(this,"signatures",new Map);I(this,"structs",new Map);I(this,"enums",new Map);I(this,"typeNames",new Map);I(this,"exprTypes",new Map);I(this,"floatLits",new Set);I(this,"constraints",[]);I(this,"scopes",[]);I(this,"captureScopes",null);I(this,"fnScopes",[]);I(this,"blockFns",new WeakMap);I(this,"methods",new Map);I(this,"callTargets",new Map);I(this,"methodCalls",new Map);I(this,"fnRefs",new Map);I(this,"valueCalls",new Map);I(this,"exprOwners",new Map);I(this,"webCalls",new Map);I(this,"ioCalls",new Map);I(this,"tensorShapes",new Map);I(this,"tensorBinary",new Map);I(this,"ctx",null);I(this,"allowNoMain");this.program=t,this.allowNoMain=n.allowNoMain===!0}run(){Re(),this.typeNames.set("Result","enum"),this.enums.set("Result",{name:"Result",typeParams:["T","E"],variants:[{name:"Ok",fields:[Rt("T",0)],pos:Ut},{name:"Err",fields:[Rt("E",1)],pos:Ut}]}),this.typeNames.set("Option","enum"),this.enums.set("Option",{name:"Option",typeParams:["T"],variants:[{name:"Some",fields:[Rt("T",0)],pos:Ut},{name:"None",fields:[],pos:Ut}]});for(let t of this.program.items){if(t.kind!=="struct"&&t.kind!=="enum")continue;let n=t.name.name,s=t.kind;if(re.has(n)||n==="List"||n==="Result"||n==="Option")throw d(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,t.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw d(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,t.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let t of this.program.items)if(t.kind==="struct"){if(t.fields.length===0)throw d("E0320",`struct \`${t.name.name}\` needs at least one field`,t.name.pos,t.name.name.length,"add fields, for example `x: Float`");let n={name:t.name.name,fields:[]};for(let s of t.fields){if(n.fields.some(r=>r.name===s.name.name))throw d("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${t.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(t.kind==="enum"){if(t.variants.length===0)throw d("E0321",`enum \`${t.name.name}\` needs at least one variant`,t.name.pos,t.name.name.length,"add variants, for example `None`");let n={name:t.name.name,variants:[]};for(let s of t.variants){if(n.variants.some(r=>r.name===s.name.name))throw d("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${t.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t;if(n.receiver){let r=n.name.name,e=v(this.resolveTypeExpr(n.receiver.type,[]));if(e.kind!=="Struct")throw d("E0320",`method receiver must be a struct, found \`${b(e)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw d("E0323",`method \`${e.name}.${r}\` cannot declare type parameters`,n.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let i=`${e.name}$${r}`;if(this.signatures.has(i)||this.methods.get(e.name)?.has(r))throw d("E0311",`method \`${r}\` is declared more than once on struct \`${e.name}\``,n.name.pos,r.length,"method names must be unique on a struct");n.name.name=i;let a=this.registerSignature(n,i,n.receiver),o=this.methods.get(e.name);o||(o=new Map,this.methods.set(e.name,o)),o.set(r,a);continue}let s=n.name.name;if(this.signatures.has(s))throw d("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(Ct.has(s))throw d("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let t of this.program.items)t.kind==="fn"&&this.collectNested(t.body,t.name.name);for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let t of this.signatures.values())if(!t.declaredReturn){let n=v(t.returnType);n.kind==="Var"&&(n.instance=W)}for(let t of this.constraints)this.checkConstraint(t);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary}}registerSignature(t,n,s){let r=[];for(let h of t.typeParams){if(r.includes(h.name))throw d("E0323",`type parameter \`${h.name}\` is declared more than once`,h.pos,h.name.length);if(re.has(h.name)||h.name==="List"||this.typeNames.has(h.name))throw d("E0323",`type parameter \`${h.name}\` has the same name as a type`,h.pos,h.name.length,"use a name like `T`");r.push(h.name)}let e=[],i=[];if(s){let h=this.resolveTypeExpr(s.type,r);e.push(h),i.push(s.name.name)}for(let h of t.params){if(i.includes(h.name.name))throw d("E0315",`parameter \`${h.name.name}\` is declared more than once`,h.name.pos,h.name.name.length,"give each parameter a different name");let f=this.resolveTypeExpr(h.type,r);if(f.kind==="Unit")throw d("E0301",`parameter \`${h.name.name}\` cannot have type \`Unit\``,h.type.pos,4,'Unit means "no value"; remove the parameter');e.push(f),i.push(h.name.name)}let a=t.returnType!==null,o=t.returnType?this.resolveTypeExpr(t.returnType,r):K(),c={name:n,typeParams:r,params:e,paramNames:i,returnType:o,declaredReturn:a,decl:t,nested:!1,captures:[],localNames:new Set(i)};return this.signatures.set(n,c),c}collectNested(t,n){let s=new Map;for(let r of t.stmts){if(r.kind!=="nested_fn")continue;let e=r.decl;if(e.receiver)throw d("E0320","a method must be declared at the top level",e.receiver.pos,e.receiver.name.name.length,"move the method out of the block, next to the struct");let i=e.name.name;if(s.has(i))throw d("E0311",`function \`${i}\` is declared more than once in this block`,e.name.pos,i.length,"nested function names must be unique in a block");let a=`${n}$${i}`,o=2;for(;this.signatures.has(a);)a=`${n}$${i}$${o}`,o+=1;if(Ct.has(i))throw d("E0316",`\`${i}\` is a built-in function and cannot be redefined`,e.name.pos,i.length,"choose another function name");e.name.name=a;let c=this.registerSignature(e,a,null);c.nested=!0,s.set(i,c)}this.blockFns.set(t,s);for(let r of t.stmts)this.collectNestedInStmt(r,n)}collectNestedInStmt(t,n){t.kind==="nested_fn"?this.collectNested(t.decl.body,t.decl.name.name):t.kind==="if"?(this.collectNested(t.then,n),t.else&&("stmts"in t.else?this.collectNested(t.else,n):this.collectNestedInStmt(t.else,n))):t.kind==="while"?this.collectNested(t.body,n):t.kind==="for"&&this.collectNested(t.body,n)}resolveTypeExpr(t,n){let s=t.name;if(s==="fn"){if(!t.fnReturn)throw d("E0323","function type needs a return type",t.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:t.args.map(i=>this.resolveTypeExpr(i,n)),ret:this.resolveTypeExpr(t.fnReturn,n)}}if(s==="__web__Node"){if(t.args.length>0)throw d("E0323","type `Node` does not take type arguments",t.pos,4);return ft}let r=n.indexOf(s);if(r>=0){if(t.args.length>0)throw d("E0323",`type parameter \`${s}\` does not take type arguments`,t.pos,s.length);return Rt(s,r)}if(re.has(s)){if(t.args.length>0)throw d("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);return Ce(s)}if(s==="List"){if(t.args.length!==1)throw d("E0323","`List` needs one type argument",t.pos,4,"write `List<Int>`, `List<String>` and so on");return tt(this.resolveTypeExpr(t.args[0],n))}if(s==="Result"||s==="Option"){let i=s==="Result"?2:1;if(t.args.length!==i)throw d("E0323",`\`${s}\` needs ${i} type argument${i===1?"":"s"}`,t.pos,s.length,s==="Result"?"write `Result<Int, String>`":"write `Option<Int>`");return lt(s,t.args.map(a=>this.resolveTypeExpr(a,n)))}if(t.args.length>0)throw d("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);let e=this.typeNames.get(s);if(e==="struct")return ne(s);if(e==="enum")return lt(s);throw d("E0314",`unknown type \`${s}\``,t.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, fn(T) -> R, and the structs and enums declared in this file")}checkTypeCycles(){let t=new Map,n=r=>{let e=this.structs.get(r);if(e)return e.fields.map(a=>({type:a.type,pos:a.pos}));let i=this.enums.get(r);if(i){let a=[];for(let o of i.variants)for(let c of o.fields)a.push({type:c,pos:o.pos});return a}return[]},s=(r,e)=>{t.set(r,1);for(let i of n(r)){let a=v(i.type);if(a.kind==="Struct"||a.kind==="Enum"){let o=a.name,c=t.get(o);if(c===1)throw d("E0320",`type \`${o}\` contains itself by value`,e??i.pos,o.length,`use \`List<${o}>\` to make a recursive type`);c===void 0&&s(o,e??i.pos)}}t.set(r,2)};for(let r of this.typeNames.keys())t.get(r)===void 0&&s(r)}lookupField(t,n){let s=this.structs.get(t);if(!s)return null;let r=s.fields.find(e=>e.name===n);return r?r.type:null}fieldNames(t){let n=this.structs.get(t);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(t){let n=this.enums.get(t);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s)return s}return null}bind(t,n){this.scopes[this.scopes.length-1].set(t,n),this.ctx&&this.ctx.sig.localNames.add(t)}lookupCapture(t){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(t);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(e=>e.name===t)&&r.captures.push({name:t,type:s.type}),s}}return null}propagateCaptures(){let t=!0;for(;t;){t=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of n){let e=this.exprOwners.get(s);if(!(!e||!e.nested||e===r))for(let i of r.captures)e.localNames.has(i.name)||e.captures.some(a=>a.name===i.name)||(e.captures.push({name:i.name,type:i.type}),t=!0)}}}unify(t,n,s,r,e){let i=v(t),a=v(n);if(i===a)return i;if(i.kind==="Error"||a.kind==="Error")return Pe;if(i.kind==="Var")return i.instance=a,a;if(a.kind==="Var")return a.instance=i,i;if((i.kind==="Int"||i.kind==="IntLit")&&(a.kind==="Int"||a.kind==="IntLit"))return B;if(i.kind==="Float"&&a.kind==="IntLit")return this.floatLits.add(a.expr),j;if(i.kind==="IntLit"&&a.kind==="Float")return this.floatLits.add(i.expr),j;if(i.kind==="Struct"&&a.kind==="Struct"&&i.name===a.name)return i;if(i.kind==="Enum"&&a.kind==="Enum"&&i.name===a.name){if(i.args.length===0)return i;if(i.args.length!==a.args.length)throw d("E0301",`type mismatch: expected \`${b(i)}\`, found \`${b(a)}\``,s,e,r);let o=i.args.map((c,h)=>this.unify(c,a.args[h],s,r,e));return lt(i.name,o)}if(i.kind==="Param"&&a.kind==="Param"&&i.name===a.name&&i.index===a.index)return i;if(i.kind==="List"&&a.kind==="List"){let o=this.unify(i.elem,a.elem,s,r,e);return tt(o)}if(i.kind==="Fn"&&a.kind==="Fn"&&i.params.length===a.params.length){for(let o=0;o<i.params.length;o++)this.unify(i.params[o],a.params[o],s,r,e);return this.unify(i.ret,a.ret,s,r,e),i}throw d("E0301",`type mismatch: expected \`${b(i)}\`, found \`${b(a)}\``,s,e,r)}checkBlock(t){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(t)??new Map);for(let n of t.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(t,n){if(this.lookupCapture(t))throw d("E0318",`captured variable \`${t}\` is read-only inside a nested function`,n,t.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(t,n,s){if(Ct.has(t))throw d("E0316",`\`${t}\` is a built-in function and cannot be used as ${s}`,n,t.length,"choose another name")}checkStmt(t){switch(t.kind){case"let":case"var":{let n=t.name.name;this.checkNoBuiltinName(n,t.name.pos,"a variable name");let s=t.type?this.resolveTypeExpr(t.type,this.ctx.sig.typeParams):null;if(s&&s.kind==="Unit")throw d("E0301",`variable \`${n}\` cannot have type \`Unit\``,t.type.pos,4,'Unit means "no value"; remove the annotation');let r=this.checkExpr(t.init,s??void 0),e;if(s)e=this.unify(s,r,t.init.pos,`the annotation says \`${b(s)}\`, but the value is \`${b(r)}\``);else{e=r;let i=v(e);if(i.kind==="Unit")throw d("E0301",`variable \`${n}\` cannot have type \`Unit\``,t.name.pos,n.length,'Unit means "no value"; remove the binding or use the expression directly');i.kind==="IntLit"&&(e=B),v(e).kind==="Var"&&this.constraints.push({kind:"varUnit",name:n,type:e,pos:t.name.pos})}this.bind(n,{type:e,mutable:t.kind==="var",staticShape:this.staticShapeOf(t.init),intList:this.staticShapeList(t.init)});return}case"assign":{let n=t.target;if(n.kind==="field"){this.checkFieldAssign(n,t.value);return}if(n.kind!=="ident")throw d("E0306","this assignment target is not supported",t.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),d("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw d("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let r=this.checkExpr(t.value,s.type);this.unify(s.type,r,t.value.pos,`\`${n.name}\` has type \`${b(s.type)}\``),s.staticShape=this.staticShapeOf(t.value),s.intList=this.staticShapeList(t.value);return}case"if":this.checkIf(t);return;case"while":this.checkCond(t.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(t.iterable),s=v(n);if(s.kind!=="List")throw d("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${b(n)}\``,t.iterable.pos,1,"iterate over a list, for example `for x in xs`");this.checkNoBuiltinName(t.name.name,t.name.pos,"a loop variable name"),this.scopes.push(new Map),this.bind(t.name.name,{type:s.elem,mutable:!1}),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(t.value===null)this.unify(n,W,t.pos,this.returnHelp());else{let s=this.checkExpr(t.value,n);this.unify(n,s,t.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw d("E0310","`break` is only allowed inside a loop",t.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw d("E0310","`continue` is only allowed inside a loop",t.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(t.decl.name.name),s=this.ctx,r=this.scopes,e=this.captureScopes;this.captureScopes=e?[...e,...r]:[...r],this.scopes=[new Map];for(let i=0;i<t.decl.params.length;i++)this.scopes[0].set(n.paramNames[i],{type:n.params[i],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(t.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=e,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(t.expr);return}}checkFieldAssign(t,n){if(t.base.kind!=="ident")throw d("E0306","a field can only be assigned on a variable",t.pos,1,"copy the value to a `var` first");let s=t.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,t.base.pos),d("E0302",`cannot find variable \`${s}\``,t.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(t.base,r.type),!r.mutable)throw d("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,t.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let e=v(r.type),i=t.field.name;if(e.kind==="Struct"){let a=this.lookupField(e.name,i);if(!a)throw d("E0320",`struct \`${e.name}\` has no field \`${i}\``,t.field.pos,i.length,`fields of \`${e.name}\`: ${this.fieldNames(e.name)}`);let o=this.checkExpr(n,a);this.unify(a,o,n.pos,`field \`${i}\` has type \`${b(a)}\``),this.exprTypes.set(t,a);return}if(e.kind==="Var"){let a=this.checkExpr(n),o=K();this.exprTypes.set(t,o),this.constraints.push({kind:"fieldAssign",base:r.type,field:i,result:o,value:a,pos:t.field.pos});return}throw d("E0320",`cannot assign to a field of \`${s}\`: \`${b(e)}\` is not a struct`,t.field.pos,i.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${b(this.ctx.sig.returnType)}\``:void 0}checkIf(t){this.checkCond(t.cond,"if"),this.checkBlock(t.then),t.else&&("stmts"in t.else?this.checkBlock(t.else):this.checkIf(t.else))}checkCond(t,n){let s=this.checkExpr(t,J);this.unify(J,s,t.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${b(s)}\``)}checkExpr(t,n){let s=this.checkExprInner(t,n);return this.exprTypes.set(t,s),s}checkExprInner(t,n){switch(t.kind){case"int":return{kind:"IntLit",expr:t};case"float":return j;case"bool":return J;case"string":return N;case"ident":{let s=this.lookup(t.name);if(s)return s.staticShape&&this.tensorShapes.set(t,s.staticShape),s.type;let r=this.lookupCapture(t.name);if(r)return r.staticShape&&this.tensorShapes.set(t,r.staticShape),r.type;let e=this.lookupFn(t.name)??this.signatures.get(t.name);if(e){if(e.typeParams.length>0)throw d("E0326",`generic function \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig),{kind:"Fn",params:e.params.slice(),ret:e.returnType}}throw Ct.has(t.name)?d("E0304",`built-in \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,`call it, for example \`${t.name}(x)\``):d("E0302",`cannot find value \`${t.name}\` in this scope`,t.pos,t.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(t,n);case"method_call":return this.checkMethodCall(t);case"unary":{let s=this.checkExpr(t.operand,t.op==="-"?n&&v(n).kind==="Float"?j:void 0:J);if(t.op==="!")return this.unify(J,s,t.operand.pos,`\`!\` needs a \`Bool\`, found \`${b(s)}\``),J;let r=v(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:t.pos}),s;throw d("E0307",`unary \`-\` is not defined for \`${b(s)}\``,t.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(t,n);case"struct_lit":return this.checkStructLit(t);case"field":return this.checkField(t);case"variant":return this.checkVariant(t,n);case"match":return this.checkMatch(t);case"try":return this.checkTry(t);case"list":return this.checkList(t,n);case"index":return this.checkIndex(t);case"if_expr":{this.checkCond(t.cond,"if");let s=this.checkExpr(t.thenExpr,n),r=this.checkExpr(t.elseExpr,n??s);return this.unify(s,r,t.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${b(v(s))}\` and the else branch is \`${b(v(r))}\``)}case"interp":{for(let s of t.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),e=v(r);if(e.kind==="Param")throw d("E0324",`cannot put the type parameter \`${e.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(e.kind!=="Int"&&e.kind!=="IntLit"&&e.kind!=="Float"&&e.kind!=="Bool"&&e.kind!=="String"&&e.kind!=="Var"&&e.kind!=="Error")throw d("E0324",`cannot put \`${b(e)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool and String; convert the value with `str` first")}return N}}}lookupFn(t){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(t);if(s)return s}return null}checkStructLit(t){let n=t.structName,s=this.typeNames.get(n);if(s===void 0)throw d("E0320",`cannot find struct \`${n}\``,t.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw d("E0320",`\`${n}\` is an enum, not a struct`,t.namePos,n.length,`create a value with \`${n}::Variant\``);let r=this.structs.get(n),e=new Set,i=new Map;for(let a of t.fields){let o=a.name.name;if(e.has(o))throw d("E0320",`field \`${o}\` is given more than once`,a.name.pos,o.length,"give each field one value");e.add(o);let c=this.lookupField(n,o);if(c===null)throw d("E0320",`struct \`${n}\` has no field \`${o}\``,a.name.pos,o.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let h=this.checkExpr(a.value,c);this.unify(c,h,a.value.pos,`field \`${o}\` has type \`${b(c)}\``),i.set(o,a.value)}for(let a of r.fields)if(!e.has(a.name))throw d("E0320",`struct literal for \`${n}\` is missing field \`${a.name}\``,t.namePos,n.length,`add \`${a.name}: ...\`, or check the field name`);return ne(n)}checkField(t){let n=this.checkExpr(t.base),s=v(n),r=t.field.name;if(s.kind==="Struct"){let e=this.lookupField(s.name,r);if(e===null)throw this.methods.get(s.name)?.has(r)?d("E0320",`\`${r}\` is a method of struct \`${s.name}\`, not a field`,t.field.pos,r.length,`call it with parentheses: value.${r}(...)`):d("E0320",`struct \`${s.name}\` has no field \`${r}\``,t.field.pos,r.length,`fields of \`${s.name}\`: ${this.fieldNames(s.name)}`);return e}if(s.kind==="Var"){let e=K();return this.constraints.push({kind:"fieldRead",base:n,field:r,result:e,pos:t.field.pos}),e}throw s.kind==="Param"?d("E0320",`cannot access a field on the type parameter \`${s.name}\``,t.field.pos,r.length,"a generic function body cannot use fields of a type parameter"):d("E0320",`cannot access field \`${r}\` on a value of type \`${b(s)}\``,t.field.pos,r.length,"field access works on structs only")}checkVariant(t,n){let s=t.enumName,r=this.typeNames.get(s);if(r===void 0)throw d("E0321",`cannot find enum \`${s}\``,t.enumPos,s.length,`declare it with \`enum ${s} { ... }\``);if(r==="struct")throw d("E0321",`\`${s}\` is a struct, not an enum`,t.enumPos,s.length,`create a value with \`${s} { ... }\``);let e=this.enums.get(s),i=e.variants.find(f=>f.name===t.variant.name);if(!i)throw d("E0321",`enum \`${s}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,`variants of \`${s}\`: ${this.variantNames(s)}`);if(t.args.length!==i.fields.length){let f=i.fields.length;throw d("E0321",`variant \`${s}::${i.name}\` takes ${f} ${f===1?"value":"values"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,s.length,f===0?`write \`${s}::${i.name}\` without parentheses`:void 0)}let a=e.typeParams??[],o=a.map(()=>K()),c=lt(s,o);n!==void 0&&this.unify(n,c,t.pos,`the expected type is \`${b(v(n))}\``,s.length);let h=new Map;a.forEach((f,x)=>h.set(f,o[x]));for(let f=0;f<t.args.length;f++){let x=t.args[f],g=Q(i.fields[f],h),y=this.checkExpr(x,g);this.unify(g,y,x.pos,`value ${f+1} of \`${s}::${i.name}\` has type \`${b(g)}\``)}return c}specializeEnum(t){let n=this.enums.get(t.name);if(!n.typeParams||n.typeParams.length===0)return n;let s=new Map;return n.typeParams.forEach((r,e)=>s.set(r,t.args[e]??K())),{name:t.name,variants:n.variants.map(r=>({name:r.name,fields:r.fields.map(e=>Q(e,s)),pos:r.pos}))}}checkMatch(t){let n=this.checkExpr(t.scrutinee),s=v(n);if(s.kind==="Var")throw d("E0322","cannot match on a value whose type is not known yet",t.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw d("E0322",`cannot match on the type parameter \`${s.name}\``,t.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw d("E0322",`\`match\` needs an enum value, found \`${b(s)}\``,t.scrutinee.pos,1,"match works on enum values only");let r=this.specializeEnum(s);if(t.arms.length===0)throw d("E0322","`match` needs at least one arm",t.pos,5);let e=new Set,i=K();for(let o of t.arms)this.checkArm(o,s.name,r,e,i);let a=r.variants.filter(o=>!e.has(o.name));if(a.length>0){let o=b(s),c=a.map(h=>`\`${o}::${h.name}\``).join(", ");throw d("E0322",`\`match\` does not cover ${c}`,t.pos,5,`add ${a.length===1?"an arm":"arms"} for ${c}`)}return i}checkTry(t){let n=v(this.checkExpr(t.expr));if(n.kind!=="Enum"||n.name!=="Result"&&n.name!=="Option"||n.args.length===0)throw d("E0327","`?` needs a `Result<T, E>` or an `Option<T>` value",t.pos,1,n.kind==="Var"?"add a type annotation so the type of the value is known":"handle other values with `match` or `if`");let s=this.ctx.sig,r=v(s.returnType),e=b(n),i=n.name==="Result"?`Result<..., ${b(n.args[1])}>`:"Option<...>";if(r.kind!=="Enum"||r.name!==n.name||r.args.length===0){let a=b(s.returnType),o;throw r.kind==="Var"&&!s.declaredReturn?o=s.name==="main"?`handle the error with \`match\` or \`.unwrap()\`, or move this code into a function that returns \`-> ${i}\``:`declare the return type of \`${s.name}\` as \`-> ${i}\`, or handle the error with \`match\``:n.name==="Result"&&r.kind==="Enum"&&r.name==="Option"?o=`change the return type of \`${s.name}\` to \`${i}\`, or handle the error with \`match\` or \`.unwrap()\``:n.name==="Option"&&r.kind==="Enum"&&r.name==="Result"?o=`handle the Option with \`match\` or \`.unwrap()\`, or change the return type of \`${s.name}\` to \`${i}\``:o=`change the return type of \`${s.name}\` to \`${i}\`, or handle the error with \`match\``,d("E0327",`\`?\` on \`${e}\` cannot return from function \`${s.name}\`, which returns \`${a}\``,t.pos,1,o)}return n.name==="Result"&&this.unify(r.args[1],n.args[1],t.pos,`\`?\` returns the error from \`${e}\`; the error type must match the return type \`${b(r)}\``,1),v(n.args[0]??K())}checkArm(t,n,s,r,e){let i=t.pattern;if(i.enumName.name!==n)throw this.typeNames.get(i.enumName.name)===void 0?d("E0322",`cannot find enum \`${i.enumName.name}\``,i.enumName.pos,i.enumName.name.length):d("E0322",`pattern \`${i.enumName.name}::${i.variant.name}\` does not match an enum of type \`${n}\``,i.pos,i.enumName.name.length,`use \`${n}::...\` here`);let a=s.variants.find(c=>c.name===i.variant.name);if(!a)throw d("E0322",`enum \`${n}\` has no variant \`${i.variant.name}\``,i.variant.pos,i.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(r.has(a.name))throw d("E0322",`variant \`${n}::${a.name}\` is already covered by an earlier arm`,i.pos,n.length);if(r.add(a.name),i.bindings.length!==a.fields.length){let c=a.fields.length;throw d("E0322",`pattern \`${n}::${a.name}\` needs ${c} ${c===1?"binding":"bindings"}, but ${i.bindings.length} ${i.bindings.length===1?"was":"were"} given`,i.pos,n.length,c===0?`write \`${n}::${a.name}\` without parentheses`:`write \`${n}::${a.name}(${a.fields.map((h,f)=>`x${f+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let c=0;c<i.bindings.length;c++){let h=i.bindings[c];if(this.checkNoBuiltinName(h.name,h.pos,"a binding name"),i.bindings.slice(0,c).some(f=>f.name===h.name))throw d("E0315",`binding \`${h.name}\` is given more than once`,h.pos,h.name.length,"give each binding a different name");this.bind(h.name,{type:a.fields[c],mutable:!1})}let o=this.checkExpr(t.body,v(e).kind==="Var"?void 0:e);this.scopes.pop(),this.unify(e,o,t.body.pos,"all arms of a `match` must have the same type")}checkList(t,n){let s=n?v(n):null;if(s&&s.kind==="List"){let i=s.elem,a=v(i);for(let o=0;o<t.elems.length;o++){let c=t.elems[o],h=this.checkExpr(c,a.kind==="Var"||a.kind==="IntLit"?i:a);a=this.unify(i,h,c.pos,"all list elements must have the same type")}return tt(a)}if(t.elems.length===0)throw d("E0323","cannot infer the type of an empty list",t.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=t.elems[0],e=this.checkExpr(r);for(let i=1;i<t.elems.length;i++){let a=t.elems[i],o=this.checkExpr(a);e=this.unify(e,o,a.pos,"all list elements must have the same type")}return tt(e)}checkIndex(t){let n=this.checkExpr(t.base),s=this.checkExpr(t.index,B);this.unify(B,s,t.index.pos,`a list index must be \`Int\`, found \`${b(s)}\``);let r=v(n);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let e=K();return this.constraints.push({kind:"indexRead",base:n,result:e,pos:t.index.pos}),e}throw r.kind==="Param"?d("E0323",`cannot index into a value of the type parameter \`${r.name}\``,t.base.pos,1,"indexing works on `List` values only"):d("E0323",`only a \`List\` can be indexed, found \`${b(r)}\``,t.base.pos,1,"indexing works on `List` values only")}expectArgs(t,n){if(t.args.length!==n)throw d("E0303",t.args.length===0?`\`${t.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${t.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${t.args.length} were given`,t.pos,t.callee.length)}methodNames(t){let n=this.methods.get(t);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(t){let n=this.checkExpr(t.base),s=v(n),r=t.method.name;if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option")){let a=b(s);if(r==="unwrap"||r==="expect"){let o=r==="unwrap"?0:1;if(t.args.length!==o)throw d("E0303",`method \`${a}.${r}\` takes ${o} ${o===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,r==="unwrap"?"call `value.unwrap()` with no arguments":'call `value.expect("message")` with one String message');if(r==="expect"){let c=t.args[0],h=this.checkExpr(c,N);this.unify(N,h,c.pos,"the message of `expect` has type `String`")}return s.args[0]??K()}throw d("E0320",`\`${a}\` has no method \`${r}\``,t.method.pos,r.length,"use `unwrap()`, `expect(message)`, or `match` on Result and Option values")}if(s.kind==="Var")throw d("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,t.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw d("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,t.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw d("E0320",`cannot call method \`${r}\` on a value of type \`${b(n)}\``,t.method.pos,r.length,"methods work on structs only");let e=this.methods.get(s.name)?.get(r);if(!e){let a=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`;throw this.lookupField(s.name,r)!==null?d("E0320",`struct \`${s.name}\` has no method \`${r}\``,t.method.pos,r.length,`\`${r}\` is a field; use value.${r} without parentheses`):d("E0320",`struct \`${s.name}\` has no method \`${r}\``,t.method.pos,r.length,a)}this.methodCalls.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let i=e.params.length-1;if(t.args.length!==i)throw d("E0303",`method \`${s.name}.${r}\` takes ${i} ${i===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,`the signature is \`${r}(${e.params.slice(1).map(b).join(", ")}) -> ${b(e.returnType)}\``);for(let a=0;a<t.args.length;a++){let o=t.args[a],c=e.params[a+1],h=this.checkExpr(o,c);this.unify(c,h,o.pos,`argument ${a+1} of method \`${r}\` has type \`${b(c)}\``)}return e.returnType}checkWebCallback(t,n,s,r){let e=this.checkExpr(t),i=v(e),a=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(i.kind!=="Fn")throw d("E0301",`the ${r} callback of \`${s}\` must be \`${a}\`, found \`${b(e)}\``,t.pos,void 0,"pass a named function or a nested function with that signature");let o=i.params.length===n.length;if(o){for(let h=0;h<n.length;h++)if(v(i.params[h]).kind!==n[h]){o=!1;break}}let c=v(i.ret).kind;if(o&&c==="Var"&&(v(i.ret).instance=W),!(o&&(c==="Unit"||c==="Var")))throw d("E0301",`the ${r} callback of \`${s}\` must be \`${a}\`, found \`${b(e)}\``,t.pos,void 0,`the expected type is \`${a}\``)}checkCall(t,n){if(Ct.has(t.callee))return this.checkBuiltin(t,n);let s=Ue(t.callee);if(s==="on"){let i="web::on";if(t.args.length!==3)throw d("E0303",`\`${i}\` takes 3 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,"the signature is `web::on(node, event, handler)`");let a=t.args[0],o=t.args[1],c=t.args[2];this.unify(ft,this.checkExpr(a,ft),a.pos,"argument 1 of `web::on` has type `Node`"),this.unify(N,this.checkExpr(o,N),o.pos,"argument 2 of `web::on` has type `String`");let h=this.checkExpr(c),f=v(h);if(f.kind==="String")return this.webCalls.set(t,"on"),W;if(f.kind==="Fn"){let x=f.params.length===0||f.params.length===1&&v(f.params[0]).kind==="Node",g=v(f.ret).kind;if(x&&g==="Var"&&(v(f.ret).instance=W),x&&(g==="Unit"||g==="Var"))return this.webCalls.set(t,"on_closure"),W;throw d("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${b(h)}\``,c.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(N,h,c.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(t,"on"),W}if(s==="fetch"){let i="web::fetch";if(t.args.length<3||t.args.length>4)throw d("E0303",`\`${i}\` takes 3 or 4 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let a=t.args[0];if(this.unify(N,this.checkExpr(a,N),a.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(t.args[1],["String"],i,"on_done"),this.checkWebCallback(t.args[2],["String"],i,"on_error"),t.args.length===4){let o=t.args[3];this.unify(B,this.checkExpr(o,B),o.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(t,"fetch"),W}if(s==="set_timeout"||s==="set_interval"){let i=`web::${s}`;if(t.args.length!==2)throw d("E0303",`\`${i}\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,`the signature is \`${i}(delay_ms, callback) -> Int\``);let a=t.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`argument 1 of \`${i}\` has type \`Int\``),this.checkWebCallback(t.args[1],[],i,"timer"),this.webCalls.set(t,s),B}if(s==="clear_timeout"||s==="clear_interval"){let i=`web::${s}`;if(t.args.length!==1)throw d("E0303",`\`${i}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,`the signature is \`${i}(id) -> Unit\``);let a=t.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`argument 1 of \`${i}\` has type \`Int\``),this.webCalls.set(t,s),W}if(s!==null){let i=ct[s],a=`web::${s}`;if(t.args.length!==i.params.length){let o=i.params.length;throw d("E0303",`\`${a}\` takes ${o} ${o===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,a.length,`the signature is \`${a}(${i.params.join(", ")}) -> ${i.ret}\``)}for(let o=0;o<t.args.length;o++){let c=t.args[o],h=i.params[o],f=h==="Node"?ft:h==="String"?N:h==="Int"?B:h==="Bool"?J:W,x=this.checkExpr(c,f);this.unify(f,x,c.pos,`argument ${o+1} of \`${a}\` has type \`${h}\``)}return this.webCalls.set(t,s),i.ret==="Node"?ft:i.ret==="String"?N:i.ret==="Int"?B:i.ret==="Bool"?J:W}let r=Ve(t.callee);if(r!==null){let i=_t[r],a=`io::${r}`;if(t.args.length!==i.params.length){let c=i.params.length;throw d("E0303",`\`${a}\` takes ${c} ${c===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,a.length,`the signature is \`${a}(${i.params.join(", ")}) -> ${i.ret}\``)}let o=c=>c==="String"?N:c==="Int"?B:c==="Bool"?J:c==="Unit"?W:c==="Result<String, String>"?lt("Result",[N,N]):c==="Result<Bool, String>"?lt("Result",[J,N]):tt(N);for(let c=0;c<t.args.length;c++){let h=t.args[c],f=i.params[c],x=o(f),g=this.checkExpr(h,x);this.unify(x,g,h.pos,`argument ${c+1} of \`${a}\` has type \`${f}\``)}return this.ioCalls.set(t,r),o(i.ret)}let e=this.lookupFn(t.callee)??this.signatures.get(t.callee);if(!e){let i=this.lookup(t.callee)??this.lookupCapture(t.callee);if(i){let a=v(i.type);if(a.kind!=="Fn")throw d("E0304",`\`${t.callee}\` is not a function`,t.calleePos,t.callee.length,`\`${t.callee}\` is a variable of type \`${b(i.type)}\``);if(t.args.length!==a.params.length){let o=a.params.length;throw d("E0303",`function value \`${t.callee}\` takes ${o} ${o===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the type is \`${b(a)}\``)}this.valueCalls.set(t,i.type),this.ctx&&this.exprOwners.set(t,this.ctx.sig);for(let o=0;o<t.args.length;o++){let c=t.args[o],h=a.params[o],f=this.checkExpr(c,h);this.unify(h,f,c.pos,`argument ${o+1} of \`${t.callee}\` has type \`${b(h)}\``)}return a.ret}throw d("E0302",`cannot find function \`${t.callee}\``,t.calleePos,t.callee.length,`declare it with \`fn ${t.callee}(...) { ... }\``)}if(this.callTargets.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig),t.args.length!==e.params.length){let i=e.params.length,a=`${e.name}${e.typeParams.length?`<${e.typeParams.join(", ")}>`:""}(${e.params.map(b).join(", ")})`;throw d("E0303",`function \`${e.name}\` takes ${i} ${i===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the signature is \`${a}\``)}if(e.typeParams.length>0){let i=new Map;for(let o of e.typeParams)i.set(o,K());for(let o=0;o<t.args.length;o++){let c=t.args[o],h=Q(e.params[o],i),f=this.checkExpr(c,h);this.unify(h,f,c.pos,`argument ${o+1} of \`${e.name}\` has type \`${b(h)}\``)}for(let o of e.typeParams){let c=i.get(o);if(v(c).kind==="Var")throw d("E0323",`cannot infer type parameter \`${o}\` of \`${e.name}\``,t.calleePos,t.callee.length,`use \`${o}\` in a parameter type so it can be inferred from the arguments`)}let a=K();return this.constraints.push({kind:"callReturn",result:a,sig:e,map:i,pos:t.pos}),a}for(let i=0;i<t.args.length;i++){let a=t.args[i],o=e.params[i],c=this.checkExpr(a,o);this.unify(o,c,a.pos,`argument ${i+1} of \`${e.name}\` has type \`${b(o)}\``)}return this.inferTensorCall(t,e.returnType),e.returnType}checkBuiltin(t,n){let s=t.callee;if(s==="panic"){this.expectArgs(t,1);let o=t.args[0],c=this.checkExpr(o,N);return this.unify(N,c,o.pos,"the message of `panic` needs a `String`"),n??K()}if(s==="parse_int_or"||s==="parse_float_or"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1];this.unify(N,this.checkExpr(o,N),o.pos,`\`${s}\` needs a \`String\` as its first argument`);let h=s==="parse_int_or"?B:j;return this.unify(h,this.checkExpr(c,h),c.pos,`the fallback of \`${s}\` has type \`${s==="parse_int_or"?"Int":"Float"}\``),h}if(s==="print"){this.expectArgs(t,1);let o=t.args[0],c=this.checkExpr(o);return this.constraints.push({kind:"print",arg:c,pos:o.pos}),W}if(s==="len"||s==="str"||s==="to_string"||s==="int"||s==="float"){this.expectArgs(t,1);let o=t.args[0],c=this.checkExpr(o),h=s==="to_string"?"str":s;return this.constraints.push({kind:h,arg:c,pos:o.pos}),s==="len"||s==="int"?B:s==="float"?j:N}if(s==="assert"){if(t.args.length<1||t.args.length>2)throw d("E0303",`\`assert\` takes 1 or 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.calleePos,s.length,'write `assert(condition)` or `assert(condition, "message")`');let o=t.args[0],c=this.checkExpr(o,J);if(this.unify(J,c,o.pos,`\`assert\` needs a \`Bool\`, found \`${b(c)}\``),t.args.length===2){let h=t.args[1],f=this.checkExpr(h,N);this.unify(N,f,h.pos,`the \`assert\` message needs a \`String\`, found \`${b(f)}\``)}return W}if(s==="map"||s==="filter"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h);if(f.kind!=="List")throw d("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${b(h)}\``,o.pos,1,`call it as \`${s}(list, function)\``);let x=s==="map"?K():J,g={kind:"Fn",params:[f.elem],ret:x},y=this.checkExpr(c,g);return this.unify(g,y,c.pos,s==="map"?`\`map\` needs a function from \`${b(f.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${b(f.elem)}) -> Bool\``),s==="map"?tt(x):tt(f.elem)}if(s==="fold"){this.expectArgs(t,3);let o=t.args[0],c=t.args[1],h=t.args[2],f=this.checkExpr(o),x=v(f);if(x.kind!=="List")throw d("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${b(f)}\``,o.pos,1,"call it as `fold(list, initial, function)`");let g=this.checkExpr(c),y={kind:"Fn",params:[g,x.elem],ret:g},_=this.checkExpr(h,y);return this.unify(y,_,h.pos,`\`fold\` needs a function \`fn(${b(g)}, ${b(x.elem)}) -> ${b(g)}\``),g}if(s==="split"||s==="replace"){this.expectArgs(t,s==="split"?2:3);for(let o of t.args)this.unify(N,this.checkExpr(o,N),o.pos,`\`${s}\` needs \`String\` arguments`);return s==="split"?tt(N):N}if(s==="join"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1];return this.unify(tt(N),this.checkExpr(o,tt(N)),o.pos,"`join` needs a `List<String>` as its first argument"),this.unify(N,this.checkExpr(c,N),c.pos,"the separator of `join` has type `String`"),N}if(s==="trim"||s==="upper"||s==="lower"){this.expectArgs(t,1);let o=t.args[0];return this.unify(N,this.checkExpr(o,N),o.pos,`\`${s}\` needs a \`String\``),N}if(s==="starts_with"||s==="ends_with"){this.expectArgs(t,2);for(let o of t.args)this.unify(N,this.checkExpr(o,N),o.pos,`\`${s}\` needs \`String\` arguments`);return J}if(s==="parse_int"||s==="parse_float"){this.expectArgs(t,1);let o=t.args[0];return this.unify(N,this.checkExpr(o,N),o.pos,`\`${s}\` needs a \`String\``),lt("Result",[s==="parse_int"?B:j,N])}if(s==="from_int"||s==="from_float"){this.expectArgs(t,1);let o=t.args[0],c=s==="from_int"?B:j;return this.unify(c,this.checkExpr(o,c),o.pos,`\`${s}\` needs an \`${s==="from_int"?"Int":"Float"}\``),N}if(s==="from_codepoint"){this.expectArgs(t,1);let o=t.args[0];return this.unify(B,this.checkExpr(o,B),o.pos,"`from_codepoint` needs an `Int` code point"),N}if(s==="char_at"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1];return this.unify(N,this.checkExpr(o,N),o.pos,"`char_at` needs a `String` as its first argument"),this.unify(B,this.checkExpr(c,B),c.pos,"the index of `char_at` has type `Int`"),N}if(s==="contains"||s==="index_of"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h);if(f.kind==="String")return this.unify(N,this.checkExpr(c,N),c.pos,`the second argument of string \`${s}\` has type \`String\``),s==="contains"?J:B;if(f.kind==="List"){let x=this.checkExpr(c,f.elem);this.unify(f.elem,x,c.pos,`the list contains \`${b(f.elem)}\``);let g=v(f.elem);if(g.kind!=="Var"&&g.kind!=="IntLit"&&!He.has(g.kind))throw d("E0324",`list \`${s}\` supports Int, Float, Bool and String elements, found \`${b(g)}\``,o.pos,1,"use `find` with a predicate for other element types");return s==="contains"?J:B}throw d("E0324",`\`${s}\` needs a \`String\` or a \`List\` as its first argument, found \`${b(h)}\``,o.pos,1,`call it as \`${s}(text, part)\` or \`${s}(list, value)\``)}if(s==="slice"){this.expectArgs(t,3);let o=t.args[0],c=t.args[1],h=t.args[2],f=this.checkExpr(o),x=v(f);if(x.kind==="String")return this.unify(B,this.checkExpr(c,B),c.pos,"the start of `slice` has type `Int`"),this.unify(B,this.checkExpr(h,B),h.pos,"the end of `slice` has type `Int`"),N;if(x.kind==="List")return this.unify(B,this.checkExpr(c,B),c.pos,"the start of `slice` has type `Int`"),this.unify(B,this.checkExpr(h,B),h.pos,"the end of `slice` has type `Int`"),f;throw d("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${b(f)}\``,o.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(s==="pop"||s==="reverse"||s==="sort"){this.expectArgs(t,1);let o=t.args[0],c=this.checkExpr(o),h=v(c);if(h.kind!=="List")throw d("E0324",`\`${s}\` needs a \`List\` as its first argument, found \`${b(c)}\``,o.pos,1,`call it as \`${s}(list)\``);if(s==="pop")return h.elem;if(s==="sort"){let f=v(h.elem);if(f.kind!=="Var"&&f.kind!=="IntLit"&&!He.has(f.kind))throw d("E0324",`\`sort\` supports Int, Float and String elements, found \`${b(f)}\``,o.pos,1,"use `sort_by` with a comparator for other element types")}return c}if(s==="insert"){this.expectArgs(t,3);let o=t.args[0],c=t.args[1],h=t.args[2],f=this.checkExpr(o),x=v(f);if(x.kind!=="List")throw d("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${b(f)}\``,o.pos,1,"call it as `insert(list, index, value)`");this.unify(B,this.checkExpr(c,B),c.pos,"the index of `insert` has type `Int`");let g=this.checkExpr(h,x.elem);return this.unify(x.elem,g,h.pos,`the list contains \`${b(x.elem)}\``),W}if(s==="remove_at"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h);if(f.kind!=="List")throw d("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${b(h)}\``,o.pos,1,"call it as `remove_at(list, index)`");return this.unify(B,this.checkExpr(c,B),c.pos,"the index of `remove_at` has type `Int`"),f.elem}if(s==="find"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h);if(f.kind!=="List")throw d("E0324",`\`find\` needs a \`List\` as its first argument, found \`${b(h)}\``,o.pos,1,"call it as `find(list, predicate)`");let x={kind:"Fn",params:[f.elem],ret:J},g=this.checkExpr(c,x);return this.unify(x,g,c.pos,`\`find\` needs a function \`fn(${b(f.elem)}) -> Bool\``),B}if(s==="sort_by"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h);if(f.kind!=="List")throw d("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${b(h)}\``,o.pos,1,"call it as `sort_by(list, less)`");let x={kind:"Fn",params:[f.elem,f.elem],ret:J},g=this.checkExpr(c,x);return this.unify(x,g,c.pos,`\`sort_by\` needs a comparator \`fn(${b(f.elem)}, ${b(f.elem)}) -> Bool\``),h}if(s==="abs"){this.expectArgs(t,1);let o=t.args[0],c=this.checkExpr(o),h=v(c);if(h.kind==="Int"||h.kind==="IntLit")return B;if(h.kind==="Float")return j;throw d("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${b(c)}\``,o.pos,1,"move the value out or convert it with `int`/`float` first")}if(s==="floor"||s==="ceil"||s==="round"){this.expectArgs(t,1);let o=t.args[0];return this.unify(j,this.checkExpr(o,j),o.pos,`\`${s}\` needs a \`Float\``),j}if(s==="min"||s==="max"){this.expectArgs(t,2);let o=t.args[0],c=t.args[1],h=this.checkExpr(o),f=v(h),x=f.kind==="Float"?j:f.kind==="Int"||f.kind==="IntLit"?void 0:null;if(x===null)throw d("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${b(h)}\``,o.pos,1,"pass two numbers of the same type");let g=this.checkExpr(c,x??void 0),y=this.unify(h,g,c.pos,`\`${s}\` needs both arguments to have the same numeric type`),_=v(y);if(_.kind==="Float")return j;if(_.kind==="Int"||_.kind==="IntLit")return B;throw d("E0301",`\`${s}\` needs two \`Int\` or two \`Float\` values, found \`${b(y)}\``,c.pos,1)}if(s==="pow"||s==="sqrt"){this.expectArgs(t,s==="pow"?2:1);for(let o of t.args)this.unify(j,this.checkExpr(o,j),o.pos,`\`${s}\` needs \`Float\` arguments`);return j}if(s==="random"){this.expectArgs(t,1);let o=t.args[0];return this.unify(B,this.checkExpr(o,B),o.pos,"`random` needs an `Int` seed"),j}if(s!=="push")throw new Error(`internal error: unhandled built-in ${s}`);this.expectArgs(t,2);let r=t.args[0],e=t.args[1],i=this.checkExpr(r),a=v(i);if(a.kind==="List"){let o=this.checkExpr(e,a.elem);return this.unify(a.elem,o,e.pos,`the list contains \`${b(a.elem)}\``),W}if(a.kind==="Var"){let o=this.checkExpr(e);return this.constraints.push({kind:"push",list:i,value:o,pos:r.pos}),W}throw a.kind==="Param"?d("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${a.name}\``,r.pos,1,"a generic function body can only push to a value typed `List<T>`"):d("E0324",`\`push\` needs a \`List\` as its first argument, found \`${b(a)}\``,r.pos,1,"call it as `push(list, value)`")}staticShapeOf(t){return this.tensorShapes.get(t)??null}staticShapeList(t){if(t.kind==="list"){let n=[];for(let s of t.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(t.kind==="ident"){let n=this.lookup(t.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(t,n,s){for(let r of t)if(r<=0)throw d("E0325",`tensor \`${n}\` shape mismatch: ${Z(t)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(t,n){let s=t.callee;if(!s.startsWith(Tt))return;let r=s.slice(Tt.length),e=t.args;if((r==="zeros"||r==="ones"||r==="filled")&&e.length===1){let i=this.staticShapeList(e[0]);i&&(this.validateStaticShape(i,r,e[0].pos),this.tensorShapes.set(t,i));return}if(r==="variable"&&e.length===3){let i=this.staticShapeList(e[1]);i&&(this.validateStaticShape(i,r,e[1].pos),this.checkStaticElementCount(r,e[0],i,e[0].pos),this.tensorShapes.set(t,i));return}if(r==="from_list"&&e.length===2){let i=this.staticShapeList(e[1]);i&&(this.validateStaticShape(i,r,e[1].pos),this.checkStaticElementCount(r,e[0],i,e[0].pos),this.tensorShapes.set(t,i));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&e.length===2){let i=this.staticShapeOf(e[0]),a=this.staticShapeOf(e[1]);if(i&&a&&!We(i,a))throw d("E0325",`tensor \`${r}\` shape mismatch: ${Z(i)} and ${Z(a)}`,t.pos,t.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");i?this.tensorShapes.set(t,i):a&&this.tensorShapes.set(t,a);return}if(r==="scale"&&e.length===2){let i=this.staticShapeOf(e[0]);i&&this.tensorShapes.set(t,i);return}if(r==="matmul"&&e.length===2){let i=this.staticShapeOf(e[0]),a=this.staticShapeOf(e[1]);if(i&&a){if(i.length!==2||a.length!==2)throw d("E0325",`tensor \`matmul\` shape mismatch: ${Z(i)} and ${Z(a)} (both must be rank 2)`,t.pos,t.callee.length,"matmul needs two rank 2 matrices");if(i[1]!==a[0])throw d("E0325",`tensor \`matmul\` shape mismatch: ${Z(i)} and ${Z(a)} (inner dimensions ${i[1]} and ${a[0]} differ)`,t.pos,t.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(t,[i[0],a[1]])}return}if(r==="transpose"&&e.length===1){let i=this.staticShapeOf(e[0]);if(i){if(i.length!==2)throw d("E0325",`tensor \`transpose\` shape mismatch: ${Z(i)} is rank ${i.length}, needs rank 2`,t.pos,t.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(t,[i[1],i[0]])}return}if(r==="reshape"&&e.length===2){let i=this.staticShapeOf(e[0]),a=this.staticShapeList(e[1]);if(a&&this.validateStaticShape(a,r,e[1].pos),i&&a){let o=ie(i),c=ie(a);if(o!==c)throw d("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${Z(i)} (${o} elements) to ${Z(a)} (${c} elements)`,t.pos,t.callee.length,"reshape needs the same number of elements")}a&&this.tensorShapes.set(t,a);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&e.length===1){let i=this.staticShapeOf(e[0]);i&&this.tensorShapes.set(t,i);return}if(r==="augment"&&e.length===1){let i=this.staticShapeOf(e[0]);if(i){if(i.length!==2)throw d("E0325",`tensor \`augment\` shape mismatch: ${Z(i)} is rank ${i.length}, needs rank 2`,t.pos,t.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(t,[i[0],i[1]+1])}return}if((r==="sum"||r==="mean")&&e.length===1){this.staticShapeOf(e[0])&&this.tensorShapes.set(t,[]);return}}checkStaticElementCount(t,n,s,r){if(n.kind!=="list")return;let e=ie(s);if(n.elems.length!==e)throw d("E0325",`tensor \`${t}\` shape mismatch: list has ${n.elems.length} elements and shape ${Z(s)} needs ${e}`,r,t.length,"the list length must equal the product of the shape dimensions")}checkBinary(t,n){let s=t.op,r=n!==void 0&&v(n).kind==="Float";if(s==="&&"||s==="||"){let o=this.checkExpr(t.left,J);this.unify(J,o,t.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${b(o)}\` on the left`);let c=this.checkExpr(t.right,J);return this.unify(J,c,t.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${b(c)}\` on the right`),J}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let o=this.checkExpr(t.left,r?j:void 0),c=this.checkExpr(t.right,r?j:void 0),h=De(o),f=De(c);if(h||f){if(s==="%")throw d("E0307","`%` is not defined for `Tensor`",t.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(h&&f){let $=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",S=this.staticShapeOf(t.left),O=this.staticShapeOf(t.right);if(S&&O&&!We(S,O))throw d("E0325",`tensor \`${$}\` shape mismatch: ${Z(S)} and ${Z(O)}`,t.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let w=this.unify(o,c,t.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(t,$),S?this.tensorShapes.set(t,S):O&&this.tensorShapes.set(t,O),w}if(s==="*"){if(h){let S=v(c);if(S.kind==="Float"||S.kind==="IntLit"){S.kind==="IntLit"&&this.unify(j,c,t.right.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale");let O=this.staticShapeOf(t.left);return O&&this.tensorShapes.set(t,O),o}throw d("E0307",`\`*\` between a Tensor and \`${b(c)}\` is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let $=v(o);if($.kind==="Float"||$.kind==="IntLit"){$.kind==="IntLit"&&this.unify(j,o,t.left.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale_rev");let S=this.staticShapeOf(t.right);return S&&this.tensorShapes.set(t,S),c}throw d("E0307",`\`*\` between \`${b(o)}\` and a Tensor is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let y=h?"left":"right";throw d("E0307",`\`${s}\` is not defined between a Tensor and \`${b(h?c:o)}\` on the ${y}`,t.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(j,o,t.left.pos),this.unify(j,c,t.right.pos));let x=this.unify(o,c,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${b(o)}\` and the right side is \`${b(c)}\``),g=v(x);if(g.kind==="Param")throw d("E0307",`\`${s}\` is not available for the type parameter \`${g.name}\``,t.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:x,pos:t.opPos}),s==="%"?B:x}let e=this.checkExpr(t.left),i=this.checkExpr(t.right,e),a=this.unify(e,i,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${b(e)}\` and the right side is \`${b(i)}\``);return this.constraints.push({kind:"binary",op:s,operand:a,pos:t.opPos}),J}checkConstraint(t){switch(t.kind){case"binary":{let n=v(t.operand);if(n.kind==="Error")return;let s=b(n),r=t.op;if(n.kind==="Param")throw d("E0307",`\`${r}\` is not available for the type parameter \`${n.name}\``,t.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||r==="+"&&n.kind==="String")return;let e=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw d("E0307",`\`${r}\` is not defined for \`${s}\``,t.pos,r.length,e)}if(r==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw d("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,t.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw d("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,t.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;throw d("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${s}\``,t.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=v(t.operand);if(n.kind==="Param")throw d("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,t.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw d("E0307",`unary \`-\` is not defined for \`${b(n)}\``,t.pos,1,"unary `-` works on Int and Float")}case"print":{let n=v(t.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${b(n)}\``;throw d("E0301",`\`print\` cannot print a value of type ${s}`,t.pos,void 0,"`print` accepts Int, Float, Bool and String")}case"len":{let n=v(t.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?d("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,t.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):d("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${b(n)}\``,t.pos,3)}case"str":{let n=v(t.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?d("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `str` on a type parameter"):d("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${b(n)}\``,t.pos,3)}case"int":{let n=v(t.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?d("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `int` on a type parameter"):d("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${b(n)}\``,t.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=v(t.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?d("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,t.pos,5,"a generic function body cannot use `float` on a type parameter"):d("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${b(n)}\``,t.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=v(t.list);if(n.kind==="List"){this.unify(n.elem,t.value,t.pos,`the list contains \`${b(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw d("E0324",`\`push\` needs a \`List\` as its first argument, found \`${b(n)}\``,t.pos,1)}case"varUnit":{if(v(t.type).kind==="Unit")throw d("E0301",`variable \`${t.name}\` cannot have type \`Unit\``,t.pos,t.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=v(t.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!Ht(t.sig.decl.body))throw d("E0312",`function \`${t.sig.name}\` can finish without returning a value of type \`${b(t.sig.returnType)}\``,t.sig.decl.name.pos,t.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=v(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw d("E0320",`cannot access field \`${t.field}\` on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw d("E0320",`cannot access field \`${t.field}\` on a value of type \`${b(n)}\``,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw d("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos);return}case"fieldAssign":{let n=v(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw d("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw d("E0320",`cannot assign to a field: \`${b(n)}\` is not a struct`,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw d("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos),this.unify(s,t.value,t.pos,`field \`${t.field}\` has type \`${b(s)}\``);return}case"indexRead":{let n=v(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw d("E0323",`cannot index into a value of the type parameter \`${n.name}\``,t.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw d("E0323",`only a \`List\` can be indexed, found \`${b(n)}\``,t.pos,1,"indexing works on `List` values only");this.unify(t.result,n.elem,t.pos);return}case"callReturn":{let n=Q(t.sig.returnType,t.map);this.unify(t.result,n,t.pos);return}}}checkMain(){let t=this.signatures.get("main");if(!t){let r=this.program.items[0];throw d("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(t.typeParams.length>0)throw d("E0317","`main` cannot have type parameters",t.decl.name.pos,4,"write `fn main() { ... }`");if(t.params.length!==0)throw d("E0317","`main` must not take parameters",t.decl.name.pos,4,"write `fn main() { ... }`");let n=v(t.returnType);n.kind==="Var"&&(n.instance=W);let s=v(t.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw d("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${b(t.returnType)}\``,t.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function Ht(l){for(let t of l.stmts)if(Ke(t))return!0;return!1}function Ke(l){return l.kind==="return"?!0:l.kind==="if"&&l.else?"stmts"in l.else?Ht(l.then)&&Ht(l.else):Ht(l.then)&&Ke(l.else):!1}function De(l){let t=v(l);return t.kind==="Struct"&&Oe(t.name)}function We(l,t){if(l.length!==t.length)return!1;for(let n=0;n<l.length;n++)if(l[n]!==t[n])return!1;return!0}function Z(l){return"["+l.join(", ")+"]"}function ie(l){let t=1;for(let n of l)t*=n;return t}function ze(l){return l.startsWith("List<")}function z(l){return!l.startsWith("List<")||!l.endsWith(">")?null:l.slice(5,-1)}function ut(l){return l.startsWith("fn(")}function Mt(l){if(!ut(l))throw new Error(`internal error: ${l} is not a function type`);let t=(a,o)=>{let c=[],h=0,f=0;for(let x=0;x<a.length;x++){let g=a[x];g==="("||g==="<"?h++:g===")"||g===">"?h--:h===0&&a.startsWith(o,x)&&(c.push(a.slice(f,x)),x+=o.length-1,f=x+1)}return c.push(a.slice(f)),c},n=0,s=-1;for(let a=3;a<l.length;a++){let o=l[a];if(o==="("||o==="<")n++;else if(o===")"||o===">"){if(o===")"&&n===0){s=a;break}n--}}if(s<0||!l.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${l}`);let r=l.slice(3,s),e=r===""?[]:t(r,",").map(a=>a.trim()),i=l.slice(s+3).trim();return{params:e,ret:i}}function P(l){switch(l.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return l.type;case"call":return l.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":case"try":return l.type;case"push":return"Unit"}}var m=127,E=126,rt=124,ot=16,H=8,En={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},oe={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[E]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,E],results:[m]},from_codepoint:{params:[E],results:[m]},str_slice:{params:[m,E,E],results:[m]},list_index_of:{params:[m,E,m],results:[E]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[rt,rt],results:[rt]},round_f64:{params:[rt],results:[rt]},random_f64:{params:[E],results:[rt]},web_on_closure:{params:[E,m,m,m],results:[]},web_fetch:{params:[m,E,m,m],results:[]},web_set_timeout:{params:[E,m],results:[E]},web_set_interval:{params:[E,m],results:[E]},web_clear_timeout:{params:[E],results:[]},web_clear_interval:{params:[E],results:[]}},In={Int:{name:"print_i64",params:[E],results:[]},Float:{name:"print_f64",params:[rt],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},q=class{constructor(){I(this,"bytes",[])}byte(t){this.bytes.push(t&255)}raw(t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let r=Number(s&0x7fn);s>>=7n;let e=(r&64)!==0,i=s===0n&&!e||s===-1n&&e;if(this.byte(i?r:r|128),i)break}}f64(t){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,t,!0);let s=new Uint8Array(n);for(let r of s)this.byte(r)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}str(t){let n=new TextEncoder().encode(t);this.uleb(n.length);for(let s of n)this.byte(s)}vec(t){this.uleb(t.length);for(let n of t)this.raw(n)}},V=class{constructor(){I(this,"b",[])}byte(t){this.b.push(t&255)}op(...t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let r=Number(s&0x7fn);s>>=7n;let e=(r&64)!==0,i=s===0n&&!e||s===-1n&&e;if(this.byte(i?r:r|128),i)break}}i32(t){this.byte(65),this.sleb(BigInt(t),32)}i64(t){this.byte(66),this.sleb(t,64)}lget(t){this.byte(32),this.uleb(t)}lset(t){this.byte(33),this.uleb(t)}gget(t){this.byte(35),this.uleb(t)}gset(t){this.byte(36),this.uleb(t)}call(t){this.byte(16),this.uleb(t)}br(t){this.byte(12),this.uleb(t)}brIf(t){this.byte(13),this.uleb(t)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}load8u(t=0){this.byte(45),this.uleb(0),this.uleb(t)}store8(t=0){this.byte(58),this.uleb(0),this.uleb(t)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(t){this.op(4,t)}elseOp(){this.byte(5)}end(){this.byte(11)}},Dt=["alloc","free_raw","retain","drop_string","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure"];function A(l,t){let n=[],s=0;for(;s<l.length;){let i=l[s],a=1;for(;s+a<l.length&&l[s+a]===i;)a++;let o=new q;o.uleb(a),o.byte(i),n.push(o.bytes),s+=a}let r=new q;r.vec(n),r.raw(t.b),r.byte(11);let e=new q;return e.uleb(r.bytes.length),e.raw(r.bytes),e.bytes}function Ln(l,t,n,s){let r=[];{let e=new V;e.lget(0),e.i32(ot+7),e.op(106),e.i32(-8),e.op(113),e.lset(1),e.i32(0),e.lset(7),e.i32(0),e.lset(8),e.i32(0),e.lset(3),e.gget(1),e.lset(2),e.blockVoid(),e.loopVoid(),e.lget(2),e.op(69),e.brIf(1),e.lget(2),e.load32(4),e.lget(1),e.op(79),e.ifVoid(),e.lget(7),e.op(69),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.elseOp(),e.lget(2),e.load32(4),e.lget(7),e.load32(4),e.op(73),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.end(),e.end(),e.end(),e.lget(2),e.lset(3),e.lget(2),e.load32(12),e.lset(2),e.br(0),e.end(),e.end(),e.lget(7),e.op(69),e.ifVoid(),e.gget(0),e.lset(4),e.lget(4),e.lget(1),e.op(106),e.gset(0),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(75),e.ifVoid(),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(107),e.i32(65535),e.op(106),e.i32(16),e.op(118),e.op(64,0),e.op(26),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.lget(1),e.store32(4),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(ot),e.op(106),e.op(15),e.end(),e.lget(7),e.lset(4),e.lget(7),e.lset(2),e.lget(8),e.lset(3),e.lget(3),e.op(69),e.ifVoid(),e.lget(2),e.load32(12),e.gset(1),e.elseOp(),e.lget(3),e.lget(2),e.load32(12),e.store32(12),e.end(),e.lget(2),e.load32(4),e.lget(1),e.op(107),e.lset(5),e.lget(5),e.i32(32),e.op(79),e.ifVoid(),e.lget(2),e.lget(1),e.store32(4),e.lget(2),e.lget(1),e.op(106),e.lset(6),e.lget(6),e.lget(5),e.store32(4),e.lget(6),e.gget(1),e.store32(12),e.lget(6),e.gset(1),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(ot),e.op(106),r.push(A([m,m,m,m,m,m,m,m],e))}{let e=new V;e.lget(0),e.i32(ot),e.op(107),e.lset(1),e.lget(1),e.gget(1),e.store32(12),e.lget(1),e.gset(1),r.push(A([m],e))}{let e=new V;e.lget(0),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.i32(ot),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.lget(0),e.op(15),e.end(),e.lget(0),e.i32(ot),e.op(107),e.lget(1),e.i32(1),e.op(106),e.store32(0),e.lget(0),r.push(A([m],e))}{let e=new V;e.lget(0),e.op(69),e.ifVoid(),e.op(15),e.end(),e.lget(0),e.i32(ot),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.op(15),e.end(),e.lget(1),e.i32(1),e.op(107),e.lset(1),e.lget(0),e.i32(ot),e.op(107),e.lget(1),e.store32(0),e.lget(1),e.op(69),e.ifVoid(),e.lget(0),e.call(l.free_raw),e.end(),r.push(A([m,m],e))}{let e=new V;e.i32(0),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(3),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(3),e.op(106),e.lget(1),e.lget(3),e.op(106),e.load8u(0),e.store8(0),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),r.push(A([m],e))}{let e=new V;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(l.alloc),e.lset(4),e.lget(4),e.lget(5),e.store32(0),e.lget(4),e.i32(4),e.op(106),e.lget(0),e.i32(4),e.op(106),e.lget(2),e.call(l.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(2),e.op(106),e.lget(1),e.i32(4),e.op(106),e.lget(3),e.call(l.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),r.push(A([m,m,m,m],e))}{let e=new V;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.i32(0),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(4),e.op(106),e.load8u(4),e.lget(1),e.lget(4),e.op(106),e.load8u(4),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(4),e.i32(1),e.op(106),e.lset(4),e.br(0),e.end(),e.end(),e.i32(1),r.push(A([m,m,m],e))}{let e=new V;e.lget(0),e.i64(0n),e.op(83),e.lset(1),e.lget(1),e.ifResult(E),e.i64(0n),e.lget(0),e.op(125),e.op(5),e.lget(0),e.end(),e.lset(2),e.i32(1),e.lset(3),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(7),e.i64(10n),e.op(90),e.op(69),e.brIf(1),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),e.lget(3),e.lget(1),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(l.alloc),e.lset(4),e.lget(4),e.lget(5),e.store32(0),e.lget(5),e.i32(3),e.op(106),e.lset(6),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(6),e.op(106),e.lget(7),e.i64(10n),e.op(130),e.op(167),e.i32(48),e.op(106),e.store8(0),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(6),e.i32(1),e.op(107),e.lset(6),e.lget(7),e.op(80),e.op(69),e.brIf(0),e.end(),e.end(),e.lget(1),e.ifVoid(),e.lget(4),e.i32(4),e.op(106),e.i32(45),e.store8(0),e.end(),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),r.push(A([m,E,m,m,m,m,E],e))}{let e=new V;e.lget(0),e.ifResult(m),e.i32(t),e.op(5),e.i32(n),e.end(),r.push(A([],e))}{let e=new V;e.i32(24),e.call(l.alloc),e.lset(0),e.lget(0),e.i64(0n),e.store64(0),e.lget(0),e.i64(0n),e.store64(8),e.lget(0),e.i32(0),e.store32(16),e.lget(0),r.push(A([m],e))}{let e=new V;e.lget(0),e.load64(0),e.lset(2),e.lget(0),e.load64(8),e.lset(3),e.lget(2),e.lget(3),e.op(81),e.ifVoid(),e.lget(3),e.i64(0n),e.op(81),e.ifResult(E),e.i64(4n),e.elseOp(),e.lget(3),e.i64(2n),e.op(126),e.end(),e.lset(4),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.call(l.alloc),e.lset(5),e.lget(2),e.i64(0n),e.op(85),e.ifVoid(),e.lget(5),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.call(l.memcpy),e.end(),e.lget(0),e.load32(16),e.op(69),e.op(69),e.ifVoid(),e.lget(0),e.load32(16),e.call(l.free_raw),e.end(),e.lget(0),e.lget(5),e.store32(16),e.lget(0),e.lget(4),e.store64(8),e.end(),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.lget(2),e.i64(1n),e.op(124),e.store64(0),r.push(A([E,E,E,m],e))}{let e=new V;e.lget(0),e.load64(0),r.push(A([],e))}{let e=new V;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(1),e.lget(0),e.load64(0),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),r.push(A([],e))}{let e=new V;e.lget(0),e.load64(0),e.op(80),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load32(16),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),r.push(A([],e))}{let e=new V;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(85),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.i64(0n),e.call(l.list_push),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(4),e.op(83),e.op(69),e.brIf(1),e.lget(0),e.load32(16),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(5),e.i32(8),e.op(107),e.load64(0),e.store64(0),e.lget(4),e.i64(1n),e.op(125),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(2),e.store64(0),r.push(A([E,E,m],e))}{let e=new V;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(4),e.lget(4),e.load64(0),e.lset(2),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.i32(0),e.op(75),e.ifVoid(),e.lget(4),e.lget(4),e.i32(8),e.op(106),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.call(l.memcpy),e.end(),e.lget(0),e.lget(3),e.i64(1n),e.op(125),e.store64(0),e.lget(2),r.push(A([E,E,m],e))}{let e=new V;Ye(e),e.lget(0),e.lget(0),e.load32(H),e.op(17),e.uleb(s),e.uleb(0),e.lget(0),e.call(l.free_raw),r.push(A([m],e))}return r}function gt(l,t){return t.structs.some(n=>n.name===l)}function xt(l,t){return t.enums.some(n=>n.name===l)}function mt(l,t){return l==="String"||l.startsWith("List<")||gt(l,t)||xt(l,t)||ut(l)}function It(l,t){switch(l){case"Int":return E;case"Float":return rt;case"Bool":return m;case"String":return m;case"Unit":return null;default:return mt(l,t)?m:null}}function Lt(l,t){return l.structs.find(n=>n.name===t)??null}function Wt(l,t){return l.enums.find(n=>n.name===t)??null}function Xe(l,t){let n=Lt(l,t);if(!n)throw new Error(`internal error: unknown struct ${t}`);return Math.max(H,n.fields.length*H)}function Vt(l,t,n){let s=Lt(l,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let r=s.fields.findIndex(e=>e.name===n);if(r<0)throw new Error(`internal error: unknown field ${t}.${n}`);return r*H}function Sn(l,t,n){let s=Lt(l,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let r=s.fields.find(e=>e.name===n);if(!r)throw new Error(`internal error: unknown field ${t}.${n}`);return r.type}function le(l,t){let n=Wt(l,t);if(!n)throw new Error(`internal error: unknown enum ${t}`);let s=Math.max(0,...n.variants.map(r=>r.fields.length));return H*(1+s)}function Ze(l,t){if(l==="Int"||l==="Float"||l==="Bool"||l==="Unit"||l==="String")return null;if(l.startsWith("List<")){let n=z(l);return n===null?`the Wasm back end does not support the type \`${l}\``:Ze(n,t)}return gt(l,t)||xt(l,t)||ut(l)?null:`the Wasm back end does not support \`${l}\``}function $n(l){let t=(e,i)=>{throw d("E0401",i,e,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(e,i)=>{let a=Ze(e,l);a&&t(i,a)},s=e=>{switch(e.kind){case"string":case"int":case"float":case"bool":return;case"var":n(e.type,e.pos);return;case"call":n(e.type,e.pos);for(let i of e.args)s(i);return;case"closure":n(e.fnType,e.pos),n(e.type,e.pos);for(let i of e.captures)n(i.type,e.pos),s(i.value);return;case"call_fn":n(e.fnType,e.pos),n(e.type,e.pos),s(e.callee);for(let i of e.args)s(i);return;case"map":case"filter":n(e.fnType,e.pos),n(e.elemType,e.pos),n(e.type,e.pos),e.kind==="map"&&n(e.outType,e.pos),s(e.list),s(e.fn);return;case"fold":n(e.fnType,e.pos),n(e.elemType,e.pos),n(e.accType,e.pos),n(e.type,e.pos),s(e.list),s(e.init),s(e.fn);return;case"print":n(e.argType,e.pos),s(e.arg);return;case"unary":n(e.type,e.pos),n(e.operandType,e.pos),s(e.operand);return;case"binary":n(e.type,e.pos),n(e.operandType,e.pos),s(e.left),s(e.right);return;case"builtin":n(e.type,e.pos);for(let i of e.argTypes)n(i,e.pos);for(let i of e.args)s(i);return;case"struct_lit":n(e.type,e.pos);for(let i of e.fields)n(i.type,e.pos),s(i.value);return;case"field":n(e.type,e.pos),s(e.base);return;case"variant":n(e.type,e.pos);for(let i of e.args)s(i);return;case"try":n(e.enumName,e.pos),n(e.type,e.pos),s(e.expr);return;case"match":n(e.scrutineeType,e.pos),n(e.type,e.pos),s(e.scrutinee);for(let i of e.arms){for(let a of i.bindings)n(a.type,e.pos);s(i.body)}return;case"list":n(e.type,e.pos),n(e.elemType,e.pos);for(let i of e.elems)s(i);return;case"index":n(e.baseType,e.pos),n(e.elemType,e.pos),n(e.type,e.pos),s(e.base),s(e.index);return;case"if_expr":n(e.type,e.pos),s(e.cond),s(e.thenExpr),s(e.elseExpr);return;case"push":n(P(e.list),e.pos),n(e.elemType,e.pos),s(e.list),s(e.value);return;case"web":n(e.type,e.pos);for(let i of e.args)s(i);return;case"io":throw d("E0401","the `io` module works only in native builds",e.pos,1,"build or run this program with the default native target (std/io reads files and stdin)")}},r=e=>{for(let i of e.stmts)switch(i.kind){case"let":n(i.type,i.pos),s(i.init);break;case"assign":n(i.type,i.pos),s(i.value);break;case"field_assign":n(i.fieldType,i.pos),s(i.target),s(i.value);break;case"if":s(i.cond),r(i.then),i.else&&r(i.else);break;case"while":s(i.cond),r(i.body);break;case"for":n(P(i.iterable),i.pos),s(i.iterable),r(i.body);break;case"return":n(i.valueType,i.pos),i.value&&s(i.value);break;case"expr":s(i.expr);break;default:break}};for(let e of l.functions){n(e.returnType,e.pos);for(let i of e.params)n(i.type,e.pos);r(e.body)}}var pe=class{constructor(t,n){I(this,"fn");I(this,"w",new q);I(this,"locals",[]);I(this,"paramCount");I(this,"scopes",[]);I(this,"scopeVars",[]);I(this,"labels",[]);I(this,"ctx");I(this,"mod");this.fn=t;let r=(t.captures?.length??0)>0?1:0;this.paramCount=r+t.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let e=0;e<t.params.length;e++)this.scopes[0].set(t.params[e].name,r+e);if(t.captures)for(let e=0;e<t.captures.length;e++){let i=t.captures[e],a=this.declareTemp(i.type);this.getLocal(0);let o=H*(2+e);i.type==="Int"?this.w.load64(o):i.type==="Float"?this.w.loadF64(o):this.w.load32(o),this.setLocal(a),this.scopes[0].set(i.name,a)}}op(...t){this.w.raw(t)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(t){let n=It(t,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${t}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(t,n){let s=It(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(t,r),r}bindVar(t,n){let s=this.bind(t,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s!==void 0)return s}throw new Error(`internal error: variable ${t} not found in Wasm back end`)}labelDepth(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(t){this.op(33),this.w.uleb(t)}getLocal(t){this.op(32),this.w.uleb(t)}i32(t){this.op(65),this.w.sleb(BigInt(t),32)}i64(t){this.op(66),this.w.sleb(t,64)}brIf(t){this.op(13),this.w.uleb(t)}br(t){this.op(12),this.w.uleb(t)}ifResult(t){this.op(4,t)}elseOp(){this.op(5)}isHeap(t){return mt(t,this.mod)}callHelper(t){this.op(16),this.w.uleb(this.ctx.helperIndex(t))}dropTop(t){this.isHeap(t)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(t)))}cloneTop(t){this.isHeap(t)&&(gt(t,this.mod)||xt(t,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(t))):this.callHelper("retain"))}releaseVars(t){for(let n=t.length-1;n>=0;n--){let s=t[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let t=this.scopeVars[this.scopeVars.length-1];t&&this.releaseVars(t)}releaseScopesAbove(t){for(let n=this.scopeVars.length-1;n>=t;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let t=this.scopeVars.length-1;t>=0;t--)this.releaseVars(this.scopeVars[t])}block(t){this.pushScope();for(let n of t.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(t){t==="Int"?this.w.load64(0):t==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(t){t==="Int"?this.w.store64(0):t==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=P(t.base);this.w.load32(Vt(this.mod,n,t.field));return}throw new Error(`internal error: expression of kind ${t.kind} is not a struct lvalue`)}emitFieldAddress(t){this.emitBaseStructPtr(t.base);let n=P(t.base),s=Vt(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(t){return t.kind==="var"?!0:t.kind==="field"?this.isBorrowableBase(t.base):!1}emitBorrowedHeapPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=P(t.base),s=Vt(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${t.kind} is not a borrowed heap pointer`)}emitIndexAddress(t,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(t),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(t),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(t){switch(t.kind){case"let":{this.expr(t.init);let n=this.bindVar(t.name,t.type);this.setLocal(n);return}case"assign":{let n=this.lookup(t.name);if(this.isHeap(t.type)){this.expr(t.value);let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.type),this.getLocal(s),this.setLocal(n)}else this.expr(t.value),this.setLocal(n);return}case"field_assign":{if(t.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(t.value);let n=this.declareTemp(t.fieldType);this.setLocal(n),this.emitFieldAddress(t.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(t.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(t.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(t.fieldType);return}case"if":{this.expr(t.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(t.then),t.else&&(this.op(5),this.block(t.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.expr(t.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(t.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(t.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,P(t.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let e=t.varType;this.isHeap(e)?(this.w.load32(0),this.cloneTop(e)):this.emitLoadAt(e);let i=this.bindVar(t.varName,t.varType);this.setLocal(i);for(let a of t.body.stmts)this.stmt(a);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(t.value===null)this.releaseAllScopes(),this.op(15);else if(t.valueType==="Unit")this.expr(t.value),this.releaseAllScopes(),this.op(15);else{this.expr(t.value);let n=this.declareTemp(t.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(t.expr),P(t.expr)!=="Unit"&&(this.isHeap(P(t.expr))?this.dropTop(P(t.expr)):this.op(26));return}}}callImport(t){this.op(16),this.w.uleb(this.ctx.importIndex(t))}binary(t){let n=t.op;if(n==="&&"){this.expr(t.left),this.op(4,m),this.expr(t.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(t.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(t.right),this.op(11);return}let s=t.operandType;if(s==="String"){this.expr(t.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(t.right);let e=this.declareTemp("String");if(this.setLocal(e),this.getLocal(r),this.getLocal(e),n==="+"){this.callHelper("concat");let i=this.declareTemp("String");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(e),this.dropTop("String"),this.getLocal(i);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let i=this.declareTemp("Bool");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(e),this.dropTop("String"),this.getLocal(i);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(t.left),this.expr(t.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[n]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[n]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(t){this.expr(t.scrutinee);let n=this.declareTemp(t.scrutineeType);this.setLocal(n);let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type)),this.op(2,64);for(let r of t.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let i=0;i<r.bindings.length;i++){let a=r.bindings[i];this.getLocal(n);let o=H*(1+i);this.isHeap(a.type)?(this.w.load32(o),this.cloneTop(a.type)):(o!==0&&(this.op(65),this.w.sleb(BigInt(o),32),this.op(106)),this.emitLoadAt(a.type));let c=this.bindVar(a.name,a.type);this.setLocal(c)}let e=P(r.body);this.expr(r.body),s===null?(e!=="Unit"&&(this.isHeap(e)?this.dropTop(e):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(t.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(t){let n=t.name,s=t.args,r=t.argTypes,e=h=>{this.expr(s[h]);let f=this.declareTemp("String");return this.setLocal(f),f},i=h=>{this.expr(s[h]);let f=this.declareTemp("Int");return this.setLocal(f),f},a=h=>{this.expr(s[h]);let f=this.declareTemp("Float");return this.setLocal(f),f},o=h=>{this.getLocal(h),this.dropTop("String")},c=(h,f)=>{let x=[];for(let y=0;y<f;y++)x.push(e(y));for(let y of x)this.getLocal(y);this.callImport(h);let g=this.declareTemp(t.type);this.setLocal(g);for(let y=x.length-1;y>=0;y--)o(x[y]);this.getLocal(g)};if(n==="split")return c("str_split",2),!0;if(n==="join"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=e(1);this.getLocal(h),this.getLocal(f),this.callImport("str_join");let x=this.declareTemp("String");return this.setLocal(x),o(f),this.getLocal(h),this.dropTop(r[0]),this.getLocal(x),!0}if(n==="trim"||n==="upper"||n==="lower")return c(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return c("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let h=e(0),f=e(1);this.getLocal(h),this.getLocal(f),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let x=this.declareTemp("Bool");return this.setLocal(x),o(f),o(h),this.getLocal(x),!0}if(n==="parse_int"||n==="parse_float"){let h=n==="parse_int",f=e(0);this.getLocal(f),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let x=this.declareTemp("Bool");this.setLocal(x);let g=t.type;this.op(65),this.w.sleb(BigInt(le(this.mod,g)),32),this.callHelper("alloc");let y=this.declareTemp(g);return this.setLocal(y),this.getLocal(y),this.getLocal(x),this.op(69),this.w.store32(0),this.getLocal(x),this.ifVoid(),this.getLocal(y),this.i32(H),this.op(106),this.getLocal(f),this.callImport(h?"parse_i64":"parse_f64"),h?this.w.store64(0):this.w.storeF64(0),this.elseOp(),this.getLocal(y),this.i32(H),this.op(106),this.i32(this.ctx.literalPtr(h?"invalid integer":"invalid float")),this.w.store32(0),this.end(),o(f),this.getLocal(y),!0}if(n==="parse_int_or"||n==="parse_float_or"){let h=n==="parse_int_or",f=e(0);this.getLocal(f),this.callImport(h?"parse_i64_ok":"parse_f64_ok");let x=this.declareTemp("Bool");this.setLocal(x),this.getLocal(x),this.ifResult(h?E:rt),this.getLocal(f),this.callImport(h?"parse_i64":"parse_f64"),this.elseOp(),this.expr(s[1]),this.end();let g=this.declareTemp(h?"Int":"Float");return this.setLocal(g),o(f),this.getLocal(g),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let h=e(0),f=i(1);this.getLocal(h),this.getLocal(f),this.callImport("str_char_at");let x=this.declareTemp("String");return this.setLocal(x),o(h),this.getLocal(x),!0}if(n==="contains"||n==="index_of"){if(r[0]==="String"){let _=e(0),$=e(1);this.getLocal(_),this.getLocal($),this.callImport(n==="contains"?"str_contains":"str_index_of");let S=n==="contains"?"Bool":"Int",O=this.declareTemp(S);return this.setLocal(O),o($),o(_),this.getLocal(O),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]);this.expr(s[1]);let x=this.declareTemp(f);this.setLocal(x),this.getLocal(h),this.getLocal(x),f==="Float"?this.op(189):(f==="Bool"||this.isHeap(f))&&this.op(173);let g=f==="Int"||f==="IntLit"?0:f==="Float"?1:f==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_index_of");let y=this.declareTemp("Int");return this.setLocal(y),this.isHeap(f)&&(this.getLocal(x),this.dropTop(f)),this.getLocal(h),this.dropTop(r[0]),n==="index_of"?(this.getLocal(y),!0):(this.getLocal(y),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(r[0]==="String"){let S=e(0),O=i(1),w=i(2);this.getLocal(S),this.getLocal(O),this.getLocal(w),this.callImport("str_slice");let D=this.declareTemp("String");return this.setLocal(D),o(S),this.getLocal(D),!0}this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]),x=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.expr(s[1]),this.setLocal(x);let g=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.expr(s[2]),this.setLocal(g),this.getLocal(x),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(x),this.end(),this.getLocal(g),this.getLocal(h),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(h),this.callHelper("list_len"),this.setLocal(g),this.end(),this.callHelper("list_new");let y=this.declareTemp(r[0]);this.setLocal(y);let _=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.getLocal(x),this.setLocal(_),this.blockVoid(),this.loopVoid(),this.getLocal(_),this.getLocal(g),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,_,f);return this.emitPushListElem(y,$,f),this.getLocal(_),this.i64(1n),this.op(124),this.setLocal(_),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(y),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]);if(n==="pop")this.getLocal(h),this.callHelper("list_pop");else{let g=i(1);if(n==="remove_at")this.getLocal(h),this.getLocal(g),this.callHelper("list_remove");else{this.expr(s[2]);let y=this.declareTemp(f);return this.setLocal(y),this.getLocal(h),this.getLocal(g),this.getLocal(y),f==="Float"?this.op(189):(f==="Bool"||this.isHeap(f))&&this.op(173),this.callHelper("list_insert"),this.getLocal(h),this.dropTop(r[0]),!0}}f==="Float"?this.op(191):(f==="Bool"||this.isHeap(f))&&this.op(167);let x=this.declareTemp(f);return this.setLocal(x),this.getLocal(h),this.dropTop(r[0]),this.getLocal(x),!0}if(n==="reverse"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]);this.callHelper("list_new");let x=this.declareTemp(r[0]);this.setLocal(x);let g=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.getLocal(h),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(g),this.blockVoid(),this.loopVoid(),this.getLocal(g),this.i64(0n),this.op(83),this.brIf(1);let y=this.emitLoadListElem(h,g,f);return this.emitPushListElem(x,y,f),this.getLocal(g),this.i64(1n),this.op(125),this.setLocal(g),this.br(0),this.end(),this.end(),this.getLocal(h),this.dropTop(r[0]),this.getLocal(x),!0}if(n==="sort"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]),x=f==="Int"||f==="IntLit"?0:f==="Float"?1:2;this.getLocal(h),this.op(65),this.w.sleb(BigInt(x),32),this.callImport("list_sort");let g=this.declareTemp(r[0]);return this.setLocal(g),this.getLocal(h),this.dropTop(r[0]),this.getLocal(g),!0}if(n==="find"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]);this.expr(s[1]);let x=r[1],g=this.declareTemp(x);this.setLocal(g);let y=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(-1n),this.setLocal(y);let _=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(0n),this.setLocal(_),this.blockVoid(),this.loopVoid(),this.getLocal(_),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,_,f);this.callClosure(g,x,[{idx:$,type:f}]);let S=this.declareTemp("Bool");return this.setLocal(S),this.isHeap(f)&&(this.getLocal($),this.dropTop(f)),this.getLocal(S),this.ifVoid(),this.getLocal(_),this.setLocal(y),this.br(2),this.end(),this.getLocal(_),this.i64(1n),this.op(124),this.setLocal(_),this.br(0),this.end(),this.end(),this.getLocal(g),this.dropTop(x),this.getLocal(h),this.dropTop(r[0]),this.getLocal(y),!0}if(n==="sort_by"){this.expr(s[0]);let h=this.declareTemp(r[0]);this.setLocal(h);let f=z(r[0]);this.expr(s[1]);let x=r[1],g=this.declareTemp(x);this.setLocal(g),this.callHelper("list_new");let y=this.declareTemp(r[0]);this.setLocal(y);let _=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(0n),this.setLocal(_),this.blockVoid(),this.loopVoid(),this.getLocal(_),this.getLocal(h),this.callHelper("list_len"),this.op(89),this.brIf(1);let $=this.emitLoadListElem(h,_,f);this.emitPushListElem(y,$,f),this.getLocal(_),this.i64(1n),this.op(124),this.setLocal(_),this.br(0),this.end(),this.end();let S=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(1n),this.setLocal(S);let O=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let w=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let D=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let F=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let et=this.declareTemp("Bool");this.blockVoid(),this.loopVoid(),this.getLocal(S),this.getLocal(y),this.callHelper("list_len"),this.op(89),this.brIf(1),this.getLocal(S),this.setLocal(O),this.blockVoid(),this.loopVoid(),this.getLocal(O),this.i64(0n),this.op(87),this.brIf(1),this.getLocal(y),this.w.load32(16),this.getLocal(O),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(w),this.getLocal(w),this.w.load64(0),this.setLocal(D),this.getLocal(w),this.i32(8),this.op(107),this.w.load64(0),this.setLocal(F);let U=D,Y=F;return f==="Float"?(this.getLocal(D),this.op(191),U=this.declareTemp("Float"),this.setLocal(U),this.getLocal(F),this.op(191),Y=this.declareTemp("Float"),this.setLocal(Y)):(f==="Bool"||this.isHeap(f))&&(this.getLocal(D),this.op(167),U=this.declareTemp(f),this.setLocal(U),this.getLocal(F),this.op(167),Y=this.declareTemp(f),this.setLocal(Y)),this.callClosure(g,x,[{idx:U,type:f},{idx:Y,type:f}]),this.setLocal(et),this.getLocal(et),this.op(69),this.brIf(1),this.getLocal(w),this.getLocal(F),this.w.store64(0),this.getLocal(w),this.i32(8),this.op(107),this.getLocal(D),this.w.store64(0),this.getLocal(O),this.i64(1n),this.op(125),this.setLocal(O),this.br(0),this.end(),this.end(),this.getLocal(S),this.i64(1n),this.op(124),this.setLocal(S),this.br(0),this.end(),this.end(),this.getLocal(g),this.dropTop(x),this.getLocal(h),this.dropTop(r[0]),this.getLocal(y),!0}if(n==="abs"){if(r[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let h=this.declareTemp("Int");this.setLocal(h),this.getLocal(h),this.i64(0n),this.op(83),this.ifResult(E),this.i64(0n),this.getLocal(h),this.op(125),this.elseOp(),this.getLocal(h),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let h=r[0]==="Float"?"Float":"Int",f=h==="Float"?a(0):i(0),x=h==="Float"?a(1):i(1);return this.getLocal(f),this.getLocal(x),this.getLocal(f),this.getLocal(x),h==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let h=a(0),f=a(1);return this.getLocal(h),this.getLocal(f),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(t){if(t.name==="panic"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("panic"),this.op(0);return}if(this.extendedBuiltin(t))return;let n=t.argTypes[0];if(t.name==="assert"){this.expr(t.args[0]),this.op(69),this.op(4,64),t.args[1]?this.expr(t.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(t.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(t.name==="len"){this.expr(t.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let r=this.declareTemp("Int");this.setLocal(r),this.getLocal(s),this.dropTop(n),this.getLocal(r);return}if(t.name==="str"){if(n==="String"){this.expr(t.args[0]);return}if(n==="Int"){this.expr(t.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(t.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(t.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(t.name==="float"){if(n==="String"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(t.args[0]),this.op(185);return}if(t.name==="int"){if(n==="String"){this.expr(t.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let e=this.declareTemp("Int");this.setLocal(e),this.getLocal(r),this.dropTop("String"),this.getLocal(e);return}let s=this.declareTemp("Float");this.expr(t.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${t.name} reached the Wasm back end`)}callClosure(t,n,s){this.getLocal(t);for(let r of s)this.getLocal(r.idx);this.getLocal(t),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}emitLoadListElem(t,n,s){this.getLocal(t),this.getLocal(n),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(r);let e=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(e),e}emitPushListElem(t,n,s){this.getLocal(t),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(t){this.expr(t.list);let n=this.declareTemp(P(t.list));this.setLocal(n);let s=-1;t.kind==="fold"&&(s=this.declareTemp(t.accType),this.expr(t.init),this.setLocal(s)),this.expr(t.fn);let r=this.declareTemp(t.fnType);if(this.setLocal(r),t.kind==="map"||t.kind==="filter"){this.callHelper("list_new");let o=this.declareTemp(t.type);this.setLocal(o);let c=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(c),this.blockVoid(),this.loopVoid(),this.getLocal(c),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let h=this.emitLoadListElem(n,c,t.elemType);if(this.callClosure(r,t.fnType,[{idx:h,type:t.elemType}]),t.kind==="map"){let f=this.declareTemp(t.outType);this.setLocal(f),this.isHeap(t.elemType)&&(this.getLocal(h),this.dropTop(t.elemType)),this.emitPushListElem(o,f,t.outType)}else{let f=this.declareTemp("Bool");this.setLocal(f),this.getLocal(f),this.ifVoid(),this.emitPushListElem(o,h,t.elemType),this.isHeap(t.elemType)&&(this.op(5),this.getLocal(h),this.dropTop(t.elemType)),this.end()}this.getLocal(c),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(c),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(P(t.list)),this.getLocal(o);return}let e=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(e),this.blockVoid(),this.loopVoid(),this.getLocal(e),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let i=this.emitLoadListElem(n,e,t.elemType);this.callClosure(r,t.fnType,[{idx:s,type:t.accType},{idx:i,type:t.elemType}]);let a=this.declareTemp(t.accType);this.setLocal(a),this.isHeap(t.accType)&&(this.getLocal(s),this.dropTop(t.accType)),this.getLocal(a),this.setLocal(s),this.isHeap(t.elemType)&&(this.getLocal(i),this.dropTop(t.elemType)),this.getLocal(e),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(e),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(P(t.list)),this.getLocal(s)}expr(t){switch(t.kind){case"int":this.op(66),this.w.sleb(t.value,64);return;case"float":this.op(68),this.w.f64(t.value);return;case"bool":this.op(65),this.w.sleb(t.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(t.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(t.name);this.getLocal(n),this.isHeap(t.type)&&this.cloneTop(t.type);return}case"call":{let n=[];for(let r of t.args){let e=P(r);this.expr(r);let i=this.declareTemp(e);this.setLocal(i),n.push({idx:i,type:e})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(t.name));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let e=n[r];this.isHeap(e.type)&&(this.getLocal(e.idx),this.dropTop(e.type))}s!==null&&this.getLocal(s);return}case"print":{if(t.argType==="String"){this.expr(t.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(t.argType);if(!n)throw new Error(`internal error: no print import for ${t.argType}`);this.expr(t.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(t.op==="-"){t.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(t.operand),this.op(125)):(this.expr(t.operand),this.op(154));return}this.expr(t.operand),this.op(69);return}case"binary":this.binary(t);return;case"builtin":this.builtin(t);return;case"struct_lit":{let n=Xe(this.mod,t.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s);for(let r of t.fields){let e=r.type;this.expr(r.value);let i=this.declareTemp(e);this.setLocal(i),this.getLocal(s);let a=Vt(this.mod,t.name,r.name);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(i),this.emitStoreAt(e)}this.getLocal(s);return}case"field":{let n=P(t.base),s=Sn(this.mod,n,t.field),r=Vt(this.mod,n,t.field);if(this.isBorrowableBase(t.base)){t.base.kind==="var"?this.getLocal(this.lookup(t.base.name)):this.emitBaseStructPtr(t.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(t.base);let e=this.declareTemp(n);this.setLocal(e),this.isHeap(s)?(this.getLocal(e),this.w.load32(r),this.cloneTop(s)):(this.getLocal(e),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let i=this.declareTemp(s);this.setLocal(i),this.getLocal(e),this.dropTop(n),this.getLocal(i);return}case"variant":{let n=le(this.mod,t.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(s),this.op(65),this.w.sleb(BigInt(t.variantIndex),32),this.w.store32(0);for(let r=0;r<t.args.length;r++){let e=t.args[r],i=P(e);this.expr(e);let a=this.declareTemp(i);this.setLocal(a),this.getLocal(s);let o=H*(1+r);this.op(65),this.w.sleb(BigInt(o),32),this.op(106),this.getLocal(a),this.emitStoreAt(i)}this.getLocal(s);return}case"match":this.match(t);return;case"try":{this.expr(t.expr);let n=this.declareTemp(t.enumName);this.setLocal(n),this.getLocal(n),this.w.load32(0),this.i32(1),this.op(70),this.ifVoid(),this.releaseAllScopes(),this.getLocal(n),this.op(15),this.end(),this.isHeap(t.type)?(this.getLocal(n),this.w.load32(H),this.cloneTop(t.type)):t.type==="Int"?(this.getLocal(n),this.w.load64(H)):t.type==="Float"?(this.getLocal(n),this.w.loadF64(H)):(this.getLocal(n),this.w.load32(H));let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.enumName),this.getLocal(s);return}case"if_expr":{this.expr(t.cond);let n=t.type==="Int"?E:t.type==="Float"?rt:t.type==="Unit"?64:m;this.op(4,n),this.expr(t.thenExpr),this.op(5),this.expr(t.elseExpr),this.op(11);return}case"list":{this.callHelper("list_new");let n=this.declareTemp(t.type);this.setLocal(n);for(let s of t.elems){let r=t.elemType;this.expr(s);let e=this.declareTemp(r);this.setLocal(e),this.getLocal(n),this.getLocal(e),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(t.base);n?this.emitBorrowedHeapPtr(t.base):this.expr(t.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(t.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.setLocal(r),this.emitIndexAddress(s,r);let e=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(e),this.isHeap(t.elemType)){this.getLocal(e),this.w.load32(0),this.cloneTop(t.elemType);let i=this.declareTemp(t.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(i)}else{this.getLocal(e),this.emitLoadAt(t.elemType);let i=this.declareTemp(t.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(i)}return}case"io":throw new Error("internal error: io call reached the Wasm back end");case"web":{if(t.op==="fetch"){let r=[];for(let e of t.args){let i=P(e);this.expr(e);let a=this.declareTemp(i);this.setLocal(a),r.push({idx:a,type:i})}this.getLocal(r[0].idx),r.length===4?this.getLocal(r[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(r[1].idx),this.getLocal(r[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(r[0].idx),this.dropTop("String");return}if(t.op==="set_timeout"||t.op==="set_interval"){let r=[];for(let i of t.args){let a=P(i);this.expr(i);let o=this.declareTemp(a);this.setLocal(o),r.push({idx:o,type:a})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(Et(t.op)));let e=this.declareTemp(t.type);this.setLocal(e),this.getLocal(e);return}if(t.op==="on_closure"){let r=[];for(let i of t.args){let a=P(i);this.expr(i);let o=this.declareTemp(a);this.setLocal(o),r.push({idx:o,type:a})}this.getLocal(r[0].idx),this.getLocal(r[1].idx),this.getLocal(r[2].idx);let e=Mt(r[2].type).params.length;this.op(65),this.w.sleb(BigInt(e),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(r[1].idx),this.dropTop("String");return}let n=[];for(let r of t.args){let e=P(r);this.expr(r);let i=this.declareTemp(e);this.setLocal(i),n.push({idx:i,type:e})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(Et(t.op)));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let e=n[r];this.isHeap(e.type)&&(this.getLocal(e.idx),this.dropTop(e.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let e of t.captures){this.expr(e.value);let i=this.declareTemp(e.type);this.setLocal(i),n.push({idx:i,type:e.type})}this.op(65),this.w.sleb(BigInt(H*(2+t.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s);let r=this.ctx.closureInfo(t.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(H);for(let e=0;e<n.length;e++){let i=t.captures[e];this.getLocal(s);let a=H*(2+e);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(n[e].idx),this.emitStoreAt(i.type)}this.getLocal(s);return}case"call_fn":{this.expr(t.callee);let n=this.declareTemp(t.fnType);this.setLocal(n);let s=[];for(let e of t.args){let i=P(e);this.expr(e);let a=this.declareTemp(i);this.setLocal(a),s.push({idx:a,type:i})}this.callClosure(n,t.fnType,s);let r=null;t.type!=="Unit"&&(r=this.declareTemp(t.type),this.setLocal(r));for(let e=s.length-1;e>=0;e--){let i=s[e];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}this.getLocal(n),this.dropTop(t.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(t);return;case"push":{let n=P(t.list);this.expr(t.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(t.value);let r=this.declareTemp(t.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),t.elemType==="Float"?this.op(189):t.elemType==="Bool"?this.op(173):this.isHeap(t.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let t=[],n=0;for(;n<this.locals.length;){let e=this.locals[n],i=1;for(;n+i<this.locals.length&&this.locals[n+i]===e;)i++;let a=new q;a.uleb(i),a.byte(e),t.push(a.bytes),n+=i}let s=new q;s.vec(t),s.raw(this.w.bytes),s.byte(11);let r=new q;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function Ye(l){l.lget(0),l.op(69),l.ifVoid(),l.op(15),l.end(),l.lget(0),l.i32(ot),l.op(107),l.load32(0),l.lset(1),l.lget(1),l.i32(0),l.op(72),l.ifVoid(),l.op(15),l.end(),l.lget(1),l.i32(1),l.op(107),l.lset(1),l.lget(0),l.i32(ot),l.op(107),l.lget(1),l.store32(0),l.lget(1),l.ifVoid(),l.op(15),l.end()}function Ge(l,t,n,s,r,e,i,a){n==="Int"||n==="Float"?(l.lget(r),l.lget(s),l.load64(e),l.store64(e)):n==="Bool"?(l.lget(r),l.lget(s),l.load32(e),l.store32(e)):gt(n,t)||xt(n,t)?(l.lget(r),l.lget(s),l.load32(e),l.call(i(n)),l.store32(e)):(n==="String"||n.startsWith("List<")||ut(n))&&(l.lget(r),l.lget(s),l.load32(e),l.call(a),l.store32(e))}function Qe(l){$n(l);let t=new Set,n=!1,s=!1,r=!1,e=!1,i=!1,a=!1,o=!1,c=new Set,h=new Set,f=new Map,x=[],g=16,y=p=>{let u=f.get(p);if(u!==void 0)return u;let L=new TextEncoder().encode(p),T=4+L.length+1,k=g,C=k+ot,M=[];M.push(255,255,255,255),M.push(T&255,T>>>8&255,T>>>16&255,T>>>24&255),M.push(0,0,0,0,0,0,0,0);let X=L.length;M.push(X&255,X>>>8&255,X>>>16&255,X>>>24&255);for(let wt of L)M.push(wt);return M.push(0),f.set(p,C),x.push({ptr:k,bytes:M}),g=k+M.length+7&-8,C},_=y("true"),$=y("false"),S=new Set,O=new Set,w=p=>{if(O.has(p))return;O.add(p),mt(p,l)&&S.add(p);let u=z(p);if(u!==null&&w(u),ut(p)){let k=Mt(p);for(let C of k.params)w(C);w(k.ret)}let L=Lt(l,p);if(L)for(let k of L.fields)w(k.type);let T=Wt(l,p);if(T)for(let k of T.variants)for(let C of k.fields)w(C)},D=new Map,F=p=>{switch(p.kind){case"closure":{let u=l.functions.find(L=>L.name===p.fnName);if(!u)throw new Error(`internal error: closure target ${p.fnName} not found`);D.set(p.fnName,u),w(p.fnType),w(p.type);for(let L of p.captures)w(L.type),F(L.value);return}case"call_fn":w(p.fnType),w(p.type),F(p.callee);for(let u of p.args)F(u);return;case"map":case"filter":w(p.type),w(p.fnType),w(p.elemType),p.kind==="map"&&w(p.outType),F(p.list),F(p.fn);return;case"fold":w(p.type),w(p.fnType),w(p.elemType),w(p.accType),F(p.list),F(p.init),F(p.fn);return;case"string":y(p.value),w("String");return;case"int":w("Int");return;case"float":w("Float");return;case"bool":w("Bool");return;case"var":w(p.type);return;case"print":t.add(p.argType),w(p.argType),F(p.arg);return;case"call":w(p.type),p.args.forEach(F);return;case"unary":w(p.type),w(p.operandType),F(p.operand);return;case"binary":w(p.type),w(p.operandType),F(p.left),F(p.right);return;case"builtin":{p.name==="str"&&p.argTypes[0]==="Float"&&(n=!0),p.name==="int"&&p.argTypes[0]==="String"&&(s=!0),p.name==="float"&&p.argTypes[0]==="String"&&(r=!0),(p.name==="parse_int"||p.name==="parse_int_or")&&(s=!0,e=!0,y("invalid integer")),(p.name==="parse_float"||p.name==="parse_float_or")&&(r=!0,i=!0,y("invalid float")),p.name==="panic"&&(a=!0),p.name==="from_float"&&(n=!0),p.name==="assert"&&(o=!0);let u=En[p.name];u&&c.add(u),p.name==="slice"&&p.argTypes[0]==="String"&&c.add("str_slice"),(p.name==="contains"||p.name==="index_of")&&(p.argTypes[0]==="String"?c.add(p.name==="contains"?"str_contains":"str_index_of"):c.add("list_index_of")),w(p.type);for(let L of p.argTypes)w(L);p.args.forEach(F);return}case"web":h.add(p.op),w(p.type);for(let u of p.args)F(u);return;case"io":w(p.type);for(let u of p.args)F(u);return;case"struct_lit":w(p.type);for(let u of p.fields)w(u.type),F(u.value);return;case"field":w(p.type),F(p.base);return;case"variant":w(p.type);for(let u of p.args)F(u);return;case"try":w(p.enumName),w(p.type),F(p.expr);return;case"match":w(p.scrutineeType),w(p.type),F(p.scrutinee);for(let u of p.arms){for(let L of u.bindings)w(L.type);F(u.body)}return;case"list":w(p.type),w(p.elemType);for(let u of p.elems)F(u);return;case"index":w(p.baseType),w(p.elemType),w(p.type),F(p.base),F(p.index);return;case"if_expr":w(p.type),F(p.cond),F(p.thenExpr),F(p.elseExpr);return;case"push":w(P(p.list)),w(p.elemType),F(p.list),F(p.value);return}},et=p=>{for(let u of p.stmts)switch(u.kind){case"let":w(u.type),F(u.init);break;case"assign":w(u.type),F(u.value);break;case"field_assign":w(u.fieldType),F(u.target),F(u.value);break;case"if":F(u.cond),et(u.then),u.else&&et(u.else);break;case"while":F(u.cond),et(u.body);break;case"for":w(P(u.iterable)),w(u.varType),F(u.iterable),et(u.body);break;case"return":w(u.valueType),u.value&&F(u.value);break;case"expr":F(u.expr);break;default:break}};for(let p of l.structs)for(let u of p.fields)w(u.type);for(let p of l.enums)for(let u of p.variants)for(let L of u.fields)w(L);for(let p of l.functions){w(p.returnType);for(let u of p.params)w(u.type);if(p.captures)for(let u of p.captures)w(u.type);et(p.body)}let U=[],Y=new Map,R=(p,u)=>{let L=`${p.join(",")}=>${u.join(",")}`,T=Y.get(L);if(T!==void 0)return T;let k=U.length;return U.push({params:p,results:u}),Y.set(L,k),k},pt=[],fe=new Map,me=new Map,nt=(p,u,L)=>{let T=R(u,L);me.set(p,pt.length),pt.push({mod:"env",name:p,typeIdx:T})};for(let p of["Int","Float","Bool","String"]){if(!t.has(p))continue;let u=In[p];nt(u.name,u.params,u.results),fe.set(p,u.name)}n&&nt("str_f64",[rt],[m]),s&&nt("parse_i64",[m],[E]),r&&nt("parse_f64",[m],[rt]),e&&nt("parse_i64_ok",[m],[m]),i&&nt("parse_f64_ok",[m],[m]),a&&nt("panic",[m],[]),o&&nt("assert_fail",[m,E],[]);for(let p of c){let u=oe[p];nt(p,u.params,u.results)}let un=new Set(se);for(let p of Je){if(!h.has(p)||un.has(p))continue;let u=ct[p],L=C=>C==="String"||C==="Bool"?m:C==="Node"||C==="Int"?E:0,T=u.params.map(L),k=u.ret==="Unit"?[]:[L(u.ret)];nt(Et(p),T,k)}if(h.has("on_closure")){let p=oe.web_on_closure;nt("web_on_closure",p.params,p.results)}for(let p of se){if(!h.has(p))continue;let u=oe[Et(p)];nt(Et(p),u.params,u.results)}let ge=pt.length,xe={alloc:R([m],[m]),free_raw:R([m],[]),retain:R([m],[m]),drop_string:R([m],[]),memcpy:R([m,m,m],[]),concat:R([m,m],[m]),eq:R([m,m],[m]),from_i64:R([E],[m]),from_bool:R([m],[m]),list_new:R([],[m]),list_push:R([m,E],[]),list_len:R([m],[E]),list_at:R([m,E],[m]),list_pop:R([m],[E]),list_insert:R([m,E,E],[]),list_remove:R([m,E],[E]),drop_closure:R([m],[])},G={};Dt.forEach((p,u)=>{G[p]=ge+u});let Nt=[...S].filter(p=>p!=="String"&&!ut(p)).sort(),ye=ge+Dt.length,zt=new Map;zt.set("String",G.drop_string),Nt.forEach((p,u)=>zt.set(p,ye+u));let Ot=p=>{if(ut(p))return G.drop_closure;let u=zt.get(p);if(u===void 0)throw new Error(`internal error: no drop function for ${p}`);return u},Pt=[...l.structs.map(p=>p.name),...l.enums.map(p=>p.name)],be=ye+Nt.length,ke=new Map;Pt.forEach((p,u)=>ke.set(p,be+u));let Gt=p=>{let u=ke.get(p);if(u===void 0)throw new Error(`internal error: no clone function for ${p}`);return u},dn=Nt.length+Pt.length,we=be+Pt.length,ve=new Map,Bt=new Map;for(let p=0;p<l.functions.length;p++){let u=l.functions[p],L=[];(u.captures?.length??0)>0&&L.push(m);for(let k of u.params){let C=It(k.type,l);if(C===null)throw new Error(`internal error: bad parameter type in ${u.name}`);L.push(C)}let T=It(u.returnType,l);ve.set(u.name,R(L,T===null?[]:[T])),Bt.set(u.name,we+p)}let jt=[],Te=new Map,_e=new Map,ht=[],yt=we+l.functions.length,fn=R([m],[]);for(let p of D.values()){let u=`fn(${p.params.map(ee=>ee.type).join(",")})->${p.returnType}`,L=[m];for(let ee of p.params){let Fe=It(ee.type,l);if(Fe===null)throw new Error(`internal error: bad closure parameter type in ${p.name}`);L.push(Fe)}let T=It(p.returnType,l);_e.set(u,R(L,T===null?[]:[T]));let k=null,C=null;(p.captures?.length??0)===0&&(k=yt++,C=R(L,T===null?[]:[T]));let M=yt++,X=(p.captures?.length??0)>0?Bt.get(p.name):k,wt=ht.length;ht.push(X);let te=ht.length;ht.push(M),Te.set(p.name,{call:wt,drop:te}),jt.push({target:p,wrapperIdx:k,dropIdx:M,wrapperTypeIdx:C,fnType:u})}let mn=h.has("on_closure"),dt=h.has("fetch"),bt=mn||dt||h.has("set_timeout")||h.has("set_interval"),Xt=-1,Zt=-1,Ee=null,Ie=null;bt&&(Xt=R([m],[]),Zt=R([m,E],[]),Ee=yt++,Ie=yt++);let Yt=-1,Qt=-1,Le=null,Se=null;dt&&(Yt=R([m,E,m],[]),Qt=R([m,m],[]),Le=yt++,Se=yt++);let $e=g+7&-8,gn=Math.max(1,Math.ceil(($e+4096)/65536)),at=[];{let p=new q;p.uleb(U.length);for(let u of U){p.byte(96),p.uleb(u.params.length);for(let L of u.params)p.byte(L);p.uleb(u.results.length);for(let L of u.results)p.byte(L)}at.push({id:1,data:p.bytes})}if(pt.length>0){let p=new q;p.uleb(pt.length);for(let u of pt)p.str(u.mod),p.str(u.name),p.byte(0),p.uleb(u.typeIdx);at.push({id:2,data:p.bytes})}{let p=new q,u=jt.reduce((k,C)=>k+(C.wrapperIdx!==null?1:0)+1,0);p.uleb(Dt.length+dn+l.functions.length+u+(bt?2:0)+(dt?2:0));for(let k of Dt)p.uleb(xe[k]);let L=R([m],[]);for(let k=0;k<Nt.length;k++)p.uleb(L);let T=R([m],[m]);for(let k=0;k<Pt.length;k++)p.uleb(T);for(let k of l.functions)p.uleb(ve.get(k.name));for(let k of jt)k.wrapperIdx!==null&&p.uleb(k.wrapperTypeIdx),p.uleb(L);bt&&(p.uleb(Xt),p.uleb(Zt)),dt&&(p.uleb(Yt),p.uleb(Qt)),at.push({id:3,data:p.bytes})}{let p=new q;p.uleb(1),p.byte(112),p.byte(0),p.uleb(ht.length),at.push({id:4,data:p.bytes})}{let p=new q;p.uleb(1),p.byte(0),p.uleb(gn),at.push({id:5,data:p.bytes})}{let p=new q;p.uleb(2),p.byte(m),p.byte(1),p.byte(65),p.sleb(BigInt($e),32),p.byte(11),p.byte(m),p.byte(1),p.byte(65),p.sleb(0n,32),p.byte(11),at.push({id:6,data:p.bytes})}{let p=l.functions.filter(L=>!L.name.includes("$")&&!L.name.startsWith("__mod")),u=new q;u.uleb(p.length+2+(bt?3:0)+(dt?2:0));for(let L of p)u.str(L.name),u.byte(0),u.uleb(Bt.get(L.name));u.str("memory"),u.byte(2),u.uleb(0),u.str("__vel_alloc"),u.byte(0),u.uleb(G.alloc),bt&&(u.str("__vel_drop_closure"),u.byte(0),u.uleb(G.drop_closure),u.str("__vel_call_closure0"),u.byte(0),u.uleb(Ee),u.str("__vel_call_closure1"),u.byte(0),u.uleb(Ie)),dt&&(u.str("__vel_call_closure2is"),u.byte(0),u.uleb(Le),u.str("__vel_call_closure1s"),u.byte(0),u.uleb(Se)),at.push({id:7,data:u.bytes})}if(ht.length>0){let p=new q;p.uleb(1),p.uleb(0),p.byte(65),p.sleb(0n,32),p.byte(11),p.uleb(ht.length);for(let u of ht)p.uleb(u);at.push({id:9,data:p.bytes})}let Jt=[];for(let p of Nt){let u=new V;if(Ye(u),gt(p,l))Lt(l,p).fields.forEach((M,X)=>{mt(M.type,l)&&(u.lget(0),u.load32(X*H),u.call(Ot(M.type)))}),u.lget(0),u.call(G.free_raw);else if(xt(p,l)){let C=Wt(l,p);u.lget(0),u.load32(0),u.lset(2),C.variants.forEach((M,X)=>{M.fields.length!==0&&(u.lget(2),u.i32(X),u.op(70),u.ifVoid(),M.fields.forEach((wt,te)=>{mt(wt,l)&&(u.lget(0),u.load32(H*(1+te)),u.call(Ot(wt)))}),u.end())}),u.lget(0),u.call(G.free_raw)}else{let C=z(p);u.lget(0),u.load64(0),u.lset(2),u.lget(0),u.load32(16),u.lset(3),mt(C,l)&&(u.i64(0n),u.lset(4),u.blockVoid(),u.loopVoid(),u.lget(4),u.lget(2),u.op(89),u.brIf(1),u.lget(3),u.lget(4),u.i64(8n),u.op(126),u.op(167),u.op(106),u.load32(0),u.call(Ot(C)),u.lget(4),u.i64(1n),u.op(124),u.lset(4),u.br(0),u.end(),u.end()),u.lget(3),u.ifVoid(),u.lget(3),u.call(G.free_raw),u.end(),u.lget(0),u.call(G.free_raw)}let L=xt(p,l),T=!gt(p,l)&&!xt(p,l),k=[m];L&&k.push(m),T&&k.push(E,m,E),Jt.push(A(k,u))}for(let p of Pt){let u=new V;if(gt(p,l)){let L=Lt(l,p);u.i32(Xe(l,p)),u.call(G.alloc),u.lset(1),L.fields.forEach((T,k)=>{Ge(u,l,T.type,0,1,k*H,Gt,G.retain)}),u.lget(1),Jt.push(A([m],u))}else{let L=Wt(l,p);u.i32(le(l,p)),u.call(G.alloc),u.lset(1),u.lget(1),u.lget(0),u.load32(0),u.store32(0),u.lget(0),u.load32(0),u.lset(2),L.variants.forEach((T,k)=>{T.fields.length!==0&&(u.lget(2),u.i32(k),u.op(70),u.ifVoid(),T.fields.forEach((C,M)=>{Ge(u,l,C,0,1,H*(1+M),Gt,G.retain)}),u.end())}),u.lget(1),Jt.push(A([m,m],u))}}{let p=new q,u=[];u.push(...Ln(G,_,$,xe.free_raw)),u.push(...Jt);let L={mod:l,fnIndex:T=>{let k=Bt.get(T);if(k===void 0)throw new Error(`internal error: unknown function ${T}`);return k},importIndex:T=>{let k=me.get(T);if(k===void 0)throw new Error(`internal error: missing import ${T}`);return k},helperIndex:T=>G[T],dropIndex:Ot,cloneIndex:Gt,literalPtr:T=>{let k=f.get(T);if(k===void 0)throw new Error("internal error: missing string literal");return k},importNames:fe,fnTypeIndex:T=>{let k=_e.get(T);if(k===void 0)throw new Error(`internal error: no closure type for ${T}`);return k},closureInfo:T=>{let k=Te.get(T);if(!k)throw new Error(`internal error: no closure entry for ${T}`);return k}};for(let T of l.functions){let k=new pe(T,L);k.block(T.body),u.push(k.finish())}for(let T of jt){if(T.wrapperIdx!==null){let M=new V;for(let X=0;X<T.target.params.length;X++)M.lget(1+X);M.call(Bt.get(T.target.name)),u.push(A([],M))}let k=new V,C=T.target.captures??[];for(let M=0;M<C.length;M++){let X=C[M];mt(X.type,l)&&(k.lget(0),k.load32(H*(2+M)),k.call(Ot(X.type)))}u.push(A([],k))}if(bt){let T=new V;T.lget(0),T.lget(0),T.load32(0),T.op(17),T.uleb(Xt),T.uleb(0),u.push(A([],T));let k=new V;k.lget(0),k.lget(1),k.lget(0),k.load32(0),k.op(17),k.uleb(Zt),k.uleb(0),u.push(A([],k))}if(dt){let T=new V;T.lget(0),T.lget(1),T.lget(2),T.lget(0),T.load32(0),T.op(17),T.uleb(Yt),T.uleb(0),T.lget(2),T.call(G.drop_string),u.push(A([],T));let k=new V;k.lget(0),k.lget(1),k.lget(0),k.load32(0),k.op(17),k.uleb(Qt),k.uleb(0),k.lget(1),k.call(G.drop_string),u.push(A([],k))}p.vec(u),at.push({id:10,data:p.bytes})}{let p=new q;p.uleb(x.length);for(let u of x)p.byte(0),p.byte(65),p.sleb(BigInt(u.ptr),32),p.byte(11),p.vec(u.bytes.map(L=>[L]));at.push({id:11,data:p.bytes})}let kt=new q;kt.raw([0,97,115,109]),kt.raw([1,0,0,0]);for(let p of at)kt.byte(p.id),kt.uleb(p.data.length),kt.raw(p.data);return new Uint8Array(kt.bytes)}var Fn=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","parse_int_or","parse_float_or","panic","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),he=class{constructor(t){I(this,"res");I(this,"functions",[]);I(this,"instances",new Set);I(this,"extraEnums",[]);I(this,"enumNames",new Map);I(this,"enumShapes",new Map);I(this,"freshBind",0);this.res=t}irTypeFrom(t){let n=st(t);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":return n.name;case"Enum":return this.enumIrName(n);case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${b(n)} to IR`)}}irType(t,n){if(!t)throw new Error("internal error: missing type for expression");return this.irTypeFrom(Q(t,n))}typeKey(t){return b(st(t))}mangleType(t){let n=st(t);return n.kind==="List"?`List_${this.mangleType(n.elem)}`:n.kind==="Enum"&&n.args.length>0?`${n.name}_${n.args.map(s=>this.mangleType(s)).join("_")}`:n.kind==="Enum"||n.kind==="Struct"?n.name.replace(/[^A-Za-z0-9]/g,"_"):n.kind==="Fn"?`Fn_${n.params.map(s=>this.mangleType(s)).join("_")}_${this.mangleType(n.ret)}`:b(n).replace(/[^A-Za-z0-9]/g,"_")}enumIrName(t){if(t.args.length===0)return t.name;let n=this.typeKey(t),s=this.enumNames.get(n);if(s)return s;let r=`${t.name}__${t.args.map(o=>this.mangleType(o)).join("__")}`;this.enumNames.set(n,r);let e=this.res.enums.get(t.name);if(!e||!e.typeParams)throw new Error(`internal error: cannot specialize enum ${t.name}`);let i=new Map;e.typeParams.forEach((o,c)=>i.set(o,t.args[c]??K()));let a=e.variants.map(o=>({name:o.name,fields:o.fields.map(c=>Q(c,i))}));return this.enumShapes.set(r,{base:t.name,variants:a}),this.extraEnums.push({name:r,variants:a.map(o=>({name:o.name,fields:o.fields.map(c=>this.irTypeFrom(c))}))}),r}enumShape(t){let n=this.enumShapes.get(t);if(n)return n;let s=this.res.enums.get(t);if(!s)throw new Error(`internal error: unknown enum ${t}`);return{base:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields}))}}matchPattern(t,n,s){let r=v(t),e=st(n);if(r.kind==="Param"){s.set(r.name,e);return}if(r.kind==="List"&&e.kind==="List"&&this.matchPattern(r.elem,e.elem,s),r.kind==="Fn"&&e.kind==="Fn"){for(let i=0;i<r.params.length&&i<e.params.length;i++)this.matchPattern(r.params[i],e.params[i],s);this.matchPattern(r.ret,e.ret,s)}}build(){let t=[];for(let s of this.res.structs.values())t.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let n=[];for(let s of this.res.enums.values())s.typeParams&&s.typeParams.length>0||n.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(e=>this.irTypeFrom(e))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return{functions:this.functions,structs:t,enums:[...n,...this.extraEnums]}}buildFunction(t,n,s){let r=t.params.map((o,c)=>({name:t.paramNames[c],type:this.irType(o,s)})),e=this.irType(t.returnType,s),i=this.block(t.decl.body,s),a={name:n,params:r,returnType:e,body:i,pos:t.decl.name.pos};return t.captures.length>0&&(a.captures=t.captures.map(o=>({name:o.name,type:this.irType(o.type,s)}))),a}instantiate(t,n,s){let r=`${t.name}$${n.map(a=>this.typeKey(a)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let e=new Map;t.typeParams.forEach((a,o)=>e.set(a,st(n[o])));let i={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:t.decl.name.pos};return this.functions.push(i),Object.assign(i,this.buildFunction(t,r,e)),r}block(t,n){return{stmts:t.stmts.filter(s=>s.kind!=="nested_fn").map(s=>this.stmt(s,n))}}ifStmt(t,n){let s=null;return t.else&&("stmts"in t.else?s=this.block(t.else,n):s={stmts:[this.ifStmt(t.else,n)]}),{kind:"if",cond:this.expr(t.cond,n),then:this.block(t.then,n),else:s,pos:t.pos}}stmt(t,n){switch(t.kind){case"let":case"var":{let s=this.expr(t.init,n);return{kind:"let",name:t.name.name,mutable:t.kind==="var",type:P(s),init:s,pos:t.name.pos}}case"assign":{let s=this.expr(t.value,n),r=t.target;if(r.kind==="field"){let e=this.expr(r,n);return{kind:"field_assign",target:e,field:r.field.name,fieldType:P(e),value:s,pos:t.pos}}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");return{kind:"assign",name:r.name,type:P(s),value:s,pos:t.pos}}case"if":return this.ifStmt(t,n);case"while":return{kind:"while",cond:this.expr(t.cond,n),body:this.block(t.body,n),pos:t.pos};case"for":{let s=this.expr(t.iterable,n),r=z(P(s));if(r===null)throw new Error("internal error: for loop over a non-list");return{kind:"for",varName:t.name.name,varType:r,iterable:s,body:this.block(t.body,n),pos:t.pos}}case"return":{if(!t.value)return{kind:"return",value:null,valueType:"Unit",pos:t.pos};let s=this.expr(t.value,n);return{kind:"return",value:s,valueType:P(s),pos:t.pos}}case"break":return{kind:"break",pos:t.pos};case"continue":return{kind:"continue",pos:t.pos};case"expr_stmt":return{kind:"expr",expr:this.expr(t.expr,n),pos:t.pos};case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(t,n){return this.irType(this.res.exprTypes.get(t),n)}instantiateCall(t,n,s){let r=this.res.callTargets.get(t),e=new Map;for(let a=0;a<r.params.length;a++){let o=Q(this.res.exprTypes.get(t.args[a]),s);this.matchPattern(r.params[a],o,e)}let i=r.typeParams.map(a=>{let o=e.get(a);if(!o)throw new Error(`internal error: cannot infer type parameter ${a} of ${r.name}`);return st(o)});return this.instantiate(r,i,t.pos)}makeClosure(t,n,s,r){let e=t.captures.map(i=>{let a=this.irType(i.type,r);return{name:i.name,type:a,value:{kind:"var",name:i.name,type:a,pos:s}}});return{kind:"closure",fnName:t.name,fnType:n,captures:e,type:n,pos:s}}concatExpr(t,n,s){return{kind:"binary",op:"+",left:t,right:n,type:"String",operandType:"String",pos:s}}unwrapExpr(t,n,s){let r=this.expr(t.base,s),e=this.exprType(t,s),i=t.method.name,a=` at ${t.method.pos.file}:${t.method.pos.line}`,o=n.name==="Option",c=`__unwrap_${this.freshBind++}`,h={kind:"var",name:c,type:e,pos:t.pos},f;if(i==="unwrap")if(o)f={kind:"string",value:`called unwrap on Option::None${a}`,pos:t.pos};else if(this.irTypeFrom(n.args[1]??K())==="String"){let S={kind:"var",name:c,type:"String",pos:t.pos};f=this.concatExpr(this.concatExpr({kind:"string",value:"called unwrap on Result::Err: ",pos:t.pos},S,t.pos),{kind:"string",value:a,pos:t.pos},t.pos)}else f={kind:"string",value:`called unwrap on Result::Err${a}`,pos:t.pos};else{let $=this.expr(t.args[0],s);if(o)f=this.concatExpr($,{kind:"string",value:a,pos:t.pos},t.pos);else if(this.irTypeFrom(n.args[1]??K())==="String"){let O={kind:"var",name:c,type:"String",pos:t.pos},w=this.concatExpr($,{kind:"string",value:": ",pos:t.pos},t.pos);f=this.concatExpr(this.concatExpr(w,O,t.pos),{kind:"string",value:a,pos:t.pos},t.pos)}else f=this.concatExpr($,{kind:"string",value:a,pos:t.pos},t.pos)}let x={kind:"builtin",name:"panic",args:[f],argTypes:["String"],type:e,pos:t.method.pos},g=o?"Some":"Ok",y=o?"None":"Err",_=o?"String":this.irTypeFrom(n.args[1]??K());return{kind:"match",scrutinee:r,scrutineeType:P(r),arms:[{variant:g,variantIndex:0,bindings:[{name:c,type:e}],body:h},{variant:y,variantIndex:1,bindings:o?[]:[{name:c,type:_}],body:x}],type:e,pos:t.pos}}expr(t,n){switch(t.kind){case"int":return this.res.floatLits.has(t)?{kind:"float",value:Number(t.value),pos:t.pos}:{kind:"int",value:t.value,pos:t.pos};case"float":return{kind:"float",value:t.value,pos:t.pos};case"bool":return{kind:"bool",value:t.value,pos:t.pos};case"string":return{kind:"string",value:t.value,pos:t.pos};case"ident":{let s=this.res.fnRefs.get(t);return s?this.makeClosure(s,this.exprType(t,n),t.pos,n):{kind:"var",name:t.name,type:this.exprType(t,n),pos:t.pos}}case"method_call":{let s=v(this.res.exprTypes.get(t.base));if(s.kind==="Enum"&&(s.name==="Result"||s.name==="Option"))return this.unwrapExpr(t,s,n);let r=this.res.methodCalls.get(t),e=this.expr(t.base,n),i=t.args.map(a=>this.expr(a,n));return{kind:"call",name:r.name,args:[e,...i],type:this.exprType(t,n),pos:t.pos}}case"call":{if(t.callee==="print"){let c=this.expr(t.args[0],n);return{kind:"print",arg:c,argType:P(c),pos:t.pos}}if(t.callee==="push"){let c=this.expr(t.args[0],n),h=this.expr(t.args[1],n),f=z(P(c));if(f===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:c,value:h,elemType:f,pos:t.pos}}if(Fn.has(t.callee)){let c=t.args.map(h=>this.expr(h,n));return{kind:"builtin",name:t.callee==="to_string"?"str":t.callee,args:c,argTypes:c.map(h=>P(h)),type:this.exprType(t,n),pos:t.pos}}if(t.callee==="map"||t.callee==="filter"){let c=this.expr(t.args[0],n),h=this.expr(t.args[1],n),f=P(h),x=z(P(c));if(x===null)throw new Error("internal error: map/filter over a non-list");let g=this.exprType(t,n);if(t.callee==="map"){let y=Mt(f).ret;return{kind:"map",list:c,fn:h,fnType:f,elemType:x,outType:y,type:g,pos:t.pos}}return{kind:"filter",list:c,fn:h,fnType:f,elemType:x,type:g,pos:t.pos}}if(t.callee==="fold"){let c=this.expr(t.args[0],n),h=this.expr(t.args[1],n),f=this.expr(t.args[2],n),x=P(f),g=z(P(c));if(g===null)throw new Error("internal error: fold over a non-list");let y=P(h);return{kind:"fold",list:c,init:h,fn:f,fnType:x,elemType:g,accType:y,type:this.exprType(t,n),pos:t.pos}}let s=t.args.map(c=>this.expr(c,n)),r=this.res.webCalls.get(t);if(r!==void 0)return{kind:"web",op:r,args:s,type:this.exprType(t,n),pos:t.pos};let e=this.res.ioCalls.get(t);if(e!==void 0)return{kind:"io",op:e,args:s,type:this.exprType(t,n),pos:t.pos};let i=this.res.valueCalls.get(t);if(i!==void 0){let c=this.irType(i,n);return{kind:"call_fn",callee:{kind:"var",name:t.callee,type:c,pos:t.calleePos},fnType:c,args:s,type:this.exprType(t,n),pos:t.pos}}let a=this.res.callTargets.get(t);if(a.captures.length>0){let c=this.irType({kind:"Fn",params:a.params,ret:a.returnType},n);return{kind:"call_fn",callee:this.makeClosure(a,c,t.calleePos,n),fnType:c,args:s,type:this.exprType(t,n),pos:t.pos}}return{kind:"call",name:a.typeParams.length>0?this.instantiateCall(t,s,n):a.name,args:s,type:this.exprType(t,n),pos:t.pos}}case"unary":{let s=this.expr(t.operand,n);return{kind:"unary",op:t.op,operand:s,type:this.exprType(t,n),operandType:P(s),pos:t.pos}}case"binary":{let s=this.expr(t.left,n),r=this.expr(t.right,n),e=this.res.tensorBinary.get(t);if(e!==void 0){let i=e==="scale_rev";return{kind:"call",name:Tt+(i?"scale":e),args:i?[r,s]:[s,r],type:this.exprType(t,n),pos:t.pos}}return{kind:"binary",op:t.op,left:s,right:r,type:this.exprType(t,n),operandType:P(s),pos:t.pos}}case"struct_lit":{let s=this.res.structs.get(t.structName),r=t.fields.map(e=>{let i=s.fields.find(a=>a.name===e.name.name);return{name:e.name.name,type:this.irType(i.type,n),value:this.expr(e.value,n)}});return{kind:"struct_lit",name:t.structName,fields:r,type:t.structName,pos:t.pos}}case"field":return{kind:"field",base:this.expr(t.base,n),field:t.field.name,type:this.exprType(t,n),pos:t.pos};case"variant":{let s=this.exprType(t,n),e=this.enumShape(s).variants.findIndex(a=>a.name===t.variant.name),i=t.args.map(a=>this.expr(a,n));return{kind:"variant",enumName:s,variant:t.variant.name,variantIndex:e,args:i,type:s,pos:t.pos}}case"match":{let s=this.expr(t.scrutinee,n),r=P(s),e=this.enumShape(r),i=t.arms.map(a=>{let o=e.variants.findIndex(f=>f.name===a.pattern.variant.name),c=e.variants[o],h=a.pattern.bindings.map((f,x)=>({name:f.name,type:this.irType(c.fields[x],n)}));return{variant:c.name,variantIndex:o,bindings:h,body:this.expr(a.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:i,type:this.exprType(t,n),pos:t.pos}}case"try":{let s=this.expr(t.expr,n),r=P(s),e=v(this.res.exprTypes.get(t.expr));if(e.kind!=="Enum"||e.name!=="Result"&&e.name!=="Option")throw new Error("internal error: try on a non-result value");return{kind:"try",expr:s,enumName:r,enumKind:e.name==="Result"?"result":"option",type:this.exprType(t,n),pos:t.pos}}case"list":{let s=this.exprType(t,n),r=z(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:t.elems.map(e=>this.expr(e,n)),elemType:r,type:s,pos:t.pos}}case"index":{let s=this.expr(t.base,n),r=this.expr(t.index,n),e=P(s),i=z(e);if(i===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:e,elemType:i,type:this.exprType(t,n),pos:t.pos}}case"if_expr":{let s=this.expr(t.cond,n),r=this.expr(t.thenExpr,n),e=this.expr(t.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:e,type:this.exprType(t,n),pos:t.pos}}case"interp":{let s=[];for(let e of t.parts)if(typeof e=="string")s.push({kind:"string",value:e,pos:t.pos});else{let i=this.expr(e,n);P(i)==="String"?s.push(i):s.push({kind:"builtin",name:"str",args:[i],argTypes:[P(i)],type:"String",pos:e.pos})}if(s.length===0)return{kind:"string",value:"",pos:t.pos};let r=s[0];for(let e=1;e<s.length;e++){let i=s[e];r={kind:"binary",op:"+",left:r,right:i,type:"String",operandType:"String",pos:t.pos}}return r}}}};function tn(l){return new he(l).build()}function qt(l){return!1}function en(l){throw new Error("file imports are not available in the browser playground")}function St(...l){let t="";for(let s of l)s&&(s.startsWith("/")?t=s:t=t===""?s:`${t.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of t.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(t.startsWith("/")?"/":"")+n.join("/")}function $t(l){let t=l.lastIndexOf("/");return t<0?".":t===0?"/":l.slice(0,t)}function Ft(l){let t=l.lastIndexOf("/");return t<0?l:l.slice(t+1)}function nn(l){return String(l).replace(/^file:\/\//,"")}var Nn={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function On(l){return Nn[l]}function sn(l,t){let n=[],s=t.length,r=0,e=1,i=1,a=()=>({file:l,line:e,col:i,offset:r}),o=()=>{let h=t[r];return r+=1,h===`
`?(e+=1,i=1):i+=1,h},c=(h,f,x,g,y)=>{let _={kind:h,text:t.slice(g,r),line:f,col:x,offset:g,endOffset:r,endCol:i};y!==void 0&&(_.str=y),n.push(_)};for(;r<s;){let h=t[r];if(h===" "||h==="	"||h==="\r"){o();continue}if(h===`
`){let y=e,_=i,$=r;o(),c("newline",y,_,$);continue}if(h==="/"&&t[r+1]==="/"){for(;r<s&&t[r]!==`
`;)o();continue}if(h==="/"&&t[r+1]==="*"){let y=a();o(),o();let _=!1;for(;r<s;){if(t[r]==="*"&&t[r+1]==="/"){o(),o(),_=!0;break}o()}if(!_)throw d("E0104","unterminated block comment",y,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(h)){let y=e,_=i,$=r;for(;r<s&&/[A-Za-z0-9_]/.test(t[r]);)o();let S=t.slice($,r),O=On(S);c(O??"ident",y,_,$);continue}if(/[0-9]/.test(h)){let y=e,_=i,$=r,S=!1,O=()=>{for(;r<s&&/[0-9_]/.test(t[r]);)o()};if(O(),t[r]==="."&&/[0-9]/.test(t[r+1]??"")&&(S=!0,o(),O()),t[r]==="e"||t[r]==="E"){let D=t[r+1]??"",F=t[r+2]??"";(/[0-9]/.test(D)||(D==="+"||D==="-")&&/[0-9]/.test(F))&&(S=!0,o(),(t[r]==="+"||t[r]==="-")&&o(),O())}if(r<s&&/[A-Za-z_]/.test(t[r]))throw d("E0105","invalid number literal",{file:l,line:y,col:_,offset:$},r-$,"numbers cannot contain letters; use `_` to separate digits");let w=t.slice($,r);if(/__|^_|_$|_\.|\._/.test(w))throw d("E0105","invalid number literal",{file:l,line:y,col:_,offset:$},w.length,"`_` can only separate digits");c(S?"float":"int",y,_,$);continue}if(h==='"'){let y=e,_=i,$=r;o();let S="",O=!1;for(;r<s;){let w=t[r];if(w==='"'){o(),O=!0;break}if(w===`
`)break;if(w==="\\"){let D=e,F=i,et=r;if(o(),r>=s)break;let U=o();switch(U){case"{":S+="\uE001";break;case"}":S+="\uE002";break;case"n":S+=`
`;break;case"t":S+="	";break;case"r":S+="\r";break;case"\\":S+="\\";break;case'"':S+='"';break;case"0":S+="\0";break;default:throw d("E0103",`invalid escape sequence \`\\${U}\``,{file:l,line:D,col:F,offset:et},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}S+=o()}if(!O)throw d("E0102","unterminated string literal",{file:l,line:y,col:_,offset:$},1,'add a closing `"` on the same line');c("string",y,_,$,S);continue}let f=t.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(f)){let y=e,_=i,$=r;o(),o(),c(f,y,_,$);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#","?"].includes(h)){let y=e,_=i,$=r;o(),c(h,y,_,$);continue}throw d("E0101",`unexpected character \`${h}\``,a(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:e,col:i,offset:r,endOffset:r,endCol:i}),n}var rn=["pub"],an={Ok:"Result",Err:"Result",Some:"Option",None:"Option"};function it(l,t){return l==="eof"?"end of file":l==="newline"?"end of line":l==="string"?"a string":l==="ident"?`\`${t}\``:`\`${t}\``}var Kt=class{constructor(t,n){I(this,"tokens");I(this,"i",0);I(this,"file");I(this,"noStructLit",!1);this.file=t,this.tokens=sn(t,n)}peek(t=0){return this.tokens[Math.min(this.i+t,this.tokens.length-1)]}advance(){let t=this.peek();return t.kind!=="eof"&&(this.i+=1),t}check(t){return this.peek().kind===t}match(t){return this.check(t)?this.advance():null}posOf(t){return{file:this.file,line:t.line,col:t.col,offset:t.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(t,n,s){let r=this.peek();if(r.kind===t)return this.advance();throw d("E0201",`expected ${n}, found ${it(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(t){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw rn.includes(n.kind)||n.kind==="match"?d("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):d("E0201",`expected ${t}, found ${it(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let t=[],n=[];for(this.skipSeparators();this.check("import");){if(t.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw d("E0202",`expected a newline after the import, found ${it(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let i=this.advance();r=this.posOf(i),this.expect("[","`[` after `#`");let a=this.peek();if(a.kind!=="ident"||a.text!=="test")throw d("E0202",`unknown attribute \`${a.text}\``,this.posOf(a),Math.max(1,a.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let e=this.peek();if(e.kind==="fn"){let i=this.parseFn();s&&(i.test=!0),n.push(i)}else if(e.kind==="struct"){if(s)throw d("E0202","`#[test]` can only mark a function",r??this.posOf(e),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(e.kind==="enum"){if(s)throw d("E0202","`#[test]` can only mark a function",r??this.posOf(e),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?d("E0202","`#[test]` can only mark a function",r??this.posOf(e),4,"put `#[test]` above a top-level `fn`"):e.kind==="import"?d("E0203","imports must come before other items",this.posOf(e),e.text.length,"move all `import` lines to the top of the file"):e.kind==="as"?d("E0203","`as` is only used in `import name as alias`",this.posOf(e),e.text.length):rn.includes(e.kind)?d("E0203",`\`${e.text}\` declarations are planned and not supported yet`,this.posOf(e),e.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):d("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(e),Math.max(1,e.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let i=this.peek();throw d("E0202",`expected a newline after the declaration, found ${it(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}this.skipSeparators()}return{imports:t,items:n}}parseImport(){let t=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let e=this.check("::")?"::":"/";this.advance();let i=this.expectIdent("a module name part after `::`");s+=e+i.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let r=null;return this.check("as")&&(this.advance(),r=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:r,pos:this.posOf(t)}}parseStruct(){let t=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw d("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let e=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let i=this.parseType();if(s.push({name:e,type:i,pos:e.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw d("E0202",`expected \`,\` or a newline after the field, found ${it(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:r.offset}}parseEnum(){let t=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw d("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let e=this.expectIdent("a variant name"),i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:e,fields:i,pos:e.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw d("E0202",`expected \`,\` or a newline after the variant, found ${it(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:r.offset}}parseFn(){let t=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let o=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let c=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:o,type:c,pos:o.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let e=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let o=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let c=this.parseType();if(e.push({name:o,type:c,pos:o.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let i=null;this.match("->")&&(this.skipNewlines(),i=this.parseType()),this.skipNewlines();let a=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:r,params:e,returnType:i,body:a,pos:this.posOf(t),endCol:a.endCol}}parseType(){let t=this.peek();if(t.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let e=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let i=this.parseType();return{name:"fn",args:e,fnReturn:i,pos:this.posOf(t),endCol:t.endCol}}if(t.kind!=="ident")throw d("E0201",`expected a type, found ${it(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[t.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(t),endCol:t.endCol}}parseBlock(){let t=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw d("E0202","unexpected end of file: this block is not closed",this.posOf(t),1,"add a `}` to close the block");let r=this.parseStmt();if(n.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let e=this.peek();throw d("E0202",`expected a newline or \`;\` after the statement, found ${it(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(t),endCol:t.endCol,endOffset:s.offset}}parseStmt(){let t=this.peek();switch(t.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(t),endCol:t.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(t)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(t)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw d("E0203",`\`${t.text}\` is reserved for a planned feature and not supported yet`,this.posOf(t),t.text.length,"see docs/spec/02-syntax.md");case"import":throw d("E0203","`import` is only allowed at the top of a file",this.posOf(t),t.text.length,"move the import to the top of the file");default:break}if(t.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(t)}}if(t.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let r=this.advance(),e={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let i={kind:"field",base:s,field:e,pos:this.posOf(t)},a=this.parseExpr();return{kind:"assign",target:i,value:a,pos:this.posOf(t)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let t=this.expect("for","`for`"),n=this.expectIdent("a loop variable name");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let e=this.parseBlock();return{kind:"for",name:n,iterable:r,body:e,pos:this.posOf(t),endCol:t.endCol}}parseLet(){let t=this.advance(),n=this.expectIdent("a variable name"),s=null;this.match(":")&&(this.skipNewlines(),s=this.parseType()),this.expect("=",`\`=\` and a value after \`${t.text} ${n.name}\``,`write \`${t.text} ${n.name} = <value>\``);let r=this.parseExpr();return{kind:t.kind==="var"?"var":"let",name:n,type:s,init:r,pos:this.posOf(t)}}parseCond(){let t=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=t}}parseIf(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,e=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=e,{kind:"if",cond:n,then:s,else:r,pos:this.posOf(t),endCol:s.endCol}}parseWhile(){let t=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(t),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let t=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();t=this.binary("||",t,s,n)}return t}parseAnd(){let t=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();t=this.binary("&&",t,s,n)}return t}parseEquality(){let t=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();t=this.binary(n.text,t,s,n)}return t}parseComparison(){let t=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();t=this.binary(n.text,t,s,n)}return t}parseAdditive(){let t=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();t=this.binary(n.text,t,s,n)}return t}parseMultiplicative(){let t=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();t=this.binary(n.text,t,s,n)}return t}binary(t,n,s,r){return{kind:"binary",op:t,left:n,right:s,pos:n.pos,opPos:this.posOf(r)}}parseUnary(){let t=this.peek();if(t.kind==="-"||t.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:t.kind,operand:n,pos:this.posOf(t)}}return this.parsePostfix()}parsePostfix(){let t=this.parsePrimary();for(;;){if(this.check("(")){if(this.advance(),t.kind!=="ident")throw d("E0202","only named functions can be called in v0.1",t.pos,1,"call a function by its name, for example `f(x)`");let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list");let r=t.kind==="ident"?an[t.name]:void 0;r?t={kind:"variant",enumName:r,enumPos:t.pos,variant:{name:t.name,pos:t.pos,endCol:t.endCol},args:n,pos:t.pos}:t={kind:"call",callee:t.name,args:n,pos:t.pos,calleePos:t.pos,calleeEndCol:t.endCol};continue}if(this.check(".")){this.advance();let n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),t={kind:"method_call",base:t,method:n,args:s,pos:t.pos};continue}t={kind:"field",base:t,field:n,pos:t.pos};continue}if(this.check("?")){let n=this.advance();t={kind:"try",expr:t,pos:this.posOf(n)};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),t={kind:"index",base:t,index:s,pos:t.pos};continue}break}return t}parsePattern(){let t=this.expectIdent("an enum name"),n=t,s,r=an[t.name];if(this.check("::")||!r){this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`; `Ok`, `Err`, `Some` and `None` also work without `Result::` or `Option::`");let i=this.expectIdent("a variant name"),a=[t.name,i.name];for(;this.check("::");)this.advance(),i=this.expectIdent("a variant name"),a.push(i.name);n=i,s={name:a.slice(0,-1).join("::"),pos:t.pos,endCol:t.endCol}}else s={name:r,pos:t.pos,endCol:t.endCol};let e=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:s,variant:n,bindings:e,pos:s.pos}}parseMatch(){let t=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw d("E0202","unexpected end of file: the match is not closed",this.posOf(t),5,"add a `}` after the last arm");let e=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let i=this.parseExpr();if(s.push({pattern:e,body:i,pos:e.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let a=this.peek();throw d("E0202",`expected \`,\` or a newline after the match arm, found ${it(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(t),closeOffset:r.offset}}parseStructLit(t){return this.parseStructLitName(t.text,this.posOf(t),t.endCol)}parseStructLitName(t,n,s){this.expect("{","`{` to start the struct literal");let r=[],e=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let a=this.parseExpr();if(r.push({name:i,value:a}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=e}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:t,namePos:n,fields:r,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let t=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),t}parseIfExpr(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,d("E0202","an `if` expression needs an `else` branch",this.posOf(t),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let e;return this.check("if")?e=this.parseIfExpr():e=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:e,pos:this.posOf(t)}}parseIfExprBranch(){let t=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw d("E0202","an `if` expression branch needs one expression",this.posOf(t),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw d("E0202",`an \`if\` expression branch holds one expression, found ${it(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(t){let n=t.str??"",s=this.posOf(t),r=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:t.endCol};let e=[],i="",a=0,o=()=>{i.length>0&&(e.push(i),i="")};for(;a<n.length;){let c=n[a];if(c==="\uE001"){i+="{",a+=1;continue}if(c==="\uE002"){i+="}",a+=1;continue}if(c==="{"){o();let h=a;a+=1;let f=1,x=null,g=!1;for(;a<n.length&&f>0;){let $=n[a];if(x!==null)g?g=!1:$==="\\"?g=!0:$===x&&(x=null);else if($==='"'||$==="'")x=$;else if($==="{")f+=1;else if($==="}"&&(f-=1,f===0))break;a+=1}if(f!==0)throw d("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let y=n.slice(h+1,a);if(y.trim().length===0)throw d("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let _=Pn(t.line,t.col,y);e.push(_),a+=1;continue}if(c==="}"){i+="}",a+=1;continue}i+=c,a+=1}return o(),e.length===1&&typeof e[0]=="string"?{kind:"string",value:e[0],pos:s,endCol:t.endCol}:{kind:"interp",parts:e,pos:s,endCol:t.endCol}}parsePrimary(){let t=this.peek();switch(t.kind){case"int":{this.advance();let n=t.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw d("E0105",`invalid integer literal \`${t.text}\``,this.posOf(t),t.text.length)}if(s>9223372036854775807n)throw d("E0105",`integer literal \`${t.text}\` is too large for Int (64-bit)`,this.posOf(t),t.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"float":{this.advance();let n=Number(t.text.replace(/_/g,""));if(!Number.isFinite(n))throw d("E0105",`float literal \`${t.text}\` is not a finite number`,this.posOf(t),t.text.length);return{kind:"float",value:n,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:t.kind==="true",pos:this.posOf(t),endCol:t.endCol};case"string":return this.advance(),this.parseInterpolatedString(t);case"ident":{this.advance();let n=[t];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw d("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(o=>o.text),r=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),r,n[n.length-1].endCol);let i=this.check("(")?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:r,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:i,pos:r};let a=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:r,variant:{name:a.text,pos:this.posOf(a),endCol:a.endCol},args:i,pos:r}}return this.check("{")&&!this.noStructLit?this.parseStructLit(t):t.text==="None"?{kind:"variant",enumName:"Option",enumPos:this.posOf(t),variant:{name:"None",pos:this.posOf(t),endCol:t.endCol},args:[],pos:this.posOf(t)}:{kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(t)}}case"(":{this.advance();let n=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let s=this.parseExpr();return this.skipNewlines(),this.expect(")","`)` to close the expression"),s}finally{this.noStructLit=n}}default:throw d("E0202",`expected an expression, found ${it(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}}};function ce(l,t){return new Kt(l,t).parseProgram()}function Pn(l,t,n){let s=new Kt("<interpolation>",n);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let e=s.peek();throw d("E0202",`unexpected ${it(e.kind,e.text)} in an interpolated expression`,{file:"<interpolation>",line:l,col:t,offset:0},Math.max(1,e.text.length))}return r}var on=St($t(nn("file:///velith/compiler/src/modules.ts")),"../../stdlib"),ln=new Set(["tensor","nn","json"]);function Bn(l){return l.startsWith("std::")?l.slice(5):l.startsWith("std/")?l.slice(4):l}function Rn(l){let t=Math.max(l.lastIndexOf("::"),l.lastIndexOf("/"));return t>=0?l.slice(t+(l[t]===":"?2:1)):l}function Cn(l,t){return l==="."||l===""||l==="/"?t:`${l.replace(/\/+$/,"")}/${t}`}var ue=class{constructor(t={}){I(this,"cache",new Map);I(this,"loading",new Map);I(this,"stack",[]);I(this,"completed",[]);I(this,"counter",0);I(this,"rootPath","");I(this,"builtinWeb",null);I(this,"builtinIo",null);I(this,"options");this.options=t}get virtual(){return this.options.files!==void 0}virtualSource(t){let n=this.options.files;if(n){let s=n.get(t);if(s!==void 0)return s;if(t.startsWith("stdlib/")&&t.endsWith(".vel"))return this.options.stdlib?.get(t.slice(7,-4))}}fileExists(t){return this.virtual?this.virtualSource(t)!==void 0:qt(t)}stdlibNameForPath(t){let n=Ft(t);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?$t(t)!=="stdlib"&&!t.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:$t(t)!==on?null:ln.has(s)?s:null}loadRoot(t,n){let s=this.virtual?t:St(t);this.rootPath=s;let r=ce(t,n);this.loadModule(r,s,t,!0);let e=[];for(let i of this.completed)e.push(...i.items);return{imports:[],items:e}}loadModule(t,n,s,r){let e=this.cache.get(n);if(e)return e;this.loading.has(n)&&this.cycleError(t,n);let i=this.stdlibNameForPath(n),a=r?"":i!==null?`__std_${i}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let o=new Map;for(let g of t.imports){let y=g.module.name,_=g.alias?g.alias.name:Rn(y);if(o.has(_))throw d("E0406",`module alias \`${_}\` is imported more than once`,g.alias?g.alias.pos:g.module.pos,_.length,"give each import a different alias");let $=U=>{o.set(_,{alias:_,pos:g.pos,module:U}),y!==_&&!o.has(y)&&o.set(y,{alias:y,pos:g.pos,module:U})};if(y==="web"){$(this.webModule());continue}if(je(y)!==null){$(this.ioModule());continue}let S=Bn(y),O=this.virtual?Cn($t(n),`${y}.vel`):St($t(n),`${y}.vel`);if(!this.fileExists(O)){let U=this.options.packages?.get(y);if(U&&!this.virtual&&this.fileExists(U.entry))O=U.entry;else{let Y=!1;if(!this.virtual)for(let R of this.options.searchDirs??[]){let pt=St(R,`${y}.vel`);if(qt(pt)){O=pt,Y=!0;break}}if(!Y)if(this.virtual)this.options.stdlib?.has(S)&&(O=`stdlib/${S}.vel`);else{let R=St(on,`${S}.vel`);ln.has(S)&&qt(R)&&(O=R)}}}let w=this.loading.get(O);if(w!==void 0){let U=[...this.stack.slice(w),O].map(Y=>Ft(Y)).join(" -> ");throw d("E0406",`circular import: ${U}`,g.module.pos,y.length,"remove one import from the cycle")}if(!this.fileExists(O)){let U=this.options.packages&&this.options.packages.size>0?`looked next to \`${Ft(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${Ft(s)}\` and in stdlib/`;throw d("E0406",`cannot find module file \`${y}.vel\``,g.module.pos,y.length,`${U}; create the file or fix the import name`)}let D;try{D=this.virtual?this.virtualSource(O)??"":en(O,"utf8")}catch{throw d("E0406",`cannot read module file \`${O}\``,g.module.pos,y.length)}let F=ce(O,D),et=this.loadModule(F,O,O,!1);$(et)}let c=new Map;for(let g of t.items){if(g.kind==="fn"&&g.receiver)continue;let y=g.name.name;if(c.has(y))continue;let _=a+y;c.set(y,{canonical:_,kind:g.kind})}let h={path:n,prefix:a,isRoot:r,own:c,imports:o,localFns:new Set},f=[];for(let g of t.items)if(g.kind==="fn")g.receiver||(g.name.name=h.own.get(g.name.name)?.canonical??g.name.name),this.rewriteFn(g,h),f.push(g);else if(g.kind==="struct"){g.name.name=h.own.get(g.name.name)?.canonical??g.name.name;for(let y of g.fields)y.type=this.rewriteType(y.type,h);f.push(g)}else{g.name.name=h.own.get(g.name.name)?.canonical??g.name.name;for(let y of g.variants)y.fields=y.fields.map(_=>this.rewriteType(_,h));f.push(g)}let x={path:n,prefix:a,exports:c,items:f};return this.cache.set(n,x),this.loading.delete(n),this.stack.pop(),this.completed.push(x),x}webModule(){if(this.builtinWeb)return this.builtinWeb;let t=new Map;t.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(ct))t.set(n,{canonical:Ae(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:t,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let t=new Map;for(let n of Object.keys(_t))t.set(n,{canonical:Me(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:t,items:[]},this.builtinIo}cycleError(t,n){let s=this.loading.get(n)??0,r=[...this.stack.slice(s),n].map(i=>Ft(i)).join(" -> "),e=t.items[0]?.pos??t.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw d("E0406",`circular import: ${r}`,e,1,"remove one import from the cycle")}resolveModuleExport(t,n,s,r){let e=t.imports.get(n);if(!e)throw d("E0406",`unknown module alias \`${n}\``,r,n.length,"add `import name` at the top of the file");let i=e.module.exports.get(s);if(!i)throw d("E0406",`module \`${n}\` has no export \`${s}\``,r,n.length,"all top-level functions, structs and enums in that file are exported");return i}resolveEnumName(t,n,s){if(t.includes("::")){let r=t.split("::"),e=r[0],i=r.slice(1).join("::"),a=this.resolveModuleExport(s,e,i,n);if(a.kind!=="enum")throw d("E0406",`module \`${e}\` export \`${i}\` is not an enum`,n,e.length);return a.canonical}return s.own.get(t)?.canonical??t}rewriteType(t,n){if(t.name==="fn")return{...t,args:t.args.map(r=>this.rewriteType(r,n)),fnReturn:t.fnReturn?this.rewriteType(t.fnReturn,n):t.fnReturn};let s=t.name;if(s.includes("::")){let r=s.split("::"),e=r[0],i=r.slice(1).join("::"),a=this.resolveModuleExport(n,e,i,t.pos);if(a.kind==="fn")throw d("E0406",`module \`${e}\` export \`${i}\` is a function, not a type`,t.pos,e.length);s=a.canonical}else if(n.own.has(s)){let r=n.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of n.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...t,name:s,args:t.args.map(r=>this.rewriteType(r,n))}}collectLocalFns(t){let n=new Set,s=e=>{for(let i of e.stmts)i.kind==="nested_fn"?(n.add(i.decl.name.name),s(i.decl.body)):r(i)},r=e=>{e.kind==="if"?(s(e.then),e.else&&("stmts"in e.else?s(e.else):r(e.else))):(e.kind==="while"||e.kind==="for")&&s(e.body)};return s(t.body),n}rewriteFn(t,n){let s=this.collectLocalFns(t),r=n.localFns;n.localFns=s,t.receiver&&(t.receiver.type=this.rewriteType(t.receiver.type,n));for(let e of t.params)e.type=this.rewriteType(e.type,n);t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),n.localFns=r}rewriteBlock(t,n){for(let s of t.stmts)this.rewriteStmt(s,n)}rewriteStmt(t,n){switch(t.kind){case"let":case"var":t.type&&(t.type=this.rewriteType(t.type,n)),t.init=this.rewriteExpr(t.init,n);return;case"assign":t.target=this.rewriteExpr(t.target,n),t.value=this.rewriteExpr(t.value,n);return;case"if":this.rewriteIf(t,n);return;case"while":t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.body,n);return;case"for":t.iterable=this.rewriteExpr(t.iterable,n),this.rewriteBlock(t.body,n);return;case"nested_fn":for(let s of t.decl.params)s.type=this.rewriteType(s.type,n);t.decl.returnType&&(t.decl.returnType=this.rewriteType(t.decl.returnType,n)),this.rewriteBlock(t.decl.body,n);return;case"return":t.value&&(t.value=this.rewriteExpr(t.value,n));return;case"break":case"continue":return;case"expr_stmt":t.expr=this.rewriteExpr(t.expr,n);return}}rewriteIf(t,n){t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.then,n),t.else&&("stmts"in t.else?this.rewriteBlock(t.else,n):this.rewriteIf(t.else,n))}rewritePattern(t,n){t.enumName.name=this.resolveEnumName(t.enumName.name,t.enumName.pos,n)}rewriteExpr(t,n){switch(t.kind){case"int":case"float":case"bool":case"string":case"ident":return t;case"call":{if(!n.localFns.has(t.callee)){let s=n.own.get(t.callee);s&&s.kind==="fn"&&(t.callee=s.canonical)}return t.args=t.args.map(s=>this.rewriteExpr(s,n)),t}case"method_call":return t.base=this.rewriteExpr(t.base,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;case"unary":return t.operand=this.rewriteExpr(t.operand,n),t;case"binary":return t.left=this.rewriteExpr(t.left,n),t.right=this.rewriteExpr(t.right,n),t;case"struct_lit":{let s=t.structName;if(s.includes("::")){let r=s.split("::"),e=r[0],i=r.slice(1).join("::"),a=this.resolveModuleExport(n,e,i,t.namePos);if(a.kind!=="struct")throw d("E0406",`module \`${e}\` export \`${i}\` is not a struct`,t.namePos,e.length);s=a.canonical}else{let r=n.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return t.structName=s,t.fields=t.fields.map(r=>({...r,value:this.rewriteExpr(r.value,n)})),t}case"field":return t.base=this.rewriteExpr(t.base,n),t;case"variant":{let s=t.enumName;if(n.imports.has(s)){let r=this.resolveModuleExport(n,s,t.variant.name,t.enumPos);if(r.kind!=="fn")throw d("E0406",`module \`${s}\` export \`${t.variant.name}\` is not a function`,t.variant.pos,t.variant.name.length);return{kind:"call",callee:r.canonical,args:t.args.map(i=>this.rewriteExpr(i,n)),calleePos:t.enumPos,calleeEndCol:t.variant.endCol,pos:t.pos}}return t.enumName=this.resolveEnumName(s,t.enumPos,n),t.args=t.args.map(r=>this.rewriteExpr(r,n)),t}case"match":t.scrutinee=this.rewriteExpr(t.scrutinee,n);for(let s of t.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return t;case"list":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"index":return t.base=this.rewriteExpr(t.base,n),t.index=this.rewriteExpr(t.index,n),t;case"if_expr":return t.cond=this.rewriteExpr(t.cond,n),t.thenExpr=this.rewriteExpr(t.thenExpr,n),t.elseExpr=this.rewriteExpr(t.elseExpr,n),t;case"interp":return t.parts=t.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),t;case"try":return t.expr=this.rewriteExpr(t.expr,n),t}}};function pn(l,t,n={}){return new ue(n).loadRoot(l,t)}var hn=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var de={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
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
`};var Mn=hn,Vn=new Map(Object.entries(de));function jn(l,t){return l.startsWith("stdlib/")&&l.endsWith(".vel")?de[l.slice(7,-4)]??"":t.get(l)??""}function Jn(l,t,n){if(l instanceof vt){let e=l.diag,i=Ne(e,jn(e.pos.file,n));return{ok:!1,diagnostics:[{code:e.code,file:e.pos.file,line:e.pos.line,col:e.pos.col,message:e.message,help:e.help,text:i}],code:e.code,file:e.pos.file,line:e.pos.line,col:e.pos.col,message:e.message,help:e.help,error:i}}let s=l instanceof Error?l.message:String(l),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:t,line:1,col:1,message:s,text:r}],code:"E0400",file:t,line:1,col:1,message:s,error:r}}function cn(l,t){let n=new Map;for(let r of l)n.set(r.name,r.source);let s=n.get(t);if(s===void 0){let r=`entry file \`${t}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:t,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:t,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=pn(t,s,{files:n,stdlib:Vn}),e=qe(r),i=tn(e);return{ok:!0,wasm:Qe(i)}}catch(r){return Jn(r,t,n)}}function An(l){return cn([{name:"playground.vel",source:l}],"playground.vel")}return Tn(Un);})();
