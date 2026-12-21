"use strict";var VelithPlayground=(()=>{var Fe=Object.defineProperty;var Wt=Object.getOwnPropertyDescriptor;var qt=Object.getOwnPropertyNames;var Kt=Object.prototype.hasOwnProperty;var Gt=(a,e,n)=>e in a?Fe(a,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):a[e]=n;var zt=(a,e)=>{for(var n in e)Fe(a,n,{get:e[n],enumerable:!0})},Xt=(a,e,n,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of qt(e))!Kt.call(a,r)&&r!==n&&Fe(a,r,{get:()=>e[r],enumerable:!(s=Wt(e,r))||s.enumerable});return a};var Zt=a=>Xt(Fe({},"__esModule",{value:!0}),a);var k=(a,e,n)=>Gt(a,typeof e!="symbol"?e+"":e,n);var dn={};zt(dn,{PRESETS:()=>ln,compile:()=>un,compileProject:()=>jt});var ue=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);k(this,"diag");this.name="CompileError",this.diag=n}};function c(a,e,n,s,r){return new ue({code:a,message:e,pos:n,length:s,help:r})}function ct(a,e){let s=e.split(`
`)[a.pos.line-1]??"",r=String(a.pos.line),t=" ".repeat(r.length),i=s.replace(/\t/g," "),o=Math.max(1,a.pos.col),p=Math.max(1,a.length??1),u="^".repeat(Math.max(1,Math.min(p,i.length-o+1||p))),d=[];return d.push(`error[${a.code}]: ${a.message}`),d.push(`${t}--> ${a.pos.file}:${a.pos.line}:${o}`),d.push(`${t} |`),d.push(`${r} | ${i}`),d.push(`${t} | ${" ".repeat(o-1)}${u}`),a.help&&d.push(`${t} = help: ${a.help}`),d.join(`
`)}var de="__std_tensor__";var Jt=`${de}Tensor`;function ut(a){return a===Jt}var se={kind:"Int"},W={kind:"Float"},R={kind:"Bool"},Y={kind:"String"},G={kind:"Unit"},ve={kind:"Node"},dt={kind:"Error"},ft=1;function Q(){return{kind:"Var",id:ft++,instance:null}}function mt(){ft=1}function je(a){return{kind:"Struct",name:a}}function Ae(a){return{kind:"Enum",name:a}}function ee(a){return{kind:"List",elem:a}}function gt(a,e){return{kind:"Param",name:a,index:e}}function E(a){if(a.kind==="Var"&&a.instance){let e=E(a.instance);return a.instance=e,e}return a}function Z(a){let e=E(a);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Enum":case"Param":return e;case"List":return ee(Z(e.elem));case"Fn":return{kind:"Fn",params:e.params.map(Z),ret:Z(e.ret)}}}function xt(a){switch(a){case"Int":return se;case"Float":return W;case"Bool":return R;case"String":return Y;case"Unit":return G;case"Node":return ve}}function g(a){switch(a.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":case"Enum":return a.name;case"Param":return a.name;case"List":return`List<${g(a.elem)}>`;case"Fn":return`fn(${a.params.map(g).join(", ")}) -> ${g(a.ret)}`}}function J(a,e){let n=E(a);switch(n.kind){case"Param":{let s=e.get(n.name);return s?Z(s):n}case"List":return ee(J(n.elem,e));case"Fn":return{kind:"Fn",params:n.params.map(s=>J(s,e)),ret:J(n.ret,e)};default:return n}}var re={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"}},yt=Object.keys(re);function bt(a){return`__web__${a}`}function De(a){return`web_${a}`}function kt(a){if(!a.startsWith("__web__"))return null;let e=a.slice(7);return Object.prototype.hasOwnProperty.call(re,e)?e:null}var Te=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold"]),He=new Set(["Int","Float","Bool","String","Unit"]);function Tt(a,e={}){return new qe(a,e).run()}var qe=class{constructor(e,n={}){k(this,"program");k(this,"signatures",new Map);k(this,"structs",new Map);k(this,"enums",new Map);k(this,"typeNames",new Map);k(this,"exprTypes",new Map);k(this,"floatLits",new Set);k(this,"constraints",[]);k(this,"scopes",[]);k(this,"captureScopes",null);k(this,"fnScopes",[]);k(this,"blockFns",new WeakMap);k(this,"methods",new Map);k(this,"callTargets",new Map);k(this,"methodCalls",new Map);k(this,"fnRefs",new Map);k(this,"valueCalls",new Map);k(this,"exprOwners",new Map);k(this,"webCalls",new Map);k(this,"tensorShapes",new Map);k(this,"tensorBinary",new Map);k(this,"ctx",null);k(this,"allowNoMain");this.program=e,this.allowNoMain=n.allowNoMain===!0}run(){mt();for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let n=e.name.name,s=e.kind;if(He.has(n)||n==="List")throw c(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,e.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw c(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,e.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw c("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let n={name:e.name.name,fields:[]};for(let s of e.fields){if(n.fields.some(r=>r.name===s.name.name))throw c("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(e.kind==="enum"){if(e.variants.length===0)throw c("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let n={name:e.name.name,variants:[]};for(let s of e.variants){if(n.variants.some(r=>r.name===s.name.name))throw c("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(r=>this.resolveTypeExpr(r,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e;if(n.receiver){let r=n.name.name,t=E(this.resolveTypeExpr(n.receiver.type,[]));if(t.kind!=="Struct")throw c("E0320",`method receiver must be a struct, found \`${g(t)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw c("E0323",`method \`${t.name}.${r}\` cannot declare type parameters`,n.name.pos,r.length,"methods cannot be generic yet; use a top-level generic function instead");let i=`${t.name}$${r}`;if(this.signatures.has(i)||this.methods.get(t.name)?.has(r))throw c("E0311",`method \`${r}\` is declared more than once on struct \`${t.name}\``,n.name.pos,r.length,"method names must be unique on a struct");n.name.name=i;let o=this.registerSignature(n,i,n.receiver),p=this.methods.get(t.name);p||(p=new Map,this.methods.set(t.name,p)),p.set(r,o);continue}let s=n.name.name;if(this.signatures.has(s))throw c("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(Te.has(s))throw c("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let r=0;r<s.paramNames.length;r++)this.scopes[0].set(s.paramNames[r],{type:s.params[r],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let n=E(e.returnType);n.kind==="Var"&&(n.instance=G)}for(let e of this.constraints)this.checkConstraint(e);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary}}registerSignature(e,n,s){let r=[];for(let d of e.typeParams){if(r.includes(d.name))throw c("E0323",`type parameter \`${d.name}\` is declared more than once`,d.pos,d.name.length);if(He.has(d.name)||d.name==="List"||this.typeNames.has(d.name))throw c("E0323",`type parameter \`${d.name}\` has the same name as a type`,d.pos,d.name.length,"use a name like `T`");r.push(d.name)}let t=[],i=[];if(s){let d=this.resolveTypeExpr(s.type,r);t.push(d),i.push(s.name.name)}for(let d of e.params){if(i.includes(d.name.name))throw c("E0315",`parameter \`${d.name.name}\` is declared more than once`,d.name.pos,d.name.name.length,"give each parameter a different name");let v=this.resolveTypeExpr(d.type,r);if(v.kind==="Unit")throw c("E0301",`parameter \`${d.name.name}\` cannot have type \`Unit\``,d.type.pos,4,'Unit means "no value"; remove the parameter');t.push(v),i.push(d.name.name)}let o=e.returnType!==null,p=e.returnType?this.resolveTypeExpr(e.returnType,r):Q(),u={name:n,typeParams:r,params:t,paramNames:i,returnType:p,declaredReturn:o,decl:e,nested:!1,captures:[],localNames:new Set(i)};return this.signatures.set(n,u),u}collectNested(e,n){let s=new Map;for(let r of e.stmts){if(r.kind!=="nested_fn")continue;let t=r.decl;if(t.receiver)throw c("E0320","a method must be declared at the top level",t.receiver.pos,t.receiver.name.name.length,"move the method out of the block, next to the struct");let i=t.name.name;if(s.has(i))throw c("E0311",`function \`${i}\` is declared more than once in this block`,t.name.pos,i.length,"nested function names must be unique in a block");let o=`${n}$${i}`,p=2;for(;this.signatures.has(o);)o=`${n}$${i}$${p}`,p+=1;if(Te.has(i))throw c("E0316",`\`${i}\` is a built-in function and cannot be redefined`,t.name.pos,i.length,"choose another function name");t.name.name=o;let u=this.registerSignature(t,o,null);u.nested=!0,s.set(i,u)}this.blockFns.set(e,s);for(let r of e.stmts)this.collectNestedInStmt(r,n)}collectNestedInStmt(e,n){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,n),e.else&&("stmts"in e.else?this.collectNested(e.else,n):this.collectNestedInStmt(e.else,n))):e.kind==="while"?this.collectNested(e.body,n):e.kind==="for"&&this.collectNested(e.body,n)}resolveTypeExpr(e,n){let s=e.name;if(s==="fn"){if(!e.fnReturn)throw c("E0323","function type needs a return type",e.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:e.args.map(i=>this.resolveTypeExpr(i,n)),ret:this.resolveTypeExpr(e.fnReturn,n)}}if(s==="__web__Node"){if(e.args.length>0)throw c("E0323","type `Node` does not take type arguments",e.pos,4);return ve}let r=n.indexOf(s);if(r>=0){if(e.args.length>0)throw c("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return gt(s,r)}if(He.has(s)){if(e.args.length>0)throw c("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return xt(s)}if(s==="List"){if(e.args.length!==1)throw c("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return ee(this.resolveTypeExpr(e.args[0],n))}if(e.args.length>0)throw c("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let t=this.typeNames.get(s);if(t==="struct")return je(s);if(t==="enum")return Ae(s);throw c("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, fn(T) -> R, and the structs and enums declared in this file")}checkTypeCycles(){let e=new Map,n=r=>{let t=this.structs.get(r);if(t)return t.fields.map(o=>({type:o.type,pos:o.pos}));let i=this.enums.get(r);if(i){let o=[];for(let p of i.variants)for(let u of p.fields)o.push({type:u,pos:p.pos});return o}return[]},s=(r,t)=>{e.set(r,1);for(let i of n(r)){let o=E(i.type);if(o.kind==="Struct"||o.kind==="Enum"){let p=o.name,u=e.get(p);if(u===1)throw c("E0320",`type \`${p}\` contains itself by value`,t??i.pos,p.length,`use \`List<${p}>\` to make a recursive type`);u===void 0&&s(p,t??i.pos)}}e.set(r,2)};for(let r of this.typeNames.keys())e.get(r)===void 0&&s(r)}lookupField(e,n){let s=this.structs.get(e);if(!s)return null;let r=s.fields.find(t=>t.name===n);return r?r.type:null}fieldNames(e){let n=this.structs.get(e);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let n=this.enums.get(e);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s)return s}return null}bind(e,n){this.scopes[this.scopes.length-1].set(e,n),this.ctx&&this.ctx.sig.localNames.add(e)}lookupCapture(e){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(e);if(s){let r=this.ctx.sig;return r.nested&&!r.captures.some(t=>t.name===e)&&r.captures.push({name:e,type:s.type}),s}}return null}propagateCaptures(){let e=!0;for(;e;){e=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,r]of n){let t=this.exprOwners.get(s);if(!(!t||!t.nested||t===r))for(let i of r.captures)t.localNames.has(i.name)||t.captures.some(o=>o.name===i.name)||(t.captures.push({name:i.name,type:i.type}),e=!0)}}}unify(e,n,s,r,t){let i=E(e),o=E(n);if(i===o)return i;if(i.kind==="Error"||o.kind==="Error")return dt;if(i.kind==="Var")return i.instance=o,o;if(o.kind==="Var")return o.instance=i,i;if((i.kind==="Int"||i.kind==="IntLit")&&(o.kind==="Int"||o.kind==="IntLit"))return se;if(i.kind==="Float"&&o.kind==="IntLit")return this.floatLits.add(o.expr),W;if(i.kind==="IntLit"&&o.kind==="Float")return this.floatLits.add(i.expr),W;if((i.kind==="Struct"||i.kind==="Enum")&&i.kind===o.kind&&i.name===o.name||i.kind==="Param"&&o.kind==="Param"&&i.name===o.name&&i.index===o.index)return i;if(i.kind==="List"&&o.kind==="List"){let p=this.unify(i.elem,o.elem,s,r,t);return ee(p)}if(i.kind==="Fn"&&o.kind==="Fn"&&i.params.length===o.params.length){for(let p=0;p<i.params.length;p++)this.unify(i.params[p],o.params[p],s,r,t);return this.unify(i.ret,o.ret,s,r,t),i}throw c("E0301",`type mismatch: expected \`${g(i)}\`, found \`${g(o)}\``,s,t,r)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let n of e.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(e,n){if(this.lookupCapture(e))throw c("E0318",`captured variable \`${e}\` is read-only inside a nested function`,n,e.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(e,n,s){if(Te.has(e))throw c("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,n,e.length,"choose another name")}checkStmt(e){switch(e.kind){case"let":case"var":{let n=e.name.name;this.checkNoBuiltinName(n,e.name.pos,"a variable name");let s=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(s&&s.kind==="Unit")throw c("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation');let r=this.checkExpr(e.init,s??void 0),t;if(s)t=this.unify(s,r,e.init.pos,`the annotation says \`${g(s)}\`, but the value is \`${g(r)}\``);else{t=r;let i=E(t);if(i.kind==="Unit")throw c("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.name.pos,n.length,'Unit means "no value"; remove the binding or use the expression directly');i.kind==="IntLit"&&(t=se),E(t).kind==="Var"&&this.constraints.push({kind:"varUnit",name:n,type:t,pos:e.name.pos})}this.bind(n,{type:t,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)});return}case"assign":{let n=e.target;if(n.kind==="field"){this.checkFieldAssign(n,e.value);return}if(n.kind!=="ident")throw c("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),c("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw c("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let r=this.checkExpr(e.value,s.type);this.unify(s.type,r,e.value.pos,`\`${n.name}\` has type \`${g(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(e.iterable),s=E(n);if(s.kind!=="List")throw c("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${g(n)}\``,e.iterable.pos,1,"iterate over a list, for example `for x in xs`");this.checkNoBuiltinName(e.name.name,e.name.pos,"a loop variable name"),this.scopes.push(new Map),this.bind(e.name.name,{type:s.elem,mutable:!1}),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(e.value===null)this.unify(n,G,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,n);this.unify(n,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw c("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw c("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(e.decl.name.name),s=this.ctx,r=this.scopes,t=this.captureScopes;this.captureScopes=t?[...t,...r]:[...r],this.scopes=[new Map];for(let i=0;i<e.decl.params.length;i++)this.scopes[0].set(n.paramNames[i],{type:n.params[i],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=r,this.captureScopes=t,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,n){if(e.base.kind!=="ident")throw c("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,r=this.lookup(s);if(!r)throw this.capturedWrite(s,e.base.pos),c("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,r.type),!r.mutable)throw c("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let t=E(r.type),i=e.field.name;if(t.kind==="Struct"){let o=this.lookupField(t.name,i);if(!o)throw c("E0320",`struct \`${t.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${t.name}\`: ${this.fieldNames(t.name)}`);let p=this.checkExpr(n,o);this.unify(o,p,n.pos,`field \`${i}\` has type \`${g(o)}\``),this.exprTypes.set(e,o);return}if(t.kind==="Var"){let o=this.checkExpr(n),p=Q();this.exprTypes.set(e,p),this.constraints.push({kind:"fieldAssign",base:r.type,field:i,result:p,value:o,pos:e.field.pos});return}throw c("E0320",`cannot assign to a field of \`${s}\`: \`${g(t)}\` is not a struct`,e.field.pos,i.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${g(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,n){let s=this.checkExpr(e,R);this.unify(R,s,e.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${g(s)}\``)}checkExpr(e,n){let s=this.checkExprInner(e,n);return this.exprTypes.set(e,s),s}checkExprInner(e,n){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return W;case"bool":return R;case"string":return Y;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;let r=this.lookupCapture(e.name);if(r)return r.staticShape&&this.tensorShapes.set(e,r.staticShape),r.type;let t=this.lookupFn(e.name)??this.signatures.get(e.name);if(t){if(t.typeParams.length>0)throw c("E0326",`generic function \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig),{kind:"Fn",params:t.params.slice(),ret:t.returnType}}throw Te.has(e.name)?c("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\``):c("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(e);case"method_call":return this.checkMethodCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?n&&E(n).kind==="Float"?W:void 0:R);if(e.op==="!")return this.unify(R,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${g(s)}\``),R;let r=E(s);if(r.kind==="IntLit")return r;if(r.kind==="Int"||r.kind==="Float"||r.kind==="Var"||r.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw c("E0307",`unary \`-\` is not defined for \`${g(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,n);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e);case"variant":return this.checkVariant(e);case"match":return this.checkMatch(e);case"list":return this.checkList(e,n);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,n),r=this.checkExpr(e.elseExpr,n??s);return this.unify(s,r,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${g(E(s))}\` and the else branch is \`${g(E(r))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let r=this.checkExpr(s),t=E(r);if(t.kind==="Param")throw c("E0324",`cannot put the type parameter \`${t.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(t.kind!=="Int"&&t.kind!=="IntLit"&&t.kind!=="Float"&&t.kind!=="Bool"&&t.kind!=="String"&&t.kind!=="Var"&&t.kind!=="Error")throw c("E0324",`cannot put \`${g(t)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool and String; convert the value with `str` first")}return Y}}}lookupFn(e){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(e);if(s)return s}return null}checkStructLit(e){let n=e.structName,s=this.typeNames.get(n);if(s===void 0)throw c("E0320",`cannot find struct \`${n}\``,e.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw c("E0320",`\`${n}\` is an enum, not a struct`,e.namePos,n.length,`create a value with \`${n}::Variant\``);let r=this.structs.get(n),t=new Set,i=new Map;for(let o of e.fields){let p=o.name.name;if(t.has(p))throw c("E0320",`field \`${p}\` is given more than once`,o.name.pos,p.length,"give each field one value");t.add(p);let u=this.lookupField(n,p);if(u===null)throw c("E0320",`struct \`${n}\` has no field \`${p}\``,o.name.pos,p.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let d=this.checkExpr(o.value,u);this.unify(u,d,o.value.pos,`field \`${p}\` has type \`${g(u)}\``),i.set(p,o.value)}for(let o of r.fields)if(!t.has(o.name))throw c("E0320",`struct literal for \`${n}\` is missing field \`${o.name}\``,e.namePos,n.length,`add \`${o.name}: ...\`, or check the field name`);return je(n)}checkField(e){let n=this.checkExpr(e.base),s=E(n),r=e.field.name;if(s.kind==="Struct"){let t=this.lookupField(s.name,r);if(t===null)throw this.methods.get(s.name)?.has(r)?c("E0320",`\`${r}\` is a method of struct \`${s.name}\`, not a field`,e.field.pos,r.length,`call it with parentheses: value.${r}(...)`):c("E0320",`struct \`${s.name}\` has no field \`${r}\``,e.field.pos,r.length,`fields of \`${s.name}\`: ${this.fieldNames(s.name)}`);return t}if(s.kind==="Var"){let t=Q();return this.constraints.push({kind:"fieldRead",base:n,field:r,result:t,pos:e.field.pos}),t}throw s.kind==="Param"?c("E0320",`cannot access a field on the type parameter \`${s.name}\``,e.field.pos,r.length,"a generic function body cannot use fields of a type parameter"):c("E0320",`cannot access field \`${r}\` on a value of type \`${g(s)}\``,e.field.pos,r.length,"field access works on structs only")}checkVariant(e){let n=e.enumName,s=this.typeNames.get(n);if(s===void 0)throw c("E0321",`cannot find enum \`${n}\``,e.enumPos,n.length,`declare it with \`enum ${n} { ... }\``);if(s==="struct")throw c("E0321",`\`${n}\` is a struct, not an enum`,e.enumPos,n.length,`create a value with \`${n} { ... }\``);let t=this.enums.get(n).variants.find(i=>i.name===e.variant.name);if(!t)throw c("E0321",`enum \`${n}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(e.args.length!==t.fields.length){let i=t.fields.length;throw c("E0321",`variant \`${n}::${t.name}\` takes ${i} ${i===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,n.length,i===0?`write \`${n}::${t.name}\` without parentheses`:void 0)}for(let i=0;i<e.args.length;i++){let o=e.args[i],p=this.checkExpr(o,t.fields[i]);this.unify(t.fields[i],p,o.pos,`value ${i+1} of \`${n}::${t.name}\` has type \`${g(t.fields[i])}\``)}return Ae(n)}checkMatch(e){let n=this.checkExpr(e.scrutinee),s=E(n);if(s.kind==="Var")throw c("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw c("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw c("E0322",`\`match\` needs an enum value, found \`${g(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let r=this.enums.get(s.name);if(e.arms.length===0)throw c("E0322","`match` needs at least one arm",e.pos,5);let t=new Set,i=Q();for(let p of e.arms)this.checkArm(p,s.name,r,t,i);let o=r.variants.filter(p=>!t.has(p.name));if(o.length>0){let p=o.map(u=>`\`${s.name}::${u.name}\``).join(", ");throw c("E0322",`\`match\` does not cover ${p}`,e.pos,5,`add ${o.length===1?"an arm":"arms"} for ${p}`)}return i}checkArm(e,n,s,r,t){let i=e.pattern;if(i.enumName.name!==n)throw this.typeNames.get(i.enumName.name)===void 0?c("E0322",`cannot find enum \`${i.enumName.name}\``,i.enumName.pos,i.enumName.name.length):c("E0322",`pattern \`${i.enumName.name}::${i.variant.name}\` does not match an enum of type \`${n}\``,i.pos,i.enumName.name.length,`use \`${n}::...\` here`);let o=s.variants.find(u=>u.name===i.variant.name);if(!o)throw c("E0322",`enum \`${n}\` has no variant \`${i.variant.name}\``,i.variant.pos,i.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(r.has(o.name))throw c("E0322",`variant \`${n}::${o.name}\` is already covered by an earlier arm`,i.pos,n.length);if(r.add(o.name),i.bindings.length!==o.fields.length){let u=o.fields.length;throw c("E0322",`pattern \`${n}::${o.name}\` needs ${u} ${u===1?"binding":"bindings"}, but ${i.bindings.length} ${i.bindings.length===1?"was":"were"} given`,i.pos,n.length,u===0?`write \`${n}::${o.name}\` without parentheses`:`write \`${n}::${o.name}(${o.fields.map((d,v)=>`x${v+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let u=0;u<i.bindings.length;u++){let d=i.bindings[u];if(this.checkNoBuiltinName(d.name,d.pos,"a binding name"),i.bindings.slice(0,u).some(v=>v.name===d.name))throw c("E0315",`binding \`${d.name}\` is given more than once`,d.pos,d.name.length,"give each binding a different name");this.bind(d.name,{type:o.fields[u],mutable:!1})}let p=this.checkExpr(e.body,E(t).kind==="Var"?void 0:t);this.scopes.pop(),this.unify(t,p,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,n){let s=n?E(n):null;if(s&&s.kind==="List"){let i=s.elem,o=E(i);for(let p=0;p<e.elems.length;p++){let u=e.elems[p],d=this.checkExpr(u,o.kind==="Var"||o.kind==="IntLit"?i:o);o=this.unify(i,d,u.pos,"all list elements must have the same type")}return ee(o)}if(e.elems.length===0)throw c("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let r=e.elems[0],t=this.checkExpr(r);for(let i=1;i<e.elems.length;i++){let o=e.elems[i],p=this.checkExpr(o);t=this.unify(t,p,o.pos,"all list elements must have the same type")}return ee(t)}checkIndex(e){let n=this.checkExpr(e.base),s=this.checkExpr(e.index,se);this.unify(se,s,e.index.pos,`a list index must be \`Int\`, found \`${g(s)}\``);let r=E(n);if(r.kind==="List")return r.elem;if(r.kind==="Var"){let t=Q();return this.constraints.push({kind:"indexRead",base:n,result:t,pos:e.index.pos}),t}throw r.kind==="Param"?c("E0323",`cannot index into a value of the type parameter \`${r.name}\``,e.base.pos,1,"indexing works on `List` values only"):c("E0323",`only a \`List\` can be indexed, found \`${g(r)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,n){if(e.args.length!==n)throw c("E0303",e.args.length===0?`\`${e.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}methodNames(e){let n=this.methods.get(e);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(e){let n=this.checkExpr(e.base),s=E(n),r=e.method.name;if(s.kind==="Var")throw c("E0320",`cannot call method \`${r}\` because the receiver type is not known yet`,e.method.pos,r.length,"add a type annotation to the variable");if(s.kind==="Param")throw c("E0320",`cannot call method \`${r}\` on the type parameter \`${s.name}\``,e.method.pos,r.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw c("E0320",`cannot call method \`${r}\` on a value of type \`${g(n)}\``,e.method.pos,r.length,"methods work on structs only");let t=this.methods.get(s.name)?.get(r);if(!t){let o=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`;throw this.lookupField(s.name,r)!==null?c("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,`\`${r}\` is a field; use value.${r} without parentheses`):c("E0320",`struct \`${s.name}\` has no method \`${r}\``,e.method.pos,r.length,o)}this.methodCalls.set(e,t),this.ctx&&this.exprOwners.set(e,this.ctx.sig);let i=t.params.length-1;if(e.args.length!==i)throw c("E0303",`method \`${s.name}.${r}\` takes ${i} ${i===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(${t.params.slice(1).map(g).join(", ")}) -> ${g(t.returnType)}\``);for(let o=0;o<e.args.length;o++){let p=e.args[o],u=t.params[o+1],d=this.checkExpr(p,u);this.unify(u,d,p.pos,`argument ${o+1} of method \`${r}\` has type \`${g(u)}\``)}return t.returnType}checkCall(e){if(Te.has(e.callee))return this.checkBuiltin(e);let n=kt(e.callee);if(n!==null){let r=re[n],t=`web::${n}`;if(e.args.length!==r.params.length){let i=r.params.length;throw c("E0303",`\`${t}\` takes ${i} ${i===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,t.length,`the signature is \`${t}(${r.params.join(", ")}) -> ${r.ret}\``)}for(let i=0;i<e.args.length;i++){let o=e.args[i],p=r.params[i],u=p==="Node"?ve:p==="String"?Y:G,d=this.checkExpr(o,u);this.unify(u,d,o.pos,`argument ${i+1} of \`${t}\` has type \`${p}\``)}return this.webCalls.set(e,n),r.ret==="Node"?ve:r.ret==="String"?Y:G}let s=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!s){let r=this.lookup(e.callee)??this.lookupCapture(e.callee);if(r){let t=E(r.type);if(t.kind!=="Fn")throw c("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`\`${e.callee}\` is a variable of type \`${g(r.type)}\``);if(e.args.length!==t.params.length){let i=t.params.length;throw c("E0303",`function value \`${e.callee}\` takes ${i} ${i===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the type is \`${g(t)}\``)}this.valueCalls.set(e,r.type),this.ctx&&this.exprOwners.set(e,this.ctx.sig);for(let i=0;i<e.args.length;i++){let o=e.args[i],p=t.params[i],u=this.checkExpr(o,p);this.unify(p,u,o.pos,`argument ${i+1} of \`${e.callee}\` has type \`${g(p)}\``)}return t.ret}throw c("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}if(this.callTargets.set(e,s),this.ctx&&this.exprOwners.set(e,this.ctx.sig),e.args.length!==s.params.length){let r=s.params.length,t=`${s.name}${s.typeParams.length?`<${s.typeParams.join(", ")}>`:""}(${s.params.map(g).join(", ")})`;throw c("E0303",`function \`${s.name}\` takes ${r} ${r===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${t}\``)}if(s.typeParams.length>0){let r=new Map;for(let i of s.typeParams)r.set(i,Q());for(let i=0;i<e.args.length;i++){let o=e.args[i],p=J(s.params[i],r),u=this.checkExpr(o,p);this.unify(p,u,o.pos,`argument ${i+1} of \`${s.name}\` has type \`${g(p)}\``)}for(let i of s.typeParams){let o=r.get(i);if(E(o).kind==="Var")throw c("E0323",`cannot infer type parameter \`${i}\` of \`${s.name}\``,e.calleePos,e.callee.length,`use \`${i}\` in a parameter type so it can be inferred from the arguments`)}let t=Q();return this.constraints.push({kind:"callReturn",result:t,sig:s,map:r,pos:e.pos}),t}for(let r=0;r<e.args.length;r++){let t=e.args[r],i=s.params[r],o=this.checkExpr(t,i);this.unify(i,o,t.pos,`argument ${r+1} of \`${s.name}\` has type \`${g(i)}\``)}return this.inferTensorCall(e,s.returnType),s.returnType}checkBuiltin(e){let n=e.callee;if(n==="print"){this.expectArgs(e,1);let o=e.args[0],p=this.checkExpr(o);return this.constraints.push({kind:"print",arg:p,pos:o.pos}),G}if(n==="len"||n==="str"||n==="to_string"||n==="int"||n==="float"){this.expectArgs(e,1);let o=e.args[0],p=this.checkExpr(o),u=n==="to_string"?"str":n;return this.constraints.push({kind:u,arg:p,pos:o.pos}),n==="len"||n==="int"?se:n==="float"?W:Y}if(n==="assert"){if(e.args.length<1||e.args.length>2)throw c("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,n.length,'write `assert(condition)` or `assert(condition, "message")`');let o=e.args[0],p=this.checkExpr(o,R);if(this.unify(R,p,o.pos,`\`assert\` needs a \`Bool\`, found \`${g(p)}\``),e.args.length===2){let u=e.args[1],d=this.checkExpr(u,Y);this.unify(Y,d,u.pos,`the \`assert\` message needs a \`String\`, found \`${g(d)}\``)}return G}if(n==="map"||n==="filter"){this.expectArgs(e,2);let o=e.args[0],p=e.args[1],u=this.checkExpr(o),d=E(u);if(d.kind!=="List")throw c("E0324",`\`${n}\` needs a \`List\` as its first argument, found \`${g(u)}\``,o.pos,1,`call it as \`${n}(list, function)\``);let v=n==="map"?Q():R,$={kind:"Fn",params:[d.elem],ret:v},x=this.checkExpr(p,$);return this.unify($,x,p.pos,n==="map"?`\`map\` needs a function from \`${g(d.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${g(d.elem)}) -> Bool\``),n==="map"?ee(v):ee(d.elem)}if(n==="fold"){this.expectArgs(e,3);let o=e.args[0],p=e.args[1],u=e.args[2],d=this.checkExpr(o),v=E(d);if(v.kind!=="List")throw c("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${g(d)}\``,o.pos,1,"call it as `fold(list, initial, function)`");let $=this.checkExpr(p),x={kind:"Fn",params:[$,v.elem],ret:$},I=this.checkExpr(u,x);return this.unify(x,I,u.pos,`\`fold\` needs a function \`fn(${g($)}, ${g(v.elem)}) -> ${g($)}\``),$}this.expectArgs(e,2);let s=e.args[0],r=e.args[1],t=this.checkExpr(s),i=E(t);if(i.kind==="List"){let o=this.checkExpr(r,i.elem);return this.unify(i.elem,o,r.pos,`the list contains \`${g(i.elem)}\``),G}if(i.kind==="Var"){let o=this.checkExpr(r);return this.constraints.push({kind:"push",list:t,value:o,pos:s.pos}),G}throw i.kind==="Param"?c("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${i.name}\``,s.pos,1,"a generic function body can only push to a value typed `List<T>`"):c("E0324",`\`push\` needs a \`List\` as its first argument, found \`${g(i)}\``,s.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let n=[];for(let s of e.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(e.kind==="ident"){let n=this.lookup(e.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(e,n,s){for(let r of e)if(r<=0)throw c("E0325",`tensor \`${n}\` shape mismatch: ${D(e)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,n){let s=e.callee;if(!s.startsWith(de))return;let r=s.slice(de.length),t=e.args;if((r==="zeros"||r==="ones"||r==="filled")&&t.length===1){let i=this.staticShapeList(t[0]);i&&(this.validateStaticShape(i,r,t[0].pos),this.tensorShapes.set(e,i));return}if(r==="variable"&&t.length===3){let i=this.staticShapeList(t[1]);i&&(this.validateStaticShape(i,r,t[1].pos),this.checkStaticElementCount(r,t[0],i,t[0].pos),this.tensorShapes.set(e,i));return}if(r==="from_list"&&t.length===2){let i=this.staticShapeList(t[1]);i&&(this.validateStaticShape(i,r,t[1].pos),this.checkStaticElementCount(r,t[0],i,t[0].pos),this.tensorShapes.set(e,i));return}if((r==="add"||r==="sub"||r==="mul"||r==="div")&&t.length===2){let i=this.staticShapeOf(t[0]),o=this.staticShapeOf(t[1]);if(i&&o&&!vt(i,o))throw c("E0325",`tensor \`${r}\` shape mismatch: ${D(i)} and ${D(o)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");i?this.tensorShapes.set(e,i):o&&this.tensorShapes.set(e,o);return}if(r==="scale"&&t.length===2){let i=this.staticShapeOf(t[0]);i&&this.tensorShapes.set(e,i);return}if(r==="matmul"&&t.length===2){let i=this.staticShapeOf(t[0]),o=this.staticShapeOf(t[1]);if(i&&o){if(i.length!==2||o.length!==2)throw c("E0325",`tensor \`matmul\` shape mismatch: ${D(i)} and ${D(o)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(i[1]!==o[0])throw c("E0325",`tensor \`matmul\` shape mismatch: ${D(i)} and ${D(o)} (inner dimensions ${i[1]} and ${o[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[i[0],o[1]])}return}if(r==="transpose"&&t.length===1){let i=this.staticShapeOf(t[0]);if(i){if(i.length!==2)throw c("E0325",`tensor \`transpose\` shape mismatch: ${D(i)} is rank ${i.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[i[1],i[0]])}return}if(r==="reshape"&&t.length===2){let i=this.staticShapeOf(t[0]),o=this.staticShapeList(t[1]);if(o&&this.validateStaticShape(o,r,t[1].pos),i&&o){let p=We(i),u=We(o);if(p!==u)throw c("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${D(i)} (${p} elements) to ${D(o)} (${u} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}o&&this.tensorShapes.set(e,o);return}if((r==="relu"||r==="sigmoid"||r==="tanh")&&t.length===1){let i=this.staticShapeOf(t[0]);i&&this.tensorShapes.set(e,i);return}if(r==="augment"&&t.length===1){let i=this.staticShapeOf(t[0]);if(i){if(i.length!==2)throw c("E0325",`tensor \`augment\` shape mismatch: ${D(i)} is rank ${i.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[i[0],i[1]+1])}return}if((r==="sum"||r==="mean")&&t.length===1){this.staticShapeOf(t[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,n,s,r){if(n.kind!=="list")return;let t=We(s);if(n.elems.length!==t)throw c("E0325",`tensor \`${e}\` shape mismatch: list has ${n.elems.length} elements and shape ${D(s)} needs ${t}`,r,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,n){let s=e.op,r=n!==void 0&&E(n).kind==="Float";if(s==="&&"||s==="||"){let p=this.checkExpr(e.left,R);this.unify(R,p,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${g(p)}\` on the left`);let u=this.checkExpr(e.right,R);return this.unify(R,u,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${g(u)}\` on the right`),R}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let p=this.checkExpr(e.left,r?W:void 0),u=this.checkExpr(e.right,r?W:void 0),d=wt(p),v=wt(u);if(d||v){if(s==="%")throw c("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(d&&v){let S=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",y=this.staticShapeOf(e.left),P=this.staticShapeOf(e.right);if(y&&P&&!vt(y,P))throw c("E0325",`tensor \`${S}\` shape mismatch: ${D(y)} and ${D(P)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let j=this.unify(p,u,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,S),y?this.tensorShapes.set(e,y):P&&this.tensorShapes.set(e,P),j}if(s==="*"){if(d){let y=E(u);if(y.kind==="Float"||y.kind==="IntLit"){y.kind==="IntLit"&&this.unify(W,u,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let P=this.staticShapeOf(e.left);return P&&this.tensorShapes.set(e,P),p}throw c("E0307",`\`*\` between a Tensor and \`${g(u)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let S=E(p);if(S.kind==="Float"||S.kind==="IntLit"){S.kind==="IntLit"&&this.unify(W,p,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let y=this.staticShapeOf(e.right);return y&&this.tensorShapes.set(e,y),u}throw c("E0307",`\`*\` between \`${g(p)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let I=d?"left":"right";throw c("E0307",`\`${s}\` is not defined between a Tensor and \`${g(d?u:p)}\` on the ${I}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}r&&(this.unify(W,p,e.left.pos),this.unify(W,u,e.right.pos));let $=this.unify(p,u,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${g(p)}\` and the right side is \`${g(u)}\``),x=E($);if(x.kind==="Param")throw c("E0307",`\`${s}\` is not available for the type parameter \`${x.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:$,pos:e.opPos}),s==="%"?se:$}let t=this.checkExpr(e.left),i=this.checkExpr(e.right,t),o=this.unify(t,i,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${g(t)}\` and the right side is \`${g(i)}\``);return this.constraints.push({kind:"binary",op:s,operand:o,pos:e.opPos}),R}checkConstraint(e){switch(e.kind){case"binary":{let n=E(e.operand);if(n.kind==="Error")return;let s=g(n),r=e.op;if(n.kind==="Param")throw c("E0307",`\`${r}\` is not available for the type parameter \`${n.name}\``,e.pos,r.length,"a generic function body cannot use operators on a type parameter");if(r==="+"||r==="-"||r==="*"||r==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||r==="+"&&n.kind==="String")return;let t=r==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${r}\` works on two Int values or two Float values`;throw c("E0307",`\`${r}\` is not defined for \`${s}\``,e.pos,r.length,t)}if(r==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw c("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(r==="<"||r==="<="||r===">"||r===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw c("E0307",`\`${r}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,r.length,"compare numbers of the same type")}if(r==="=="||r==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;throw c("E0307",`\`${r}\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${s}\``,e.pos,r.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=E(e.operand);if(n.kind==="Param")throw c("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw c("E0307",`unary \`-\` is not defined for \`${g(n)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let n=E(e.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${g(n)}\``;throw c("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool and String")}case"len":{let n=E(e.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?c("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):c("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${g(n)}\``,e.pos,3)}case"str":{let n=E(e.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?c("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):c("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${g(n)}\``,e.pos,3)}case"int":{let n=E(e.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?c("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):c("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${g(n)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=E(e.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?c("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):c("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${g(n)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=E(e.list);if(n.kind==="List"){this.unify(n.elem,e.value,e.pos,`the list contains \`${g(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw c("E0324",`\`push\` needs a \`List\` as its first argument, found \`${g(n)}\``,e.pos,1)}case"varUnit":{if(E(e.type).kind==="Unit")throw c("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=E(e.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!Ne(e.sig.decl.body))throw c("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${g(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw c("E0320",`cannot access field \`${e.field}\` on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw c("E0320",`cannot access field \`${e.field}\` on a value of type \`${g(n)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw c("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw c("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw c("E0320",`cannot assign to a field: \`${g(n)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw c("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${g(s)}\``);return}case"indexRead":{let n=E(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw c("E0323",`cannot index into a value of the type parameter \`${n.name}\``,e.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw c("E0323",`only a \`List\` can be indexed, found \`${g(n)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,n.elem,e.pos);return}case"callReturn":{let n=J(e.sig.returnType,e.map);this.unify(e.result,n,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let r=this.program.items[0];throw c("E0317","this program has no `main` function",{file:r?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw c("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw c("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let n=E(e.returnType);n.kind==="Var"&&(n.instance=G);let s=E(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw c("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${g(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function Ne(a){for(let e of a.stmts)if(Et(e))return!0;return!1}function Et(a){return a.kind==="return"?!0:a.kind==="if"&&a.else?"stmts"in a.else?Ne(a.then)&&Ne(a.else):Ne(a.then)&&Et(a.else):!1}function wt(a){let e=E(a);return e.kind==="Struct"&&ut(e.name)}function vt(a,e){if(a.length!==e.length)return!1;for(let n=0;n<a.length;n++)if(a[n]!==e[n])return!1;return!0}function D(a){return"["+a.join(", ")+"]"}function We(a){let e=1;for(let n of a)e*=n;return e}function It(a){return a.startsWith("List<")}function z(a){return!a.startsWith("List<")||!a.endsWith(">")?null:a.slice(5,-1)}function ie(a){return a.startsWith("fn(")}function Pe(a){if(!ie(a))throw new Error(`internal error: ${a} is not a function type`);let e=(o,p)=>{let u=[],d=0,v=0;for(let $=0;$<o.length;$++){let x=o[$];x==="("||x==="<"?d++:x===")"||x===">"?d--:d===0&&o.startsWith(p,$)&&(u.push(o.slice(v,$)),$+=p.length-1,v=$+1)}return u.push(o.slice(v)),u},n=0,s=-1;for(let o=3;o<a.length;o++){let p=a[o];if(p==="("||p==="<")n++;else if(p===")"||p===">"){if(p===")"&&n===0){s=o;break}n--}}if(s<0||!a.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${a}`);let r=a.slice(3,s),t=r===""?[]:e(r,",").map(o=>o.trim()),i=a.slice(s+3).trim();return{params:t,ret:i}}function _(a){switch(a.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return a.type;case"call":return a.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":return a.type;case"push":return"Unit"}}var m=127,B=126,Ie=124,X=16,U=8,Yt={Int:{name:"print_i64",params:[B],results:[]},Float:{name:"print_f64",params:[Ie],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},C=class{constructor(){k(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let t=(r&64)!==0,i=s===0n&&!t||s===-1n&&t;if(this.byte(i?r:r|128),i)break}}f64(e){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,e,!0);let s=new Uint8Array(n);for(let r of s)this.byte(r)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let n=new TextEncoder().encode(e);this.uleb(n.length);for(let s of n)this.byte(s)}vec(e){this.uleb(e.length);for(let n of e)this.raw(n)}},M=class{constructor(){k(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let r=Number(s&0x7fn);s>>=7n;let t=(r&64)!==0,i=s===0n&&!t||s===-1n&&t;if(this.byte(i?r:r|128),i)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},Be=["alloc","free_raw","retain","drop_string","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","drop_closure"];function O(a,e){let n=[],s=0;for(;s<a.length;){let i=a[s],o=1;for(;s+o<a.length&&a[s+o]===i;)o++;let p=new C;p.uleb(o),p.byte(i),n.push(p.bytes),s+=o}let r=new C;r.vec(n),r.raw(e.b),r.byte(11);let t=new C;return t.uleb(r.bytes.length),t.raw(r.bytes),t.bytes}function Qt(a,e,n,s){let r=[];{let t=new M;t.lget(0),t.i32(X+7),t.op(106),t.i32(-8),t.op(113),t.lset(1),t.i32(0),t.lset(7),t.i32(0),t.lset(8),t.i32(0),t.lset(3),t.gget(1),t.lset(2),t.blockVoid(),t.loopVoid(),t.lget(2),t.op(69),t.brIf(1),t.lget(2),t.load32(4),t.lget(1),t.op(79),t.ifVoid(),t.lget(7),t.op(69),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.elseOp(),t.lget(2),t.load32(4),t.lget(7),t.load32(4),t.op(73),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.end(),t.end(),t.end(),t.lget(2),t.lset(3),t.lget(2),t.load32(12),t.lset(2),t.br(0),t.end(),t.end(),t.lget(7),t.op(69),t.ifVoid(),t.gget(0),t.lset(4),t.lget(4),t.lget(1),t.op(106),t.gset(0),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(75),t.ifVoid(),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(107),t.i32(65535),t.op(106),t.i32(16),t.op(118),t.op(64,0),t.op(26),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(X),t.op(106),t.op(15),t.end(),t.lget(7),t.lset(4),t.lget(7),t.lset(2),t.lget(8),t.lset(3),t.lget(3),t.op(69),t.ifVoid(),t.lget(2),t.load32(12),t.gset(1),t.elseOp(),t.lget(3),t.lget(2),t.load32(12),t.store32(12),t.end(),t.lget(2),t.load32(4),t.lget(1),t.op(107),t.lset(5),t.lget(5),t.i32(32),t.op(79),t.ifVoid(),t.lget(2),t.lget(1),t.store32(4),t.lget(2),t.lget(1),t.op(106),t.lset(6),t.lget(6),t.lget(5),t.store32(4),t.lget(6),t.gget(1),t.store32(12),t.lget(6),t.gset(1),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(X),t.op(106),r.push(O([m,m,m,m,m,m,m,m],t))}{let t=new M;t.lget(0),t.i32(X),t.op(107),t.lset(1),t.lget(1),t.gget(1),t.store32(12),t.lget(1),t.gset(1),r.push(O([m],t))}{let t=new M;t.lget(0),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.i32(X),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.lget(0),t.op(15),t.end(),t.lget(0),t.i32(X),t.op(107),t.lget(1),t.i32(1),t.op(106),t.store32(0),t.lget(0),r.push(O([m],t))}{let t=new M;t.lget(0),t.op(69),t.ifVoid(),t.op(15),t.end(),t.lget(0),t.i32(X),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.op(15),t.end(),t.lget(1),t.i32(1),t.op(107),t.lset(1),t.lget(0),t.i32(X),t.op(107),t.lget(1),t.store32(0),t.lget(1),t.op(69),t.ifVoid(),t.lget(0),t.call(a.free_raw),t.end(),r.push(O([m,m],t))}{let t=new M;t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(3),t.op(106),t.lget(1),t.lget(3),t.op(106),t.load8u(0),t.store8(0),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),r.push(O([m],t))}{let t=new M;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(a.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(4),t.i32(4),t.op(106),t.lget(0),t.i32(4),t.op(106),t.lget(2),t.call(a.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(2),t.op(106),t.lget(1),t.i32(4),t.op(106),t.lget(3),t.call(a.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),r.push(O([m,m,m,m],t))}{let t=new M;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(4),t.op(106),t.load8u(4),t.lget(1),t.lget(4),t.op(106),t.load8u(4),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(4),t.i32(1),t.op(106),t.lset(4),t.br(0),t.end(),t.end(),t.i32(1),r.push(O([m,m,m],t))}{let t=new M;t.lget(0),t.i64(0n),t.op(83),t.lset(1),t.lget(1),t.ifResult(B),t.i64(0n),t.lget(0),t.op(125),t.op(5),t.lget(0),t.end(),t.lset(2),t.i32(1),t.lset(3),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(7),t.i64(10n),t.op(90),t.op(69),t.brIf(1),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),t.lget(3),t.lget(1),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(a.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(5),t.i32(3),t.op(106),t.lset(6),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(6),t.op(106),t.lget(7),t.i64(10n),t.op(130),t.op(167),t.i32(48),t.op(106),t.store8(0),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(6),t.i32(1),t.op(107),t.lset(6),t.lget(7),t.op(80),t.op(69),t.brIf(0),t.end(),t.end(),t.lget(1),t.ifVoid(),t.lget(4),t.i32(4),t.op(106),t.i32(45),t.store8(0),t.end(),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),r.push(O([m,B,m,m,m,m,B],t))}{let t=new M;t.lget(0),t.ifResult(m),t.i32(e),t.op(5),t.i32(n),t.end(),r.push(O([],t))}{let t=new M;t.i32(24),t.call(a.alloc),t.lset(0),t.lget(0),t.i64(0n),t.store64(0),t.lget(0),t.i64(0n),t.store64(8),t.lget(0),t.i32(0),t.store32(16),t.lget(0),r.push(O([m],t))}{let t=new M;t.lget(0),t.load64(0),t.lset(2),t.lget(0),t.load64(8),t.lset(3),t.lget(2),t.lget(3),t.op(81),t.ifVoid(),t.lget(3),t.i64(0n),t.op(81),t.ifResult(B),t.i64(4n),t.elseOp(),t.lget(3),t.i64(2n),t.op(126),t.end(),t.lset(4),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.call(a.alloc),t.lset(5),t.lget(2),t.i64(0n),t.op(85),t.ifVoid(),t.lget(5),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.call(a.memcpy),t.end(),t.lget(0),t.load32(16),t.op(69),t.op(69),t.ifVoid(),t.lget(0),t.load32(16),t.call(a.free_raw),t.end(),t.lget(0),t.lget(5),t.store32(16),t.lget(0),t.lget(4),t.store64(8),t.end(),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.lget(2),t.i64(1n),t.op(124),t.store64(0),r.push(O([B,B,B,m],t))}{let t=new M;t.lget(0),t.load64(0),r.push(O([],t))}{let t=new M;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(1),t.lget(0),t.load64(0),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),r.push(O([],t))}{let t=new M;Ft(t),t.lget(0),t.lget(0),t.load32(U),t.op(17),t.uleb(s),t.uleb(0),t.lget(0),t.call(a.free_raw),r.push(O([m],t))}return r}function oe(a,e){return e.structs.some(n=>n.name===a)}function le(a,e){return e.enums.some(n=>n.name===a)}function ae(a,e){return a==="String"||a.startsWith("List<")||oe(a,e)||le(a,e)||ie(a)}function fe(a,e){switch(a){case"Int":return B;case"Float":return Ie;case"Bool":return m;case"String":return m;case"Unit":return null;default:return ae(a,e)?m:null}}function me(a,e){return a.structs.find(n=>n.name===e)??null}function Me(a,e){return a.enums.find(n=>n.name===e)??null}function _t(a,e){let n=me(a,e);if(!n)throw new Error(`internal error: unknown struct ${e}`);return Math.max(U,n.fields.length*U)}function Ee(a,e,n){let s=me(a,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.findIndex(t=>t.name===n);if(r<0)throw new Error(`internal error: unknown field ${e}.${n}`);return r*U}function en(a,e,n){let s=me(a,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let r=s.fields.find(t=>t.name===n);if(!r)throw new Error(`internal error: unknown field ${e}.${n}`);return r.type}function St(a,e){let n=Me(a,e);if(!n)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...n.variants.map(r=>r.fields.length));return U*(1+s)}function Lt(a,e){if(a==="Int"||a==="Float"||a==="Bool"||a==="Unit"||a==="String")return null;if(a.startsWith("List<")){let n=z(a);return n===null?`the Wasm back end does not support the type \`${a}\``:Lt(n,e)}return oe(a,e)||le(a,e)||ie(a)?null:`the Wasm back end does not support \`${a}\``}function tn(a){let e=(t,i)=>{throw c("E0401",i,t,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(t,i)=>{let o=Lt(t,a);o&&e(i,o)},s=t=>{switch(t.kind){case"string":case"int":case"float":case"bool":return;case"var":n(t.type,t.pos);return;case"call":n(t.type,t.pos);for(let i of t.args)s(i);return;case"closure":n(t.fnType,t.pos),n(t.type,t.pos);for(let i of t.captures)n(i.type,t.pos),s(i.value);return;case"call_fn":n(t.fnType,t.pos),n(t.type,t.pos),s(t.callee);for(let i of t.args)s(i);return;case"map":case"filter":n(t.fnType,t.pos),n(t.elemType,t.pos),n(t.type,t.pos),t.kind==="map"&&n(t.outType,t.pos),s(t.list),s(t.fn);return;case"fold":n(t.fnType,t.pos),n(t.elemType,t.pos),n(t.accType,t.pos),n(t.type,t.pos),s(t.list),s(t.init),s(t.fn);return;case"print":n(t.argType,t.pos),s(t.arg);return;case"unary":n(t.type,t.pos),n(t.operandType,t.pos),s(t.operand);return;case"binary":n(t.type,t.pos),n(t.operandType,t.pos),s(t.left),s(t.right);return;case"builtin":n(t.type,t.pos);for(let i of t.argTypes)n(i,t.pos);for(let i of t.args)s(i);return;case"struct_lit":n(t.type,t.pos);for(let i of t.fields)n(i.type,t.pos),s(i.value);return;case"field":n(t.type,t.pos),s(t.base);return;case"variant":n(t.type,t.pos);for(let i of t.args)s(i);return;case"match":n(t.scrutineeType,t.pos),n(t.type,t.pos),s(t.scrutinee);for(let i of t.arms){for(let o of i.bindings)n(o.type,t.pos);s(i.body)}return;case"list":n(t.type,t.pos),n(t.elemType,t.pos);for(let i of t.elems)s(i);return;case"index":n(t.baseType,t.pos),n(t.elemType,t.pos),n(t.type,t.pos),s(t.base),s(t.index);return;case"if_expr":n(t.type,t.pos),s(t.cond),s(t.thenExpr),s(t.elseExpr);return;case"push":n(_(t.list),t.pos),n(t.elemType,t.pos),s(t.list),s(t.value);return;case"web":n(t.type,t.pos);for(let i of t.args)s(i);return}},r=t=>{for(let i of t.stmts)switch(i.kind){case"let":n(i.type,i.pos),s(i.init);break;case"assign":n(i.type,i.pos),s(i.value);break;case"field_assign":n(i.fieldType,i.pos),s(i.target),s(i.value);break;case"if":s(i.cond),r(i.then),i.else&&r(i.else);break;case"while":s(i.cond),r(i.body);break;case"for":n(_(i.iterable),i.pos),s(i.iterable),r(i.body);break;case"return":n(i.valueType,i.pos),i.value&&s(i.value);break;case"expr":s(i.expr);break;default:break}};for(let t of a.functions){n(t.returnType,t.pos);for(let i of t.params)n(i.type,t.pos);r(t.body)}}var Ke=class{constructor(e,n){k(this,"fn");k(this,"w",new C);k(this,"locals",[]);k(this,"paramCount");k(this,"scopes",[]);k(this,"scopeVars",[]);k(this,"labels",[]);k(this,"ctx");k(this,"mod");this.fn=e;let r=(e.captures?.length??0)>0?1:0;this.paramCount=r+e.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let t=0;t<e.params.length;t++)this.scopes[0].set(e.params[t].name,r+t);if(e.captures)for(let t=0;t<e.captures.length;t++){let i=e.captures[t],o=this.declareTemp(i.type);this.getLocal(0);let p=U*(2+t);i.type==="Int"?this.w.load64(p):i.type==="Float"?this.w.loadF64(p):this.w.load32(p),this.setLocal(o),this.scopes[0].set(i.name,o)}}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let n=fe(e,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(e,n){let s=fe(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let r=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,r),r}bindVar(e,n){let s=this.bind(e,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}isHeap(e){return ae(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(oe(e,this.mod)||le(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let n=e.length-1;n>=0;n--){let s=e[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let n=this.scopeVars.length-1;n>=e;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let n of e.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=_(e.base);this.w.load32(Ee(this.mod,n,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let n=_(e.base),s=Ee(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=_(e.base),s=Ee(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(e),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let n=this.bindVar(e.name,e.type);this.setLocal(n);return}case"assign":{let n=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.type),this.getLocal(s),this.setLocal(n)}else this.expr(e.value),this.setLocal(n);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let n=this.declareTemp(e.fieldType);this.setLocal(n),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,_(e.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=B,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let r=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:r}),this.op(3,64),this.labels.push({kind:"loop",boundary:r}),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:r}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let t=e.varType;this.isHeap(t)?(this.w.load32(0),this.cloneTop(t)):this.emitLoadAt(t);let i=this.bindVar(e.varName,e.varType);this.setLocal(i);for(let o of e.body.stmts)this.stmt(o);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let n=this.declareTemp(e.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let r=this.labels[s].kind;if(r==="loop"||r==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(e.expr),_(e.expr)!=="Unit"&&(this.isHeap(_(e.expr))?this.dropTop(_(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let n=e.op;if(n==="&&"){this.expr(e.left),this.op(4,m),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(e.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let r=this.declareTemp("String");this.setLocal(r),this.expr(e.right);let t=this.declareTemp("String");if(this.setLocal(t),this.getLocal(r),this.getLocal(t),n==="+"){this.callHelper("concat");let i=this.declareTemp("String");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(t),this.dropTop("String"),this.getLocal(i);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let i=this.declareTemp("Bool");this.setLocal(i),this.getLocal(r),this.dropTop("String"),this.getLocal(t),this.dropTop("String"),this.getLocal(i);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let r={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(r[n]);return}if(s==="Float"){let r={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(r[n]);return}if(s==="Bool"){let r={"==":70,"!=":71};this.op(r[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(e){this.expr(e.scrutinee);let n=this.declareTemp(e.scrutineeType);this.setLocal(n);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let r of e.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(r.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let i=0;i<r.bindings.length;i++){let o=r.bindings[i];this.getLocal(n);let p=U*(1+i);this.isHeap(o.type)?(this.w.load32(p),this.cloneTop(o.type)):(p!==0&&(this.op(65),this.w.sleb(BigInt(p),32),this.op(106)),this.emitLoadAt(o.type));let u=this.bindVar(o.name,o.type);this.setLocal(u)}let t=_(r.body);this.expr(r.body),s===null?(t!=="Unit"&&(this.isHeap(t)?this.dropTop(t):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}builtin(e){let n=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){this.expr(e.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let r=this.declareTemp("Int");this.setLocal(r),this.getLocal(s),this.dropTop(n),this.getLocal(r);return}if(e.name==="str"){if(n==="String"){this.expr(e.args[0]);return}if(n==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(e.name==="float"){if(n==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let r=this.declareTemp("Float");this.setLocal(r),this.getLocal(s),this.dropTop("String"),this.getLocal(r);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(n==="String"){this.expr(e.args[0]);let r=this.declareTemp("String");this.setLocal(r),this.getLocal(r),this.callImport("parse_i64");let t=this.declareTemp("Int");this.setLocal(t),this.getLocal(r),this.dropTop("String"),this.getLocal(t);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}callClosure(e,n,s){this.getLocal(e);for(let r of s)this.getLocal(r.idx);this.getLocal(e),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}emitLoadListElem(e,n,s){this.getLocal(e),this.getLocal(n),this.callHelper("list_at");let r=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(r);let t=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(r),this.w.load32(0),this.cloneTop(s)):(this.getLocal(r),this.emitLoadAt(s)),this.setLocal(t),t}emitPushListElem(e,n,s){this.getLocal(e),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(e){this.expr(e.list);let n=this.declareTemp(_(e.list));this.setLocal(n);let s=-1;e.kind==="fold"&&(s=this.declareTemp(e.accType),this.expr(e.init),this.setLocal(s)),this.expr(e.fn);let r=this.declareTemp(e.fnType);if(this.setLocal(r),e.kind==="map"||e.kind==="filter"){this.callHelper("list_new");let p=this.declareTemp(e.type);this.setLocal(p);let u=this.declareTemp("Int");this.locals[this.locals.length-1]=B,this.op(66),this.w.sleb(0n,64),this.setLocal(u),this.blockVoid(),this.loopVoid(),this.getLocal(u),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let d=this.emitLoadListElem(n,u,e.elemType);if(this.callClosure(r,e.fnType,[{idx:d,type:e.elemType}]),e.kind==="map"){let v=this.declareTemp(e.outType);this.setLocal(v),this.isHeap(e.elemType)&&(this.getLocal(d),this.dropTop(e.elemType)),this.emitPushListElem(p,v,e.outType)}else{let v=this.declareTemp("Bool");this.setLocal(v),this.getLocal(v),this.ifVoid(),this.emitPushListElem(p,d,e.elemType),this.isHeap(e.elemType)&&(this.op(5),this.getLocal(d),this.dropTop(e.elemType)),this.end()}this.getLocal(u),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(u),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(_(e.list)),this.getLocal(p);return}let t=this.declareTemp("Int");this.locals[this.locals.length-1]=B,this.op(66),this.w.sleb(0n,64),this.setLocal(t),this.blockVoid(),this.loopVoid(),this.getLocal(t),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let i=this.emitLoadListElem(n,t,e.elemType);this.callClosure(r,e.fnType,[{idx:s,type:e.accType},{idx:i,type:e.elemType}]);let o=this.declareTemp(e.accType);this.setLocal(o),this.isHeap(e.accType)&&(this.getLocal(s),this.dropTop(e.accType)),this.getLocal(o),this.setLocal(s),this.isHeap(e.elemType)&&(this.getLocal(i),this.dropTop(e.elemType)),this.getLocal(t),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(t),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(r),this.dropTop(e.fnType),this.getLocal(n),this.dropTop(_(e.list)),this.getLocal(s)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(e.name);this.getLocal(n),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let n=[];for(let r of e.args){let t=_(r);this.expr(r);let i=this.declareTemp(t);this.setLocal(i),n.push({idx:i,type:t})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let t=n[r];this.isHeap(t.type)&&(this.getLocal(t.idx),this.dropTop(t.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(e.argType);if(!n)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"struct_lit":{let n=_t(this.mod,e.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s);for(let r of e.fields){let t=r.type;this.expr(r.value);let i=this.declareTemp(t);this.setLocal(i),this.getLocal(s);let o=Ee(this.mod,e.name,r.name);o!==0&&(this.op(65),this.w.sleb(BigInt(o),32),this.op(106)),this.getLocal(i),this.emitStoreAt(t)}this.getLocal(s);return}case"field":{let n=_(e.base),s=en(this.mod,n,e.field),r=Ee(this.mod,n,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),r!==0&&(this.op(65),this.w.sleb(BigInt(r),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let t=this.declareTemp(n);this.setLocal(t),this.isHeap(s)?(this.getLocal(t),this.w.load32(r),this.cloneTop(s)):(this.getLocal(t),s==="Int"?this.w.load64(r):s==="Float"?this.w.loadF64(r):this.w.load32(r));let i=this.declareTemp(s);this.setLocal(i),this.getLocal(t),this.dropTop(n),this.getLocal(i);return}case"variant":{let n=St(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(s),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let r=0;r<e.args.length;r++){let t=e.args[r],i=_(t);this.expr(t);let o=this.declareTemp(i);this.setLocal(o),this.getLocal(s);let p=U*(1+r);this.op(65),this.w.sleb(BigInt(p),32),this.op(106),this.getLocal(o),this.emitStoreAt(i)}this.getLocal(s);return}case"match":this.match(e);return;case"if_expr":{this.expr(e.cond);let n=e.type==="Int"?B:e.type==="Float"?Ie:e.type==="Unit"?64:m;this.op(4,n),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);for(let s of e.elems){let r=e.elemType;this.expr(s);let t=this.declareTemp(r);this.setLocal(t),this.getLocal(n),this.getLocal(t),r==="Int"||(r==="Float"?this.op(189):r==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(e.base);n?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(e.index);let r=this.declareTemp("Int");this.locals[this.locals.length-1]=B,this.setLocal(r),this.emitIndexAddress(s,r);let t=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(t),this.isHeap(e.elemType)){this.getLocal(t),this.w.load32(0),this.cloneTop(e.elemType);let i=this.declareTemp(e.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(i)}else{this.getLocal(t),this.emitLoadAt(e.elemType);let i=this.declareTemp(e.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(i)}return}case"web":{let n=[];for(let r of e.args){let t=_(r);this.expr(r);let i=this.declareTemp(t);this.setLocal(i),n.push({idx:i,type:t})}for(let r of n)this.getLocal(r.idx);this.op(16),this.w.uleb(this.ctx.importIndex(De(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let r=n.length-1;r>=0;r--){let t=n[r];this.isHeap(t.type)&&(this.getLocal(t.idx),this.dropTop(t.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let t of e.captures){this.expr(t.value);let i=this.declareTemp(t.type);this.setLocal(i),n.push({idx:i,type:t.type})}this.op(65),this.w.sleb(BigInt(U*(2+e.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s);let r=this.ctx.closureInfo(e.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(r.drop),32),this.w.store32(U);for(let t=0;t<n.length;t++){let i=e.captures[t];this.getLocal(s);let o=U*(2+t);o!==0&&(this.op(65),this.w.sleb(BigInt(o),32),this.op(106)),this.getLocal(n[t].idx),this.emitStoreAt(i.type)}this.getLocal(s);return}case"call_fn":{this.expr(e.callee);let n=this.declareTemp(e.fnType);this.setLocal(n);let s=[];for(let t of e.args){let i=_(t);this.expr(t);let o=this.declareTemp(i);this.setLocal(o),s.push({idx:o,type:i})}this.callClosure(n,e.fnType,s);let r=null;e.type!=="Unit"&&(r=this.declareTemp(e.type),this.setLocal(r));for(let t=s.length-1;t>=0;t--){let i=s[t];this.isHeap(i.type)&&(this.getLocal(i.idx),this.dropTop(i.type))}this.getLocal(n),this.dropTop(e.fnType),r!==null&&this.getLocal(r);return}case"map":case"filter":case"fold":this.fnBuiltin(e);return;case"push":{let n=_(e.list);this.expr(e.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(e.value);let r=this.declareTemp(e.elemType);this.setLocal(r),this.getLocal(s),this.getLocal(r),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let e=[],n=0;for(;n<this.locals.length;){let t=this.locals[n],i=1;for(;n+i<this.locals.length&&this.locals[n+i]===t;)i++;let o=new C;o.uleb(i),o.byte(t),e.push(o.bytes),n+=i}let s=new C;s.vec(e),s.raw(this.w.bytes),s.byte(11);let r=new C;return r.uleb(s.bytes.length),r.raw(s.bytes),r.bytes}};function Ft(a){a.lget(0),a.op(69),a.ifVoid(),a.op(15),a.end(),a.lget(0),a.i32(X),a.op(107),a.load32(0),a.lset(1),a.lget(1),a.i32(0),a.op(72),a.ifVoid(),a.op(15),a.end(),a.lget(1),a.i32(1),a.op(107),a.lset(1),a.lget(0),a.i32(X),a.op(107),a.lget(1),a.store32(0),a.lget(1),a.ifVoid(),a.op(15),a.end()}function $t(a,e,n,s,r,t,i,o){n==="Int"||n==="Float"?(a.lget(r),a.lget(s),a.load64(t),a.store64(t)):n==="Bool"?(a.lget(r),a.lget(s),a.load32(t),a.store32(t)):oe(n,e)||le(n,e)?(a.lget(r),a.lget(s),a.load32(t),a.call(i(n)),a.store32(t)):(n==="String"||n.startsWith("List<")||ie(n))&&(a.lget(r),a.lget(s),a.load32(t),a.call(o),a.store32(t))}function Nt(a){tn(a);let e=new Set,n=!1,s=!1,r=!1,t=!1,i=new Set,o=new Map,p=[],u=16,d=l=>{let h=o.get(l);if(h!==void 0)return h;let T=new TextEncoder().encode(l),w=4+T.length+1,b=u,L=b+X,F=[];F.push(255,255,255,255),F.push(w&255,w>>>8&255,w>>>16&255,w>>>24&255),F.push(0,0,0,0,0,0,0,0);let V=T.length;F.push(V&255,V>>>8&255,V>>>16&255,V>>>24&255);for(let ce of T)F.push(ce);return F.push(0),o.set(l,L),p.push({ptr:b,bytes:F}),u=b+F.length+7&-8,L},v=d("true"),$=d("false"),x=new Set,I=new Set,f=l=>{if(I.has(l))return;I.add(l),ae(l,a)&&x.add(l);let h=z(l);if(h!==null&&f(h),ie(l)){let b=Pe(l);for(let L of b.params)f(L);f(b.ret)}let T=me(a,l);if(T)for(let b of T.fields)f(b.type);let w=Me(a,l);if(w)for(let b of w.variants)for(let L of b.fields)f(L)},S=new Map,y=l=>{switch(l.kind){case"closure":{let h=a.functions.find(T=>T.name===l.fnName);if(!h)throw new Error(`internal error: closure target ${l.fnName} not found`);S.set(l.fnName,h),f(l.fnType),f(l.type);for(let T of l.captures)f(T.type),y(T.value);return}case"call_fn":f(l.fnType),f(l.type),y(l.callee);for(let h of l.args)y(h);return;case"map":case"filter":f(l.type),f(l.fnType),f(l.elemType),l.kind==="map"&&f(l.outType),y(l.list),y(l.fn);return;case"fold":f(l.type),f(l.fnType),f(l.elemType),f(l.accType),y(l.list),y(l.init),y(l.fn);return;case"string":d(l.value),f("String");return;case"int":f("Int");return;case"float":f("Float");return;case"bool":f("Bool");return;case"var":f(l.type);return;case"print":e.add(l.argType),f(l.argType),y(l.arg);return;case"call":f(l.type),l.args.forEach(y);return;case"unary":f(l.type),f(l.operandType),y(l.operand);return;case"binary":f(l.type),f(l.operandType),y(l.left),y(l.right);return;case"builtin":l.name==="str"&&l.argTypes[0]==="Float"&&(n=!0),l.name==="int"&&l.argTypes[0]==="String"&&(s=!0),l.name==="float"&&l.argTypes[0]==="String"&&(r=!0),l.name==="assert"&&(t=!0),f(l.type);for(let h of l.argTypes)f(h);l.args.forEach(y);return;case"web":i.add(l.op),f(l.type);for(let h of l.args)y(h);return;case"struct_lit":f(l.type);for(let h of l.fields)f(h.type),y(h.value);return;case"field":f(l.type),y(l.base);return;case"variant":f(l.type);for(let h of l.args)y(h);return;case"match":f(l.scrutineeType),f(l.type),y(l.scrutinee);for(let h of l.arms){for(let T of h.bindings)f(T.type);y(h.body)}return;case"list":f(l.type),f(l.elemType);for(let h of l.elems)y(h);return;case"index":f(l.baseType),f(l.elemType),f(l.type),y(l.base),y(l.index);return;case"if_expr":f(l.type),y(l.cond),y(l.thenExpr),y(l.elseExpr);return;case"push":f(_(l.list)),f(l.elemType),y(l.list),y(l.value);return}},P=l=>{for(let h of l.stmts)switch(h.kind){case"let":f(h.type),y(h.init);break;case"assign":f(h.type),y(h.value);break;case"field_assign":f(h.fieldType),y(h.target),y(h.value);break;case"if":y(h.cond),P(h.then),h.else&&P(h.else);break;case"while":y(h.cond),P(h.body);break;case"for":f(_(h.iterable)),f(h.varType),y(h.iterable),P(h.body);break;case"return":f(h.valueType),h.value&&y(h.value);break;case"expr":y(h.expr);break;default:break}};for(let l of a.structs)for(let h of l.fields)f(h.type);for(let l of a.enums)for(let h of l.variants)for(let T of h.fields)f(T);for(let l of a.functions){f(l.returnType);for(let h of l.params)f(h.type);if(l.captures)for(let h of l.captures)f(h.type);P(l.body)}let j=[],H=new Map,N=(l,h)=>{let T=`${l.join(",")}=>${h.join(",")}`,w=H.get(T);if(w!==void 0)return w;let b=j.length;return j.push({params:l,results:h}),H.set(T,b),b},te=[],xe=new Map,Ye=new Map,pe=(l,h,T)=>{let w=N(h,T);Ye.set(l,te.length),te.push({mod:"env",name:l,typeIdx:w})};for(let l of["Int","Float","Bool","String"]){if(!e.has(l))continue;let h=Yt[l];pe(h.name,h.params,h.results),xe.set(l,h.name)}n&&pe("str_f64",[Ie],[m]),s&&pe("parse_i64",[m],[B]),r&&pe("parse_f64",[m],[Ie]),t&&pe("assert_fail",[m,B],[]);for(let l of yt){if(!i.has(l))continue;let h=re[l],T=L=>L==="String"?m:L==="Node"?B:0,w=h.params.map(T),b=h.ret==="Unit"?[]:[T(h.ret)];pe(De(l),w,b)}let Qe=te.length,et={alloc:N([m],[m]),free_raw:N([m],[]),retain:N([m],[m]),drop_string:N([m],[]),memcpy:N([m,m,m],[]),concat:N([m,m],[m]),eq:N([m,m],[m]),from_i64:N([B],[m]),from_bool:N([m],[m]),list_new:N([],[m]),list_push:N([m,B],[]),list_len:N([m],[B]),list_at:N([m,B],[m]),drop_closure:N([m],[])},A={};Be.forEach((l,h)=>{A[l]=Qe+h});let ye=[...x].filter(l=>l!=="String"&&!ie(l)).sort(),tt=Qe+Be.length,Oe=new Map;Oe.set("String",A.drop_string),ye.forEach((l,h)=>Oe.set(l,tt+h));let be=l=>{if(ie(l))return A.drop_closure;let h=Oe.get(l);if(h===void 0)throw new Error(`internal error: no drop function for ${l}`);return h},ke=[...a.structs.map(l=>l.name),...a.enums.map(l=>l.name)],nt=tt+ye.length,st=new Map;ke.forEach((l,h)=>st.set(l,nt+h));let Ve=l=>{let h=st.get(l);if(h===void 0)throw new Error(`internal error: no clone function for ${l}`);return h},At=ye.length+ke.length,rt=nt+ke.length,it=new Map,we=new Map;for(let l=0;l<a.functions.length;l++){let h=a.functions[l],T=[];(h.captures?.length??0)>0&&T.push(m);for(let b of h.params){let L=fe(b.type,a);if(L===null)throw new Error(`internal error: bad parameter type in ${h.name}`);T.push(L)}let w=fe(h.returnType,a);it.set(h.name,N(T,w===null?[]:[w])),we.set(h.name,rt+l)}let Se=[],at=new Map,ot=new Map,ne=[],lt=rt+a.functions.length,Dt=N([m],[]);for(let l of S.values()){let h=`fn(${l.params.map(Ue=>Ue.type).join(",")})->${l.returnType}`,T=[m];for(let Ue of l.params){let ht=fe(Ue.type,a);if(ht===null)throw new Error(`internal error: bad closure parameter type in ${l.name}`);T.push(ht)}let w=fe(l.returnType,a);ot.set(h,N(T,w===null?[]:[w]));let b=null,L=null;(l.captures?.length??0)===0&&(b=lt++,L=N(T,w===null?[]:[w]));let F=lt++,V=(l.captures?.length??0)>0?we.get(l.name):b,ce=ne.length;ne.push(V);let Re=ne.length;ne.push(F),at.set(l.name,{call:ce,drop:Re}),Se.push({target:l,wrapperIdx:b,dropIdx:F,wrapperTypeIdx:L,fnType:h})}let pt=u+7&-8,Ht=Math.max(1,Math.ceil((pt+4096)/65536)),K=[];{let l=new C;l.uleb(j.length);for(let h of j){l.byte(96),l.uleb(h.params.length);for(let T of h.params)l.byte(T);l.uleb(h.results.length);for(let T of h.results)l.byte(T)}K.push({id:1,data:l.bytes})}if(te.length>0){let l=new C;l.uleb(te.length);for(let h of te)l.str(h.mod),l.str(h.name),l.byte(0),l.uleb(h.typeIdx);K.push({id:2,data:l.bytes})}{let l=new C,h=Se.reduce((b,L)=>b+(L.wrapperIdx!==null?1:0)+1,0);l.uleb(Be.length+At+a.functions.length+h);for(let b of Be)l.uleb(et[b]);let T=N([m],[]);for(let b=0;b<ye.length;b++)l.uleb(T);let w=N([m],[m]);for(let b=0;b<ke.length;b++)l.uleb(w);for(let b of a.functions)l.uleb(it.get(b.name));for(let b of Se)b.wrapperIdx!==null&&l.uleb(b.wrapperTypeIdx),l.uleb(T);K.push({id:3,data:l.bytes})}{let l=new C;l.uleb(1),l.byte(112),l.byte(0),l.uleb(ne.length),K.push({id:4,data:l.bytes})}{let l=new C;l.uleb(1),l.byte(0),l.uleb(Ht),K.push({id:5,data:l.bytes})}{let l=new C;l.uleb(2),l.byte(m),l.byte(1),l.byte(65),l.sleb(BigInt(pt),32),l.byte(11),l.byte(m),l.byte(1),l.byte(65),l.sleb(0n,32),l.byte(11),K.push({id:6,data:l.bytes})}{let l=a.functions.filter(T=>!T.name.includes("$")&&!T.name.startsWith("__mod")),h=new C;h.uleb(l.length+2);for(let T of l)h.str(T.name),h.byte(0),h.uleb(we.get(T.name));h.str("memory"),h.byte(2),h.uleb(0),h.str("__vel_alloc"),h.byte(0),h.uleb(A.alloc),K.push({id:7,data:h.bytes})}if(ne.length>0){let l=new C;l.uleb(1),l.uleb(0),l.byte(65),l.sleb(0n,32),l.byte(11),l.uleb(ne.length);for(let h of ne)l.uleb(h);K.push({id:9,data:l.bytes})}let Le=[];for(let l of ye){let h=new M;if(Ft(h),oe(l,a))me(a,l).fields.forEach((F,V)=>{ae(F.type,a)&&(h.lget(0),h.load32(V*U),h.call(be(F.type)))}),h.lget(0),h.call(A.free_raw);else if(le(l,a)){let L=Me(a,l);h.lget(0),h.load32(0),h.lset(2),L.variants.forEach((F,V)=>{F.fields.length!==0&&(h.lget(2),h.i32(V),h.op(70),h.ifVoid(),F.fields.forEach((ce,Re)=>{ae(ce,a)&&(h.lget(0),h.load32(U*(1+Re)),h.call(be(ce)))}),h.end())}),h.lget(0),h.call(A.free_raw)}else{let L=z(l);h.lget(0),h.load64(0),h.lset(2),h.lget(0),h.load32(16),h.lset(3),ae(L,a)&&(h.i64(0n),h.lset(4),h.blockVoid(),h.loopVoid(),h.lget(4),h.lget(2),h.op(89),h.brIf(1),h.lget(3),h.lget(4),h.i64(8n),h.op(126),h.op(167),h.op(106),h.load32(0),h.call(be(L)),h.lget(4),h.i64(1n),h.op(124),h.lset(4),h.br(0),h.end(),h.end()),h.lget(3),h.ifVoid(),h.lget(3),h.call(A.free_raw),h.end(),h.lget(0),h.call(A.free_raw)}let T=le(l,a),w=!oe(l,a)&&!le(l,a),b=[m];T&&b.push(m),w&&b.push(B,m,B),Le.push(O(b,h))}for(let l of ke){let h=new M;if(oe(l,a)){let T=me(a,l);h.i32(_t(a,l)),h.call(A.alloc),h.lset(1),T.fields.forEach((w,b)=>{$t(h,a,w.type,0,1,b*U,Ve,A.retain)}),h.lget(1),Le.push(O([m],h))}else{let T=Me(a,l);h.i32(St(a,l)),h.call(A.alloc),h.lset(1),h.lget(1),h.lget(0),h.load32(0),h.store32(0),h.lget(0),h.load32(0),h.lset(2),T.variants.forEach((w,b)=>{w.fields.length!==0&&(h.lget(2),h.i32(b),h.op(70),h.ifVoid(),w.fields.forEach((L,F)=>{$t(h,a,L,0,1,U*(1+F),Ve,A.retain)}),h.end())}),h.lget(1),Le.push(O([m,m],h))}}{let l=new C,h=[];h.push(...Qt(A,v,$,et.free_raw)),h.push(...Le);let T={mod:a,fnIndex:w=>{let b=we.get(w);if(b===void 0)throw new Error(`internal error: unknown function ${w}`);return b},importIndex:w=>{let b=Ye.get(w);if(b===void 0)throw new Error(`internal error: missing import ${w}`);return b},helperIndex:w=>A[w],dropIndex:be,cloneIndex:Ve,literalPtr:w=>{let b=o.get(w);if(b===void 0)throw new Error("internal error: missing string literal");return b},importNames:xe,fnTypeIndex:w=>{let b=ot.get(w);if(b===void 0)throw new Error(`internal error: no closure type for ${w}`);return b},closureInfo:w=>{let b=at.get(w);if(!b)throw new Error(`internal error: no closure entry for ${w}`);return b}};for(let w of a.functions){let b=new Ke(w,T);b.block(w.body),h.push(b.finish())}for(let w of Se){if(w.wrapperIdx!==null){let F=new M;for(let V=0;V<w.target.params.length;V++)F.lget(1+V);F.call(we.get(w.target.name)),h.push(O([],F))}let b=new M,L=w.target.captures??[];for(let F=0;F<L.length;F++){let V=L[F];ae(V.type,a)&&(b.lget(0),b.load32(U*(2+F)),b.call(be(V.type)))}h.push(O([],b))}l.vec(h),K.push({id:10,data:l.bytes})}{let l=new C;l.uleb(p.length);for(let h of p)l.byte(0),l.byte(65),l.sleb(BigInt(h.ptr),32),l.byte(11),l.vec(h.bytes.map(T=>[T]));K.push({id:11,data:l.bytes})}let he=new C;he.raw([0,97,115,109]),he.raw([1,0,0,0]);for(let l of K)he.byte(l.id),he.uleb(l.data.length),he.raw(l.data);return new Uint8Array(he.bytes)}var Ge=class{constructor(e){k(this,"res");k(this,"functions",[]);k(this,"instances",new Set);this.res=e}irTypeFrom(e){let n=Z(e);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":case"Enum":return n.name;case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${g(n)} to IR`)}}irType(e,n){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(J(e,n))}typeKey(e){return g(Z(e))}matchPattern(e,n,s){let r=E(e),t=Z(n);if(r.kind==="Param"){s.set(r.name,t);return}if(r.kind==="List"&&t.kind==="List"&&this.matchPattern(r.elem,t.elem,s),r.kind==="Fn"&&t.kind==="Fn"){for(let i=0;i<r.params.length&&i<t.params.length;i++)this.matchPattern(r.params[i],t.params[i],s);this.matchPattern(r.ret,t.ret,s)}}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(r=>({name:r.name,type:this.irTypeFrom(r.type)}))});let n=[];for(let s of this.res.enums.values())n.push({name:s.name,variants:s.variants.map(r=>({name:r.name,fields:r.fields.map(t=>this.irTypeFrom(t))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return{functions:this.functions,structs:e,enums:n}}buildFunction(e,n,s){let r=e.params.map((p,u)=>({name:e.paramNames[u],type:this.irType(p,s)})),t=this.irType(e.returnType,s),i=this.block(e.decl.body,s),o={name:n,params:r,returnType:t,body:i,pos:e.decl.name.pos};return e.captures.length>0&&(o.captures=e.captures.map(p=>({name:p.name,type:this.irType(p.type,s)}))),o}instantiate(e,n,s){let r=`${e.name}$${n.map(o=>this.typeKey(o)).join("$")}`;if(this.instances.has(r))return r;this.instances.add(r);let t=new Map;e.typeParams.forEach((o,p)=>t.set(o,Z(n[p])));let i={name:r,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(i),Object.assign(i,this.buildFunction(e,r,t)),r}block(e,n){return{stmts:e.stmts.filter(s=>s.kind!=="nested_fn").map(s=>this.stmt(s,n))}}ifStmt(e,n){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,n):s={stmts:[this.ifStmt(e.else,n)]}),{kind:"if",cond:this.expr(e.cond,n),then:this.block(e.then,n),else:s,pos:e.pos}}stmt(e,n){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,n);return{kind:"let",name:e.name.name,mutable:e.kind==="var",type:_(s),init:s,pos:e.name.pos}}case"assign":{let s=this.expr(e.value,n),r=e.target;if(r.kind==="field"){let t=this.expr(r,n);return{kind:"field_assign",target:t,field:r.field.name,fieldType:_(t),value:s,pos:e.pos}}if(r.kind!=="ident")throw new Error("internal error: bad assignment target");return{kind:"assign",name:r.name,type:_(s),value:s,pos:e.pos}}case"if":return this.ifStmt(e,n);case"while":return{kind:"while",cond:this.expr(e.cond,n),body:this.block(e.body,n),pos:e.pos};case"for":{let s=this.expr(e.iterable,n),r=z(_(s));if(r===null)throw new Error("internal error: for loop over a non-list");return{kind:"for",varName:e.name.name,varType:r,iterable:s,body:this.block(e.body,n),pos:e.pos}}case"return":{if(!e.value)return{kind:"return",value:null,valueType:"Unit",pos:e.pos};let s=this.expr(e.value,n);return{kind:"return",value:s,valueType:_(s),pos:e.pos}}case"break":return{kind:"break",pos:e.pos};case"continue":return{kind:"continue",pos:e.pos};case"expr_stmt":return{kind:"expr",expr:this.expr(e.expr,n),pos:e.pos};case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,n){return this.irType(this.res.exprTypes.get(e),n)}instantiateCall(e,n,s){let r=this.res.callTargets.get(e),t=new Map;for(let o=0;o<r.params.length;o++){let p=J(this.res.exprTypes.get(e.args[o]),s);this.matchPattern(r.params[o],p,t)}let i=r.typeParams.map(o=>{let p=t.get(o);if(!p)throw new Error(`internal error: cannot infer type parameter ${o} of ${r.name}`);return Z(p)});return this.instantiate(r,i,e.pos)}makeClosure(e,n,s,r){let t=e.captures.map(i=>{let o=this.irType(i.type,r);return{name:i.name,type:o,value:{kind:"var",name:i.name,type:o,pos:s}}});return{kind:"closure",fnName:e.name,fnType:n,captures:t,type:n,pos:s}}expr(e,n){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":{let s=this.res.fnRefs.get(e);return s?this.makeClosure(s,this.exprType(e,n),e.pos,n):{kind:"var",name:e.name,type:this.exprType(e,n),pos:e.pos}}case"method_call":{let s=this.res.methodCalls.get(e),r=this.expr(e.base,n),t=e.args.map(i=>this.expr(i,n));return{kind:"call",name:s.name,args:[r,...t],type:this.exprType(e,n),pos:e.pos}}case"call":{if(e.callee==="print"){let p=this.expr(e.args[0],n);return{kind:"print",arg:p,argType:_(p),pos:e.pos}}if(e.callee==="push"){let p=this.expr(e.args[0],n),u=this.expr(e.args[1],n),d=z(_(p));if(d===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:p,value:u,elemType:d,pos:e.pos}}if(e.callee==="len"||e.callee==="str"||e.callee==="to_string"||e.callee==="int"||e.callee==="float"||e.callee==="assert"){let p=e.args.map(u=>this.expr(u,n));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:p,argTypes:p.map(u=>_(u)),type:this.exprType(e,n),pos:e.pos}}if(e.callee==="map"||e.callee==="filter"){let p=this.expr(e.args[0],n),u=this.expr(e.args[1],n),d=_(u),v=z(_(p));if(v===null)throw new Error("internal error: map/filter over a non-list");let $=this.exprType(e,n);if(e.callee==="map"){let x=Pe(d).ret;return{kind:"map",list:p,fn:u,fnType:d,elemType:v,outType:x,type:$,pos:e.pos}}return{kind:"filter",list:p,fn:u,fnType:d,elemType:v,type:$,pos:e.pos}}if(e.callee==="fold"){let p=this.expr(e.args[0],n),u=this.expr(e.args[1],n),d=this.expr(e.args[2],n),v=_(d),$=z(_(p));if($===null)throw new Error("internal error: fold over a non-list");let x=_(u);return{kind:"fold",list:p,init:u,fn:d,fnType:v,elemType:$,accType:x,type:this.exprType(e,n),pos:e.pos}}let s=e.args.map(p=>this.expr(p,n)),r=this.res.webCalls.get(e);if(r!==void 0)return{kind:"web",op:r,args:s,type:this.exprType(e,n),pos:e.pos};let t=this.res.valueCalls.get(e);if(t!==void 0){let p=this.irType(t,n);return{kind:"call_fn",callee:{kind:"var",name:e.callee,type:p,pos:e.calleePos},fnType:p,args:s,type:this.exprType(e,n),pos:e.pos}}let i=this.res.callTargets.get(e);if(i.captures.length>0){let p=this.irType({kind:"Fn",params:i.params,ret:i.returnType},n);return{kind:"call_fn",callee:this.makeClosure(i,p,e.calleePos,n),fnType:p,args:s,type:this.exprType(e,n),pos:e.pos}}return{kind:"call",name:i.typeParams.length>0?this.instantiateCall(e,s,n):i.name,args:s,type:this.exprType(e,n),pos:e.pos}}case"unary":{let s=this.expr(e.operand,n);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,n),operandType:_(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,n),r=this.expr(e.right,n),t=this.res.tensorBinary.get(e);if(t!==void 0){let i=t==="scale_rev";return{kind:"call",name:de+(i?"scale":t),args:i?[r,s]:[s,r],type:this.exprType(e,n),pos:e.pos}}return{kind:"binary",op:e.op,left:s,right:r,type:this.exprType(e,n),operandType:_(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),r=e.fields.map(t=>{let i=s.fields.find(o=>o.name===t.name.name);return{name:t.name.name,type:this.irType(i.type,n),value:this.expr(t.value,n)}});return{kind:"struct_lit",name:e.structName,fields:r,type:e.structName,pos:e.pos}}case"field":return{kind:"field",base:this.expr(e.base,n),field:e.field.name,type:this.exprType(e,n),pos:e.pos};case"variant":{let r=this.res.enums.get(e.enumName).variants.findIndex(i=>i.name===e.variant.name),t=e.args.map(i=>this.expr(i,n));return{kind:"variant",enumName:e.enumName,variant:e.variant.name,variantIndex:r,args:t,type:e.enumName,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,n),r=_(s),t=this.res.enums.get(r),i=e.arms.map(o=>{let p=t.variants.findIndex(v=>v.name===o.pattern.variant.name),u=t.variants[p],d=o.pattern.bindings.map((v,$)=>({name:v.name,type:this.irType(u.fields[$],n)}));return{variant:u.name,variantIndex:p,bindings:d,body:this.expr(o.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:r,arms:i,type:this.exprType(e,n),pos:e.pos}}case"list":{let s=this.exprType(e,n),r=z(s);if(r===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(t=>this.expr(t,n)),elemType:r,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,n),r=this.expr(e.index,n),t=_(s),i=z(t);if(i===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:r,baseType:t,elemType:i,type:this.exprType(e,n),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,n),r=this.expr(e.thenExpr,n),t=this.expr(e.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:r,elseExpr:t,type:this.exprType(e,n),pos:e.pos}}case"interp":{let s=[];for(let t of e.parts)if(typeof t=="string")s.push({kind:"string",value:t,pos:e.pos});else{let i=this.expr(t,n);_(i)==="String"?s.push(i):s.push({kind:"builtin",name:"str",args:[i],argTypes:[_(i)],type:"String",pos:t.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let r=s[0];for(let t=1;t<s.length;t++){let i=s[t];r={kind:"binary",op:"+",left:r,right:i,type:"String",operandType:"String",pos:e.pos}}return r}}}};function Pt(a){return new Ge(a).build()}function ze(a){return!1}function Bt(a){throw new Error("file imports are not available in the browser playground")}function $e(...a){let e="";for(let s of a)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(e.startsWith("/")?"/":"")+n.join("/")}function ge(a){let e=a.lastIndexOf("/");return e<0?".":e===0?"/":a.slice(0,e)}function _e(a){let e=a.lastIndexOf("/");return e<0?a:a.slice(e+1)}function Mt(a){return String(a).replace(/^file:\/\//,"")}var nn={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function sn(a){return nn[a]}function Ct(a,e){let n=[],s=e.length,r=0,t=1,i=1,o=()=>({file:a,line:t,col:i,offset:r}),p=()=>{let d=e[r];return r+=1,d===`
`?(t+=1,i=1):i+=1,d},u=(d,v,$,x,I)=>{let f={kind:d,text:e.slice(x,r),line:v,col:$,offset:x,endOffset:r,endCol:i};I!==void 0&&(f.str=I),n.push(f)};for(;r<s;){let d=e[r];if(d===" "||d==="	"||d==="\r"){p();continue}if(d===`
`){let I=t,f=i,S=r;p(),u("newline",I,f,S);continue}if(d==="/"&&e[r+1]==="/"){for(;r<s&&e[r]!==`
`;)p();continue}if(d==="/"&&e[r+1]==="*"){let I=o();p(),p();let f=!1;for(;r<s;){if(e[r]==="*"&&e[r+1]==="/"){p(),p(),f=!0;break}p()}if(!f)throw c("E0104","unterminated block comment",I,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(d)){let I=t,f=i,S=r;for(;r<s&&/[A-Za-z0-9_]/.test(e[r]);)p();let y=e.slice(S,r),P=sn(y);u(P??"ident",I,f,S);continue}if(/[0-9]/.test(d)){let I=t,f=i,S=r,y=!1,P=()=>{for(;r<s&&/[0-9_]/.test(e[r]);)p()};if(P(),e[r]==="."&&/[0-9]/.test(e[r+1]??"")&&(y=!0,p(),P()),e[r]==="e"||e[r]==="E"){let H=e[r+1]??"",N=e[r+2]??"";(/[0-9]/.test(H)||(H==="+"||H==="-")&&/[0-9]/.test(N))&&(y=!0,p(),(e[r]==="+"||e[r]==="-")&&p(),P())}if(r<s&&/[A-Za-z_]/.test(e[r]))throw c("E0105","invalid number literal",{file:a,line:I,col:f,offset:S},r-S,"numbers cannot contain letters; use `_` to separate digits");let j=e.slice(S,r);if(/__|^_|_$|_\.|\._/.test(j))throw c("E0105","invalid number literal",{file:a,line:I,col:f,offset:S},j.length,"`_` can only separate digits");u(y?"float":"int",I,f,S);continue}if(d==='"'){let I=t,f=i,S=r;p();let y="",P=!1;for(;r<s;){let j=e[r];if(j==='"'){p(),P=!0;break}if(j===`
`)break;if(j==="\\"){let H=t,N=i,te=r;if(p(),r>=s)break;let xe=p();switch(xe){case"{":y+="\uE001";break;case"}":y+="\uE002";break;case"n":y+=`
`;break;case"t":y+="	";break;case"r":y+="\r";break;case"\\":y+="\\";break;case'"':y+='"';break;case"0":y+="\0";break;default:throw c("E0103",`invalid escape sequence \`\\${xe}\``,{file:a,line:H,col:N,offset:te},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}y+=p()}if(!P)throw c("E0102","unterminated string literal",{file:a,line:I,col:f,offset:S},1,'add a closing `"` on the same line');u("string",I,f,S,y);continue}let v=e.slice(r,r+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(v)){let I=t,f=i,S=r;p(),p(),u(v,I,f,S);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#"].includes(d)){let I=t,f=i,S=r;p(),u(d,I,f,S);continue}throw c("E0101",`unexpected character \`${d}\``,o(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:t,col:i,offset:r,endOffset:r,endCol:i}),n}var Ot=["pub"];function q(a,e){return a==="eof"?"end of file":a==="newline"?"end of line":a==="string"?"a string":a==="ident"?`\`${e}\``:`\`${e}\``}var Ce=class{constructor(e,n){k(this,"tokens");k(this,"i",0);k(this,"file");k(this,"noStructLit",!1);this.file=e,this.tokens=Ct(e,n)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,n,s){let r=this.peek();if(r.kind===e)return this.advance();throw c("E0201",`expected ${n}, found ${q(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length),s)}expectIdent(e){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw Ot.includes(n.kind)||n.kind==="match"?c("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):c("E0201",`expected ${e}, found ${q(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let e=[],n=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw c("E0202",`expected a newline after the import, found ${q(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,r=null;for(;this.check("#");){let i=this.advance();r=this.posOf(i),this.expect("[","`[` after `#`");let o=this.peek();if(o.kind!=="ident"||o.text!=="test")throw c("E0202",`unknown attribute \`${o.text}\``,this.posOf(o),Math.max(1,o.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let t=this.peek();if(t.kind==="fn"){let i=this.parseFn();s&&(i.test=!0),n.push(i)}else if(t.kind==="struct"){if(s)throw c("E0202","`#[test]` can only mark a function",r??this.posOf(t),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(t.kind==="enum"){if(s)throw c("E0202","`#[test]` can only mark a function",r??this.posOf(t),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?c("E0202","`#[test]` can only mark a function",r??this.posOf(t),4,"put `#[test]` above a top-level `fn`"):t.kind==="import"?c("E0203","imports must come before other items",this.posOf(t),t.text.length,"move all `import` lines to the top of the file"):t.kind==="as"?c("E0203","`as` is only used in `import name as alias`",this.posOf(t),t.text.length):Ot.includes(t.kind)?c("E0203",`\`${t.text}\` declarations are planned and not supported yet`,this.posOf(t),t.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):c("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(t),Math.max(1,t.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let i=this.peek();throw c("E0202",`expected a newline after the declaration, found ${q(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}this.skipSeparators()}return{imports:e,items:n}}parseImport(){let e=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=null;return this.check("as")&&(this.advance(),s=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:s,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw c("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let t=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let i=this.parseType();if(s.push({name:t,type:i,pos:t.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let o=this.peek();throw c("E0202",`expected \`,\` or a newline after the field, found ${q(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let r=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseEnum(){let e=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw c("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let t=this.expectIdent("a variant name"),i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:t,fields:i,pos:t.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let o=this.peek();throw c("E0202",`expected \`,\` or a newline after the variant, found ${q(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let r=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:r.offset}}parseFn(){let e=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let p=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let u=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:p,type:u,pos:p.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let t=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let p=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let u=this.parseType();if(t.push({name:p,type:u,pos:p.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let i=null;this.match("->")&&(this.skipNewlines(),i=this.parseType()),this.skipNewlines();let o=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:r,params:t,returnType:i,body:o,pos:this.posOf(e),endCol:o.endCol}}parseType(){let e=this.peek();if(e.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let t=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let i=this.parseType();return{name:"fn",args:t,fnReturn:i,pos:this.posOf(e),endCol:e.endCol}}if(e.kind!=="ident")throw c("E0201",`expected a type, found ${q(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[e.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),r=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:r,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw c("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let r=this.parseStmt();if(n.push(r),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let t=this.peek();throw c("E0202",`expected a newline or \`;\` after the statement, found ${q(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw c("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw c("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.parseExpr();return{kind:"assign",target:s,value:r,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let r=this.advance(),t={name:r.text,pos:this.posOf(r),endCol:r.endCol};this.advance();let i={kind:"field",base:s,field:t,pos:this.posOf(e)},o=this.parseExpr();return{kind:"assign",target:i,value:o,pos:this.posOf(e)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let e=this.expect("for","`for`"),n=this.expectIdent("a loop variable name");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let r;try{r=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let t=this.parseBlock();return{kind:"for",name:n,iterable:r,body:t,pos:this.posOf(e),endCol:e.endCol}}parseLet(){let e=this.advance(),n=this.expectIdent("a variable name"),s=null;this.match(":")&&(this.skipNewlines(),s=this.parseType()),this.expect("=",`\`=\` and a value after \`${e.text} ${n.name}\``,`write \`${e.text} ${n.name} = <value>\``);let r=this.parseExpr();return{kind:e.kind==="var"?"var":"let",name:n,type:s,init:r,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),r=null,t=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?r=this.parseIf():r=this.parseBlock()):this.i=t,{kind:"if",cond:n,then:s,else:r,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,n)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,n)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(n.text,e,s,n)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(n.text,e,s,n)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(n.text,e,s,n)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(n.text,e,s,n)}return e}binary(e,n,s,r){return{kind:"binary",op:e,left:n,right:s,pos:n.pos,opPos:this.posOf(r)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:e.kind,operand:n,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){if(this.advance(),e.kind!=="ident")throw c("E0202","only named functions can be called in v0.1",e.pos,1,"call a function by its name, for example `f(x)`");let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list"),e={kind:"call",callee:e.name,args:n,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};continue}if(this.check(".")){this.advance();let n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=r}this.expect(")","`)` to close the method argument list"),e={kind:"method_call",base:e,method:n,args:s,pos:e.pos};continue}e={kind:"field",base:e,field:n,pos:e.pos};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),n=[this.tokens[this.i-1]];this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`");let s=this.expectIdent("a variant name"),r=[e.name,s.name];for(;this.check("::");)this.advance(),s=this.expectIdent("a variant name"),r.push(s.name);let t=s,i={name:r.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol},o=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),o.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:i,variant:t,bindings:o,pos:i.pos}}parseMatch(){let e=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw c("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let t=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let i=this.parseExpr();if(s.push({pattern:t,body:i,pos:t.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let o=this.peek();throw c("E0202",`expected \`,\` or a newline after the match arm, found ${q(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let r=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(e),closeOffset:r.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,n,s){this.expect("{","`{` to start the struct literal");let r=[],t=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let o=this.parseExpr();if(r.push({name:i,value:o}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=t}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:n,fields:r,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),r=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=r,c("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let t;return this.check("if")?t=this.parseIfExpr():t=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:t,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw c("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw c("E0202",`an \`if\` expression branch holds one expression, found ${q(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(e){let n=e.str??"",s=this.posOf(e),r=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let t=[],i="",o=0,p=()=>{i.length>0&&(t.push(i),i="")};for(;o<n.length;){let u=n[o];if(u==="\uE001"){i+="{",o+=1;continue}if(u==="\uE002"){i+="}",o+=1;continue}if(u==="{"){p();let d=o;o+=1;let v=1,$=null,x=!1;for(;o<n.length&&v>0;){let S=n[o];if($!==null)x?x=!1:S==="\\"?x=!0:S===$&&($=null);else if(S==='"'||S==="'")$=S;else if(S==="{")v+=1;else if(S==="}"&&(v-=1,v===0))break;o+=1}if(v!==0)throw c("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let I=n.slice(d+1,o);if(I.trim().length===0)throw c("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let f=rn(e.line,e.col,I);t.push(f),o+=1;continue}if(u==="}"){i+="}",o+=1;continue}i+=u,o+=1}return p(),t.length===1&&typeof t[0]=="string"?{kind:"string",value:t[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:t,pos:s,endCol:e.endCol}}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let n=e.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw c("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw c("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let n=Number(e.text.replace(/_/g,""));if(!Number.isFinite(n))throw c("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:n,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let n=[e];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw c("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(p=>p.text),r=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),r,n[n.length-1].endCol);let i=this.check("(")?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:r,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:i,pos:r};let o=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:r,variant:{name:o.text,pos:this.posOf(o),endCol:o.endCol},args:i,pos:r}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):{kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(e)}}case"(":{this.advance();let n=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let s=this.parseExpr();return this.skipNewlines(),this.expect(")","`)` to close the expression"),s}finally{this.noStructLit=n}}default:throw c("E0202",`expected an expression, found ${q(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function Xe(a,e){return new Ce(a,e).parseProgram()}function rn(a,e,n){let s=new Ce("<interpolation>",n);s.skipNewlines();let r=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let t=s.peek();throw c("E0202",`unexpected ${q(t.kind,t.text)} in an interpolated expression`,{file:"<interpolation>",line:a,col:e,offset:0},Math.max(1,t.text.length))}return r}var Vt=$e(ge(Mt("file:///velith/compiler/src/modules.ts")),"../../stdlib"),an=new Set(["tensor","nn"]);function on(a,e){return a==="."||a===""||a==="/"?e:`${a.replace(/\/+$/,"")}/${e}`}var Ze=class{constructor(e={}){k(this,"cache",new Map);k(this,"loading",new Map);k(this,"stack",[]);k(this,"completed",[]);k(this,"counter",0);k(this,"rootPath","");k(this,"builtinWeb",null);k(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let n=this.options.files;if(n){let s=n.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:ze(e)}stdlibNameForPath(e){let n=_e(e);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?ge(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:ge(e)!==Vt?null:an.has(s)?s:null}loadRoot(e,n){let s=this.virtual?e:$e(e);this.rootPath=s;let r=Xe(e,n);this.loadModule(r,s,e,!0);let t=[];for(let i of this.completed)t.push(...i.items);return{imports:[],items:t}}loadModule(e,n,s,r){let t=this.cache.get(n);if(t)return t;this.loading.has(n)&&this.cycleError(e,n);let i=this.stdlibNameForPath(n),o=r?"":i!==null?`__std_${i}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let p=new Map;for(let x of e.imports){let I=x.alias?x.alias.name:x.module.name;if(p.has(I))throw c("E0406",`module alias \`${I}\` is imported more than once`,x.alias?x.alias.pos:x.module.pos,I.length,"give each import a different alias");if(x.module.name==="web"){p.set(I,{alias:I,pos:x.pos,module:this.webModule()});continue}let f=this.virtual?on(ge(n),`${x.module.name}.vel`):$e(ge(n),`${x.module.name}.vel`);if(!this.fileExists(f))if(this.virtual)this.options.stdlib?.has(x.module.name)&&(f=`stdlib/${x.module.name}.vel`);else{let H=$e(Vt,`${x.module.name}.vel`);ze(H)&&(f=H)}let S=this.loading.get(f);if(S!==void 0){let H=[...this.stack.slice(S),f].map(N=>_e(N)).join(" -> ");throw c("E0406",`circular import: ${H}`,x.module.pos,x.module.name.length,"remove one import from the cycle")}if(!this.fileExists(f))throw c("E0406",`cannot find module file \`${x.module.name}.vel\``,x.module.pos,x.module.name.length,`looked next to \`${_e(s)}\` and in stdlib/; create the file or fix the import name`);let y;try{y=this.virtual?this.virtualSource(f)??"":Bt(f,"utf8")}catch{throw c("E0406",`cannot read module file \`${f}\``,x.module.pos,x.module.name.length)}let P=Xe(f,y),j=this.loadModule(P,f,f,!1);p.set(I,{alias:I,pos:x.pos,module:j})}let u=new Map;for(let x of e.items){if(x.kind==="fn"&&x.receiver)continue;let I=x.name.name;if(u.has(I))continue;let f=o+I;u.set(I,{canonical:f,kind:x.kind})}let d={path:n,prefix:o,isRoot:r,own:u,imports:p,localFns:new Set},v=[];for(let x of e.items)if(x.kind==="fn")x.receiver||(x.name.name=d.own.get(x.name.name)?.canonical??x.name.name),this.rewriteFn(x,d),v.push(x);else if(x.kind==="struct"){x.name.name=d.own.get(x.name.name)?.canonical??x.name.name;for(let I of x.fields)I.type=this.rewriteType(I.type,d);v.push(x)}else{x.name.name=d.own.get(x.name.name)?.canonical??x.name.name;for(let I of x.variants)I.fields=I.fields.map(f=>this.rewriteType(f,d));v.push(x)}let $={path:n,prefix:o,exports:u,items:v};return this.cache.set(n,$),this.loading.delete(n),this.stack.pop(),this.completed.push($),$}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(re))e.set(n,{canonical:bt(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}cycleError(e,n){let s=this.loading.get(n)??0,r=[...this.stack.slice(s),n].map(i=>_e(i)).join(" -> "),t=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw c("E0406",`circular import: ${r}`,t,1,"remove one import from the cycle")}resolveModuleExport(e,n,s,r){let t=e.imports.get(n);if(!t)throw c("E0406",`unknown module alias \`${n}\``,r,n.length,"add `import name` at the top of the file");let i=t.module.exports.get(s);if(!i)throw c("E0406",`module \`${n}\` has no export \`${s}\``,r,n.length,"all top-level functions, structs and enums in that file are exported");return i}resolveEnumName(e,n,s){if(e.includes("::")){let r=e.split("::"),t=r[0],i=r.slice(1).join("::"),o=this.resolveModuleExport(s,t,i,n);if(o.kind!=="enum")throw c("E0406",`module \`${t}\` export \`${i}\` is not an enum`,n,t.length);return o.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,n){if(e.name==="fn")return{...e,args:e.args.map(r=>this.rewriteType(r,n)),fnReturn:e.fnReturn?this.rewriteType(e.fnReturn,n):e.fnReturn};let s=e.name;if(s.includes("::")){let r=s.split("::"),t=r[0],i=r.slice(1).join("::"),o=this.resolveModuleExport(n,t,i,e.pos);if(o.kind==="fn")throw c("E0406",`module \`${t}\` export \`${i}\` is a function, not a type`,e.pos,t.length);s=o.canonical}else if(n.own.has(s)){let r=n.own.get(s);r.kind!=="fn"&&(s=r.canonical)}else if(s==="Node"){for(let r of n.imports.values())if(r.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(r=>this.rewriteType(r,n))}}collectLocalFns(e){let n=new Set,s=t=>{for(let i of t.stmts)i.kind==="nested_fn"?(n.add(i.decl.name.name),s(i.decl.body)):r(i)},r=t=>{t.kind==="if"?(s(t.then),t.else&&("stmts"in t.else?s(t.else):r(t.else))):(t.kind==="while"||t.kind==="for")&&s(t.body)};return s(e.body),n}rewriteFn(e,n){let s=this.collectLocalFns(e),r=n.localFns;n.localFns=s,e.receiver&&(e.receiver.type=this.rewriteType(e.receiver.type,n));for(let t of e.params)t.type=this.rewriteType(t.type,n);e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),n.localFns=r}rewriteBlock(e,n){for(let s of e.stmts)this.rewriteStmt(s,n)}rewriteStmt(e,n){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,n)),e.init=this.rewriteExpr(e.init,n);return;case"assign":e.target=this.rewriteExpr(e.target,n),e.value=this.rewriteExpr(e.value,n);return;case"if":this.rewriteIf(e,n);return;case"while":e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.body,n);return;case"for":e.iterable=this.rewriteExpr(e.iterable,n),this.rewriteBlock(e.body,n);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,n);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,n)),this.rewriteBlock(e.decl.body,n);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,n));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,n);return}}rewriteIf(e,n){e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.then,n),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,n):this.rewriteIf(e.else,n))}rewritePattern(e,n){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,n)}rewriteExpr(e,n){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(!n.localFns.has(e.callee)){let s=n.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,n)),e}case"method_call":return e.base=this.rewriteExpr(e.base,n),e.args=e.args.map(s=>this.rewriteExpr(s,n)),e;case"unary":return e.operand=this.rewriteExpr(e.operand,n),e;case"binary":return e.left=this.rewriteExpr(e.left,n),e.right=this.rewriteExpr(e.right,n),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let r=s.split("::"),t=r[0],i=r.slice(1).join("::"),o=this.resolveModuleExport(n,t,i,e.namePos);if(o.kind!=="struct")throw c("E0406",`module \`${t}\` export \`${i}\` is not a struct`,e.namePos,t.length);s=o.canonical}else{let r=n.own.get(s);r&&r.kind==="struct"&&(s=r.canonical)}return e.structName=s,e.fields=e.fields.map(r=>({...r,value:this.rewriteExpr(r.value,n)})),e}case"field":return e.base=this.rewriteExpr(e.base,n),e;case"variant":{let s=e.enumName;if(!s.includes("::")&&n.imports.has(s)){let r=this.resolveModuleExport(n,s,e.variant.name,e.enumPos);if(r.kind!=="fn")throw c("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return{kind:"call",callee:r.canonical,args:e.args.map(i=>this.rewriteExpr(i,n)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}}return e.enumName=this.resolveEnumName(s,e.enumPos,n),e.args=e.args.map(r=>this.rewriteExpr(r,n)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,n);for(let s of e.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"index":return e.base=this.rewriteExpr(e.base,n),e.index=this.rewriteExpr(e.index,n),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,n),e.thenExpr=this.rewriteExpr(e.thenExpr,n),e.elseExpr=this.rewriteExpr(e.elseExpr,n),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),e}}};function Rt(a,e,n={}){return new Ze(n).loadRoot(a,e)}var Ut=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var Je={nn:`// Velith standard library: a small linear layer, MSE loss and SGD update (v0.9).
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
`};var ln=Ut,pn=new Map(Object.entries(Je));function hn(a,e){return a.startsWith("stdlib/")&&a.endsWith(".vel")?Je[a.slice(7,-4)]??"":e.get(a)??""}function cn(a,e,n){if(a instanceof ue){let t=a.diag,i=ct(t,hn(t.pos.file,n));return{ok:!1,diagnostics:[{code:t.code,file:t.pos.file,line:t.pos.line,col:t.pos.col,message:t.message,help:t.help,text:i}],code:t.code,file:t.pos.file,line:t.pos.line,col:t.pos.col,message:t.message,help:t.help,error:i}}let s=a instanceof Error?a.message:String(a),r=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:r}],code:"E0400",file:e,line:1,col:1,message:s,error:r}}function jt(a,e){let n=new Map;for(let r of a)n.set(r.name,r.source);let s=n.get(e);if(s===void 0){let r=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:r,text:`error[E0406]: ${r}`}],code:"E0406",file:e,line:1,col:1,message:r,error:`error[E0406]: ${r}`}}try{let r=Rt(e,s,{files:n,stdlib:pn}),t=Tt(r),i=Pt(t);return{ok:!0,wasm:Nt(i)}}catch(r){return cn(r,e,n)}}function un(a){return jt([{name:"playground.vel",source:a}],"playground.vel")}return Zt(dn);})();
