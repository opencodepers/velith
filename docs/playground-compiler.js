"use strict";var VelithPlayground=(()=>{var jt=Object.defineProperty;var un=Object.getOwnPropertyDescriptor;var dn=Object.getOwnPropertyNames;var fn=Object.prototype.hasOwnProperty;var mn=(o,t,n)=>t in o?jt(o,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):o[t]=n;var gn=(o,t)=>{for(var n in t)jt(o,n,{get:t[n],enumerable:!0})},xn=(o,t,n,s)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of dn(t))!fn.call(o,i)&&i!==n&&jt(o,i,{get:()=>t[i],enumerable:!(s=un(t,i))||s.enumerable});return o};var yn=o=>xn(jt({},"__esModule",{value:!0}),o);var L=(o,t,n)=>mn(o,typeof t!="symbol"?t+"":t,n);var Jn={};gn(Jn,{PRESETS:()=>Bn,compile:()=>Mn,compileProject:()=>an});var kt=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);L(this,"diag");this.name="CompileError",this.diag=n}};function u(o,t,n,s,i){return new kt({code:o,message:t,pos:n,length:s,help:i})}function Ee(o,t){let s=t.split(`
`)[o.pos.line-1]??"",i=String(o.pos.line),e=" ".repeat(i.length),r=s.replace(/\t/g," "),a=Math.max(1,o.pos.col),l=Math.max(1,o.length??1),d="^".repeat(Math.max(1,Math.min(l,r.length-a+1||l))),c=[];return c.push(`error[${o.code}]: ${o.message}`),c.push(`${e}--> ${o.pos.file}:${o.pos.line}:${a}`),c.push(`${e} |`),c.push(`${i} | ${r}`),c.push(`${e} | ${" ".repeat(a-1)}${d}`),o.help&&c.push(`${e} = help: ${o.help}`),c.join(`
`)}var wt="__std_tensor__";var bn=`${wt}Tensor`;function Ie(o){return o===bn}var N={kind:"Int"},A={kind:"Float"},R={kind:"Bool"},B={kind:"String"},H={kind:"Unit"},ut={kind:"Node"},Le={kind:"Error"},Se=1;function at(){return{kind:"Var",id:Se++,instance:null}}function $e(){Se=1}function Yt(o){return{kind:"Struct",name:o}}function Qt(o){return{kind:"Enum",name:o}}function Y(o){return{kind:"List",elem:o}}function Fe(o,t){return{kind:"Param",name:o,index:t}}function _(o){if(o.kind==="Var"&&o.instance){let t=_(o.instance);return o.instance=t,t}return o}function it(o){let t=_(o);switch(t.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Enum":case"Param":return t;case"List":return Y(it(t.elem));case"Fn":return{kind:"Fn",params:t.params.map(it),ret:it(t.ret)}}}function Ne(o){switch(o){case"Int":return N;case"Float":return A;case"Bool":return R;case"String":return B;case"Unit":return H;case"Node":return ut}}function k(o){switch(o.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":case"Enum":return o.name;case"Param":return o.name;case"List":return`List<${k(o.elem)}>`;case"Fn":return`fn(${o.params.map(k).join(", ")}) -> ${k(o.ret)}`}}function rt(o,t){let n=_(o);switch(n.kind){case"Param":{let s=t.get(n.name);return s?it(s):n}case"List":return Y(rt(n.elem,t));case"Fn":return{kind:"Fn",params:n.params.map(s=>rt(s,t)),ret:rt(n.ret,t)};default:return n}}var vt={read_file:{params:["String"],ret:"String"},write_file:{params:["String","String"],ret:"Unit"},append_file:{params:["String","String"],ret:"Unit"},file_exists:{params:["String"],ret:"Bool"},remove_file:{params:["String"],ret:"Unit"},make_dir:{params:["String"],ret:"Unit"},list_dir:{params:["String"],ret:"List<String>"},args:{params:[],ret:"List<String>"},env:{params:["String"],ret:"String"},read_line:{params:[],ret:"String"},print:{params:["String"],ret:"Unit"},eprintln:{params:["String"],ret:"Unit"}},Hn=Object.keys(vt);function Be(o){return`__io__${o}`}function Pe(o){if(!o.startsWith("__io__"))return null;let t=o.slice(6);return Object.prototype.hasOwnProperty.call(vt,t)?t:null}function Oe(o){return o==="io"||o==="std::io"||o==="std/io"?"io":null}var lt={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"},storage_available:{params:[],ret:"Bool"},storage_get:{params:["String"],ret:"String"},storage_set:{params:["String","String"],ret:"String"},storage_remove:{params:["String"],ret:"String"},storage_clear:{params:[],ret:"String"},fetch:{params:["String","String","String","Int"],ret:"Unit"},set_timeout:{params:["Int","String"],ret:"Int"},set_interval:{params:["Int","String"],ret:"Int"},clear_timeout:{params:["Int"],ret:"Unit"},clear_interval:{params:["Int"],ret:"Unit"}},te=["fetch","set_timeout","set_interval","clear_timeout","clear_interval"],Ce=Object.keys(lt);function Me(o){return`__web__${o}`}function Tt(o){return`web_${o}`}function Je(o){if(!o.startsWith("__web__"))return null;let t=o.slice(7);return Object.prototype.hasOwnProperty.call(lt,t)?t:null}var Pt=new Set(["print","len","str","to_string","int","float","assert","push","map","filter","fold","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),je=new Set(["Int","Float","Bool","String"]),ee=new Set(["Int","Float","Bool","String","Unit"]);function Re(o,t={}){return new se(o,t).run()}var se=class{constructor(t,n={}){L(this,"program");L(this,"signatures",new Map);L(this,"structs",new Map);L(this,"enums",new Map);L(this,"typeNames",new Map);L(this,"exprTypes",new Map);L(this,"floatLits",new Set);L(this,"constraints",[]);L(this,"scopes",[]);L(this,"captureScopes",null);L(this,"fnScopes",[]);L(this,"blockFns",new WeakMap);L(this,"methods",new Map);L(this,"callTargets",new Map);L(this,"methodCalls",new Map);L(this,"fnRefs",new Map);L(this,"valueCalls",new Map);L(this,"exprOwners",new Map);L(this,"webCalls",new Map);L(this,"ioCalls",new Map);L(this,"tensorShapes",new Map);L(this,"tensorBinary",new Map);L(this,"ctx",null);L(this,"allowNoMain");this.program=t,this.allowNoMain=n.allowNoMain===!0}run(){$e();for(let t of this.program.items){if(t.kind!=="struct"&&t.kind!=="enum")continue;let n=t.name.name,s=t.kind;if(ee.has(n)||n==="List")throw u(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,t.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw u(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,t.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let t of this.program.items)if(t.kind==="struct"){if(t.fields.length===0)throw u("E0320",`struct \`${t.name.name}\` needs at least one field`,t.name.pos,t.name.name.length,"add fields, for example `x: Float`");let n={name:t.name.name,fields:[]};for(let s of t.fields){if(n.fields.some(i=>i.name===s.name.name))throw u("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${t.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(t.kind==="enum"){if(t.variants.length===0)throw u("E0321",`enum \`${t.name.name}\` needs at least one variant`,t.name.pos,t.name.name.length,"add variants, for example `None`");let n={name:t.name.name,variants:[]};for(let s of t.variants){if(n.variants.some(i=>i.name===s.name.name))throw u("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${t.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(i=>this.resolveTypeExpr(i,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t;if(n.receiver){let i=n.name.name,e=_(this.resolveTypeExpr(n.receiver.type,[]));if(e.kind!=="Struct")throw u("E0320",`method receiver must be a struct, found \`${k(e)}\``,n.receiver.type.pos,n.receiver.type.name.length,"write `fn (p: Point) len() -> Float`");if(n.typeParams.length>0)throw u("E0323",`method \`${e.name}.${i}\` cannot declare type parameters`,n.name.pos,i.length,"methods cannot be generic yet; use a top-level generic function instead");let r=`${e.name}$${i}`;if(this.signatures.has(r)||this.methods.get(e.name)?.has(i))throw u("E0311",`method \`${i}\` is declared more than once on struct \`${e.name}\``,n.name.pos,i.length,"method names must be unique on a struct");n.name.name=r;let a=this.registerSignature(n,r,n.receiver),l=this.methods.get(e.name);l||(l=new Map,this.methods.set(e.name,l)),l.set(i,a);continue}let s=n.name.name;if(this.signatures.has(s))throw u("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(Pt.has(s))throw u("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s,null)}for(let t of this.program.items)t.kind==="fn"&&this.collectNested(t.body,t.name.name);for(let t of this.program.items){if(t.kind!=="fn")continue;let n=t,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let i=0;i<s.paramNames.length;i++)this.scopes[0].set(s.paramNames[i],{type:s.params[i],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let t of this.signatures.values())if(!t.declaredReturn){let n=_(t.returnType);n.kind==="Var"&&(n.instance=H)}for(let t of this.constraints)this.checkConstraint(t);return this.propagateCaptures(),(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,methodCalls:this.methodCalls,fnRefs:this.fnRefs,valueCalls:this.valueCalls,webCalls:this.webCalls,ioCalls:this.ioCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary}}registerSignature(t,n,s){let i=[];for(let c of t.typeParams){if(i.includes(c.name))throw u("E0323",`type parameter \`${c.name}\` is declared more than once`,c.pos,c.name.length);if(ee.has(c.name)||c.name==="List"||this.typeNames.has(c.name))throw u("E0323",`type parameter \`${c.name}\` has the same name as a type`,c.pos,c.name.length,"use a name like `T`");i.push(c.name)}let e=[],r=[];if(s){let c=this.resolveTypeExpr(s.type,i);e.push(c),r.push(s.name.name)}for(let c of t.params){if(r.includes(c.name.name))throw u("E0315",`parameter \`${c.name.name}\` is declared more than once`,c.name.pos,c.name.name.length,"give each parameter a different name");let f=this.resolveTypeExpr(c.type,i);if(f.kind==="Unit")throw u("E0301",`parameter \`${c.name.name}\` cannot have type \`Unit\``,c.type.pos,4,'Unit means "no value"; remove the parameter');e.push(f),r.push(c.name.name)}let a=t.returnType!==null,l=t.returnType?this.resolveTypeExpr(t.returnType,i):at(),d={name:n,typeParams:i,params:e,paramNames:r,returnType:l,declaredReturn:a,decl:t,nested:!1,captures:[],localNames:new Set(r)};return this.signatures.set(n,d),d}collectNested(t,n){let s=new Map;for(let i of t.stmts){if(i.kind!=="nested_fn")continue;let e=i.decl;if(e.receiver)throw u("E0320","a method must be declared at the top level",e.receiver.pos,e.receiver.name.name.length,"move the method out of the block, next to the struct");let r=e.name.name;if(s.has(r))throw u("E0311",`function \`${r}\` is declared more than once in this block`,e.name.pos,r.length,"nested function names must be unique in a block");let a=`${n}$${r}`,l=2;for(;this.signatures.has(a);)a=`${n}$${r}$${l}`,l+=1;if(Pt.has(r))throw u("E0316",`\`${r}\` is a built-in function and cannot be redefined`,e.name.pos,r.length,"choose another function name");e.name.name=a;let d=this.registerSignature(e,a,null);d.nested=!0,s.set(r,d)}this.blockFns.set(t,s);for(let i of t.stmts)this.collectNestedInStmt(i,n)}collectNestedInStmt(t,n){t.kind==="nested_fn"?this.collectNested(t.decl.body,t.decl.name.name):t.kind==="if"?(this.collectNested(t.then,n),t.else&&("stmts"in t.else?this.collectNested(t.else,n):this.collectNestedInStmt(t.else,n))):t.kind==="while"?this.collectNested(t.body,n):t.kind==="for"&&this.collectNested(t.body,n)}resolveTypeExpr(t,n){let s=t.name;if(s==="fn"){if(!t.fnReturn)throw u("E0323","function type needs a return type",t.pos,2,"write `fn(Int) -> Int`; use `Unit` for no result");return{kind:"Fn",params:t.args.map(r=>this.resolveTypeExpr(r,n)),ret:this.resolveTypeExpr(t.fnReturn,n)}}if(s==="__web__Node"){if(t.args.length>0)throw u("E0323","type `Node` does not take type arguments",t.pos,4);return ut}let i=n.indexOf(s);if(i>=0){if(t.args.length>0)throw u("E0323",`type parameter \`${s}\` does not take type arguments`,t.pos,s.length);return Fe(s,i)}if(ee.has(s)){if(t.args.length>0)throw u("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);return Ne(s)}if(s==="List"){if(t.args.length!==1)throw u("E0323","`List` needs one type argument",t.pos,4,"write `List<Int>`, `List<String>` and so on");return Y(this.resolveTypeExpr(t.args[0],n))}if(t.args.length>0)throw u("E0323",`type \`${s}\` does not take type arguments`,t.pos,s.length);let e=this.typeNames.get(s);if(e==="struct")return Yt(s);if(e==="enum")return Qt(s);throw u("E0314",`unknown type \`${s}\``,t.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, fn(T) -> R, and the structs and enums declared in this file")}checkTypeCycles(){let t=new Map,n=i=>{let e=this.structs.get(i);if(e)return e.fields.map(a=>({type:a.type,pos:a.pos}));let r=this.enums.get(i);if(r){let a=[];for(let l of r.variants)for(let d of l.fields)a.push({type:d,pos:l.pos});return a}return[]},s=(i,e)=>{t.set(i,1);for(let r of n(i)){let a=_(r.type);if(a.kind==="Struct"||a.kind==="Enum"){let l=a.name,d=t.get(l);if(d===1)throw u("E0320",`type \`${l}\` contains itself by value`,e??r.pos,l.length,`use \`List<${l}>\` to make a recursive type`);d===void 0&&s(l,e??r.pos)}}t.set(i,2)};for(let i of this.typeNames.keys())t.get(i)===void 0&&s(i)}lookupField(t,n){let s=this.structs.get(t);if(!s)return null;let i=s.fields.find(e=>e.name===n);return i?i.type:null}fieldNames(t){let n=this.structs.get(t);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(t){let n=this.enums.get(t);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s)return s}return null}bind(t,n){this.scopes[this.scopes.length-1].set(t,n),this.ctx&&this.ctx.sig.localNames.add(t)}lookupCapture(t){if(!this.captureScopes||!this.ctx)return null;for(let n=this.captureScopes.length-1;n>=0;n--){let s=this.captureScopes[n].get(t);if(s){let i=this.ctx.sig;return i.nested&&!i.captures.some(e=>e.name===t)&&i.captures.push({name:t,type:s.type}),s}}return null}propagateCaptures(){let t=!0;for(;t;){t=!1;let n=[...this.fnRefs.entries(),...this.callTargets.entries()];for(let[s,i]of n){let e=this.exprOwners.get(s);if(!(!e||!e.nested||e===i))for(let r of i.captures)e.localNames.has(r.name)||e.captures.some(a=>a.name===r.name)||(e.captures.push({name:r.name,type:r.type}),t=!0)}}}unify(t,n,s,i,e){let r=_(t),a=_(n);if(r===a)return r;if(r.kind==="Error"||a.kind==="Error")return Le;if(r.kind==="Var")return r.instance=a,a;if(a.kind==="Var")return a.instance=r,r;if((r.kind==="Int"||r.kind==="IntLit")&&(a.kind==="Int"||a.kind==="IntLit"))return N;if(r.kind==="Float"&&a.kind==="IntLit")return this.floatLits.add(a.expr),A;if(r.kind==="IntLit"&&a.kind==="Float")return this.floatLits.add(r.expr),A;if((r.kind==="Struct"||r.kind==="Enum")&&r.kind===a.kind&&r.name===a.name||r.kind==="Param"&&a.kind==="Param"&&r.name===a.name&&r.index===a.index)return r;if(r.kind==="List"&&a.kind==="List"){let l=this.unify(r.elem,a.elem,s,i,e);return Y(l)}if(r.kind==="Fn"&&a.kind==="Fn"&&r.params.length===a.params.length){for(let l=0;l<r.params.length;l++)this.unify(r.params[l],a.params[l],s,i,e);return this.unify(r.ret,a.ret,s,i,e),r}throw u("E0301",`type mismatch: expected \`${k(r)}\`, found \`${k(a)}\``,s,e,i)}checkBlock(t){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(t)??new Map);for(let n of t.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}capturedWrite(t,n){if(this.lookupCapture(t))throw u("E0318",`captured variable \`${t}\` is read-only inside a nested function`,n,t.length,"captures are copies made when the closure is created; change the outer variable instead")}checkNoBuiltinName(t,n,s){if(Pt.has(t))throw u("E0316",`\`${t}\` is a built-in function and cannot be used as ${s}`,n,t.length,"choose another name")}checkStmt(t){switch(t.kind){case"let":case"var":{let n=t.name.name;this.checkNoBuiltinName(n,t.name.pos,"a variable name");let s=t.type?this.resolveTypeExpr(t.type,this.ctx.sig.typeParams):null;if(s&&s.kind==="Unit")throw u("E0301",`variable \`${n}\` cannot have type \`Unit\``,t.type.pos,4,'Unit means "no value"; remove the annotation');let i=this.checkExpr(t.init,s??void 0),e;if(s)e=this.unify(s,i,t.init.pos,`the annotation says \`${k(s)}\`, but the value is \`${k(i)}\``);else{e=i;let r=_(e);if(r.kind==="Unit")throw u("E0301",`variable \`${n}\` cannot have type \`Unit\``,t.name.pos,n.length,'Unit means "no value"; remove the binding or use the expression directly');r.kind==="IntLit"&&(e=N),_(e).kind==="Var"&&this.constraints.push({kind:"varUnit",name:n,type:e,pos:t.name.pos})}this.bind(n,{type:e,mutable:t.kind==="var",staticShape:this.staticShapeOf(t.init),intList:this.staticShapeList(t.init)});return}case"assign":{let n=t.target;if(n.kind==="field"){this.checkFieldAssign(n,t.value);return}if(n.kind!=="ident")throw u("E0306","this assignment target is not supported",t.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.capturedWrite(n.name,n.pos),u("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw u("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let i=this.checkExpr(t.value,s.type);this.unify(s.type,i,t.value.pos,`\`${n.name}\` has type \`${k(s.type)}\``),s.staticShape=this.staticShapeOf(t.value),s.intList=this.staticShapeList(t.value);return}case"if":this.checkIf(t);return;case"while":this.checkCond(t.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(t.iterable),s=_(n);if(s.kind!=="List")throw u("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${k(n)}\``,t.iterable.pos,1,"iterate over a list, for example `for x in xs`");this.checkNoBuiltinName(t.name.name,t.name.pos,"a loop variable name"),this.scopes.push(new Map),this.bind(t.name.name,{type:s.elem,mutable:!1}),this.ctx.loopDepth+=1,this.checkBlock(t.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(t.value===null)this.unify(n,H,t.pos,this.returnHelp());else{let s=this.checkExpr(t.value,n);this.unify(n,s,t.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw u("E0310","`break` is only allowed inside a loop",t.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw u("E0310","`continue` is only allowed inside a loop",t.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(t.decl.name.name),s=this.ctx,i=this.scopes,e=this.captureScopes;this.captureScopes=e?[...e,...i]:[...i],this.scopes=[new Map];for(let r=0;r<t.decl.params.length;r++)this.scopes[0].set(n.paramNames[r],{type:n.params[r],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(t.decl.body),this.ctx=s,this.scopes=i,this.captureScopes=e,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(t.expr);return}}checkFieldAssign(t,n){if(t.base.kind!=="ident")throw u("E0306","a field can only be assigned on a variable",t.pos,1,"copy the value to a `var` first");let s=t.base.name,i=this.lookup(s);if(!i)throw this.capturedWrite(s,t.base.pos),u("E0302",`cannot find variable \`${s}\``,t.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(t.base,i.type),!i.mutable)throw u("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,t.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let e=_(i.type),r=t.field.name;if(e.kind==="Struct"){let a=this.lookupField(e.name,r);if(!a)throw u("E0320",`struct \`${e.name}\` has no field \`${r}\``,t.field.pos,r.length,`fields of \`${e.name}\`: ${this.fieldNames(e.name)}`);let l=this.checkExpr(n,a);this.unify(a,l,n.pos,`field \`${r}\` has type \`${k(a)}\``),this.exprTypes.set(t,a);return}if(e.kind==="Var"){let a=this.checkExpr(n),l=at();this.exprTypes.set(t,l),this.constraints.push({kind:"fieldAssign",base:i.type,field:r,result:l,value:a,pos:t.field.pos});return}throw u("E0320",`cannot assign to a field of \`${s}\`: \`${k(e)}\` is not a struct`,t.field.pos,r.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${k(this.ctx.sig.returnType)}\``:void 0}checkIf(t){this.checkCond(t.cond,"if"),this.checkBlock(t.then),t.else&&("stmts"in t.else?this.checkBlock(t.else):this.checkIf(t.else))}checkCond(t,n){let s=this.checkExpr(t,R);this.unify(R,s,t.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${k(s)}\``)}checkExpr(t,n){let s=this.checkExprInner(t,n);return this.exprTypes.set(t,s),s}checkExprInner(t,n){switch(t.kind){case"int":return{kind:"IntLit",expr:t};case"float":return A;case"bool":return R;case"string":return B;case"ident":{let s=this.lookup(t.name);if(s)return s.staticShape&&this.tensorShapes.set(t,s.staticShape),s.type;let i=this.lookupCapture(t.name);if(i)return i.staticShape&&this.tensorShapes.set(t,i.staticShape),i.type;let e=this.lookupFn(t.name)??this.signatures.get(t.name);if(e){if(e.typeParams.length>0)throw u("E0326",`generic function \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,"call it with concrete arguments, or store the result of a call");return this.fnRefs.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig),{kind:"Fn",params:e.params.slice(),ret:e.returnType}}throw Pt.has(t.name)?u("E0304",`built-in \`${t.name}\` cannot be used as a value`,t.pos,t.name.length,`call it, for example \`${t.name}(x)\``):u("E0302",`cannot find value \`${t.name}\` in this scope`,t.pos,t.name.length,"declare it first with `let` or `var`")}case"call":return this.checkCall(t);case"method_call":return this.checkMethodCall(t);case"unary":{let s=this.checkExpr(t.operand,t.op==="-"?n&&_(n).kind==="Float"?A:void 0:R);if(t.op==="!")return this.unify(R,s,t.operand.pos,`\`!\` needs a \`Bool\`, found \`${k(s)}\``),R;let i=_(s);if(i.kind==="IntLit")return i;if(i.kind==="Int"||i.kind==="Float"||i.kind==="Var"||i.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:t.pos}),s;throw u("E0307",`unary \`-\` is not defined for \`${k(s)}\``,t.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(t,n);case"struct_lit":return this.checkStructLit(t);case"field":return this.checkField(t);case"variant":return this.checkVariant(t);case"match":return this.checkMatch(t);case"list":return this.checkList(t,n);case"index":return this.checkIndex(t);case"if_expr":{this.checkCond(t.cond,"if");let s=this.checkExpr(t.thenExpr,n),i=this.checkExpr(t.elseExpr,n??s);return this.unify(s,i,t.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${k(_(s))}\` and the else branch is \`${k(_(i))}\``)}case"interp":{for(let s of t.parts){if(typeof s=="string")continue;let i=this.checkExpr(s),e=_(i);if(e.kind==="Param")throw u("E0324",`cannot put the type parameter \`${e.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(e.kind!=="Int"&&e.kind!=="IntLit"&&e.kind!=="Float"&&e.kind!=="Bool"&&e.kind!=="String"&&e.kind!=="Var"&&e.kind!=="Error")throw u("E0324",`cannot put \`${k(e)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool and String; convert the value with `str` first")}return B}}}lookupFn(t){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(t);if(s)return s}return null}checkStructLit(t){let n=t.structName,s=this.typeNames.get(n);if(s===void 0)throw u("E0320",`cannot find struct \`${n}\``,t.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw u("E0320",`\`${n}\` is an enum, not a struct`,t.namePos,n.length,`create a value with \`${n}::Variant\``);let i=this.structs.get(n),e=new Set,r=new Map;for(let a of t.fields){let l=a.name.name;if(e.has(l))throw u("E0320",`field \`${l}\` is given more than once`,a.name.pos,l.length,"give each field one value");e.add(l);let d=this.lookupField(n,l);if(d===null)throw u("E0320",`struct \`${n}\` has no field \`${l}\``,a.name.pos,l.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let c=this.checkExpr(a.value,d);this.unify(d,c,a.value.pos,`field \`${l}\` has type \`${k(d)}\``),r.set(l,a.value)}for(let a of i.fields)if(!e.has(a.name))throw u("E0320",`struct literal for \`${n}\` is missing field \`${a.name}\``,t.namePos,n.length,`add \`${a.name}: ...\`, or check the field name`);return Yt(n)}checkField(t){let n=this.checkExpr(t.base),s=_(n),i=t.field.name;if(s.kind==="Struct"){let e=this.lookupField(s.name,i);if(e===null)throw this.methods.get(s.name)?.has(i)?u("E0320",`\`${i}\` is a method of struct \`${s.name}\`, not a field`,t.field.pos,i.length,`call it with parentheses: value.${i}(...)`):u("E0320",`struct \`${s.name}\` has no field \`${i}\``,t.field.pos,i.length,`fields of \`${s.name}\`: ${this.fieldNames(s.name)}`);return e}if(s.kind==="Var"){let e=at();return this.constraints.push({kind:"fieldRead",base:n,field:i,result:e,pos:t.field.pos}),e}throw s.kind==="Param"?u("E0320",`cannot access a field on the type parameter \`${s.name}\``,t.field.pos,i.length,"a generic function body cannot use fields of a type parameter"):u("E0320",`cannot access field \`${i}\` on a value of type \`${k(s)}\``,t.field.pos,i.length,"field access works on structs only")}checkVariant(t){let n=t.enumName,s=this.typeNames.get(n);if(s===void 0)throw u("E0321",`cannot find enum \`${n}\``,t.enumPos,n.length,`declare it with \`enum ${n} { ... }\``);if(s==="struct")throw u("E0321",`\`${n}\` is a struct, not an enum`,t.enumPos,n.length,`create a value with \`${n} { ... }\``);let e=this.enums.get(n).variants.find(r=>r.name===t.variant.name);if(!e)throw u("E0321",`enum \`${n}\` has no variant \`${t.variant.name}\``,t.variant.pos,t.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(t.args.length!==e.fields.length){let r=e.fields.length;throw u("E0321",`variant \`${n}::${e.name}\` takes ${r} ${r===1?"value":"values"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,n.length,r===0?`write \`${n}::${e.name}\` without parentheses`:void 0)}for(let r=0;r<t.args.length;r++){let a=t.args[r],l=this.checkExpr(a,e.fields[r]);this.unify(e.fields[r],l,a.pos,`value ${r+1} of \`${n}::${e.name}\` has type \`${k(e.fields[r])}\``)}return Qt(n)}checkMatch(t){let n=this.checkExpr(t.scrutinee),s=_(n);if(s.kind==="Var")throw u("E0322","cannot match on a value whose type is not known yet",t.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw u("E0322",`cannot match on the type parameter \`${s.name}\``,t.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw u("E0322",`\`match\` needs an enum value, found \`${k(s)}\``,t.scrutinee.pos,1,"match works on enum values only");let i=this.enums.get(s.name);if(t.arms.length===0)throw u("E0322","`match` needs at least one arm",t.pos,5);let e=new Set,r=at();for(let l of t.arms)this.checkArm(l,s.name,i,e,r);let a=i.variants.filter(l=>!e.has(l.name));if(a.length>0){let l=a.map(d=>`\`${s.name}::${d.name}\``).join(", ");throw u("E0322",`\`match\` does not cover ${l}`,t.pos,5,`add ${a.length===1?"an arm":"arms"} for ${l}`)}return r}checkArm(t,n,s,i,e){let r=t.pattern;if(r.enumName.name!==n)throw this.typeNames.get(r.enumName.name)===void 0?u("E0322",`cannot find enum \`${r.enumName.name}\``,r.enumName.pos,r.enumName.name.length):u("E0322",`pattern \`${r.enumName.name}::${r.variant.name}\` does not match an enum of type \`${n}\``,r.pos,r.enumName.name.length,`use \`${n}::...\` here`);let a=s.variants.find(d=>d.name===r.variant.name);if(!a)throw u("E0322",`enum \`${n}\` has no variant \`${r.variant.name}\``,r.variant.pos,r.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(i.has(a.name))throw u("E0322",`variant \`${n}::${a.name}\` is already covered by an earlier arm`,r.pos,n.length);if(i.add(a.name),r.bindings.length!==a.fields.length){let d=a.fields.length;throw u("E0322",`pattern \`${n}::${a.name}\` needs ${d} ${d===1?"binding":"bindings"}, but ${r.bindings.length} ${r.bindings.length===1?"was":"were"} given`,r.pos,n.length,d===0?`write \`${n}::${a.name}\` without parentheses`:`write \`${n}::${a.name}(${a.fields.map((c,f)=>`x${f+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let d=0;d<r.bindings.length;d++){let c=r.bindings[d];if(this.checkNoBuiltinName(c.name,c.pos,"a binding name"),r.bindings.slice(0,d).some(f=>f.name===c.name))throw u("E0315",`binding \`${c.name}\` is given more than once`,c.pos,c.name.length,"give each binding a different name");this.bind(c.name,{type:a.fields[d],mutable:!1})}let l=this.checkExpr(t.body,_(e).kind==="Var"?void 0:e);this.scopes.pop(),this.unify(e,l,t.body.pos,"all arms of a `match` must have the same type")}checkList(t,n){let s=n?_(n):null;if(s&&s.kind==="List"){let r=s.elem,a=_(r);for(let l=0;l<t.elems.length;l++){let d=t.elems[l],c=this.checkExpr(d,a.kind==="Var"||a.kind==="IntLit"?r:a);a=this.unify(r,c,d.pos,"all list elements must have the same type")}return Y(a)}if(t.elems.length===0)throw u("E0323","cannot infer the type of an empty list",t.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let i=t.elems[0],e=this.checkExpr(i);for(let r=1;r<t.elems.length;r++){let a=t.elems[r],l=this.checkExpr(a);e=this.unify(e,l,a.pos,"all list elements must have the same type")}return Y(e)}checkIndex(t){let n=this.checkExpr(t.base),s=this.checkExpr(t.index,N);this.unify(N,s,t.index.pos,`a list index must be \`Int\`, found \`${k(s)}\``);let i=_(n);if(i.kind==="List")return i.elem;if(i.kind==="Var"){let e=at();return this.constraints.push({kind:"indexRead",base:n,result:e,pos:t.index.pos}),e}throw i.kind==="Param"?u("E0323",`cannot index into a value of the type parameter \`${i.name}\``,t.base.pos,1,"indexing works on `List` values only"):u("E0323",`only a \`List\` can be indexed, found \`${k(i)}\``,t.base.pos,1,"indexing works on `List` values only")}expectArgs(t,n){if(t.args.length!==n)throw u("E0303",t.args.length===0?`\`${t.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${t.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${t.args.length} were given`,t.pos,t.callee.length)}methodNames(t){let n=this.methods.get(t);return n?[...n.keys()].map(s=>`\`${s}\``).join(", "):""}checkMethodCall(t){let n=this.checkExpr(t.base),s=_(n),i=t.method.name;if(s.kind==="Var")throw u("E0320",`cannot call method \`${i}\` because the receiver type is not known yet`,t.method.pos,i.length,"add a type annotation to the variable");if(s.kind==="Param")throw u("E0320",`cannot call method \`${i}\` on the type parameter \`${s.name}\``,t.method.pos,i.length,"a generic function body cannot call methods on a type parameter");if(s.kind!=="Struct")throw u("E0320",`cannot call method \`${i}\` on a value of type \`${k(n)}\``,t.method.pos,i.length,"methods work on structs only");let e=this.methods.get(s.name)?.get(i);if(!e){let a=`methods of \`${s.name}\`: ${this.methodNames(s.name)||"none"}`;throw this.lookupField(s.name,i)!==null?u("E0320",`struct \`${s.name}\` has no method \`${i}\``,t.method.pos,i.length,`\`${i}\` is a field; use value.${i} without parentheses`):u("E0320",`struct \`${s.name}\` has no method \`${i}\``,t.method.pos,i.length,a)}this.methodCalls.set(t,e),this.ctx&&this.exprOwners.set(t,this.ctx.sig);let r=e.params.length-1;if(t.args.length!==r)throw u("E0303",`method \`${s.name}.${i}\` takes ${r} ${r===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,i.length,`the signature is \`${i}(${e.params.slice(1).map(k).join(", ")}) -> ${k(e.returnType)}\``);for(let a=0;a<t.args.length;a++){let l=t.args[a],d=e.params[a+1],c=this.checkExpr(l,d);this.unify(d,c,l.pos,`argument ${a+1} of method \`${i}\` has type \`${k(d)}\``)}return e.returnType}checkWebCallback(t,n,s,i){let e=this.checkExpr(t),r=_(e),a=n.length===0?"fn() -> Unit":`fn(${n.join(", ")}) -> Unit`;if(r.kind!=="Fn")throw u("E0301",`the ${i} callback of \`${s}\` must be \`${a}\`, found \`${k(e)}\``,t.pos,void 0,"pass a named function or a nested function with that signature");let l=r.params.length===n.length;if(l){for(let c=0;c<n.length;c++)if(_(r.params[c]).kind!==n[c]){l=!1;break}}let d=_(r.ret).kind;if(l&&d==="Var"&&(_(r.ret).instance=H),!(l&&(d==="Unit"||d==="Var")))throw u("E0301",`the ${i} callback of \`${s}\` must be \`${a}\`, found \`${k(e)}\``,t.pos,void 0,`the expected type is \`${a}\``)}checkCall(t){if(Pt.has(t.callee))return this.checkBuiltin(t);let n=Je(t.callee);if(n==="on"){let e="web::on";if(t.args.length!==3)throw u("E0303",`\`${e}\` takes 3 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,"the signature is `web::on(node, event, handler)`");let r=t.args[0],a=t.args[1],l=t.args[2];this.unify(ut,this.checkExpr(r,ut),r.pos,"argument 1 of `web::on` has type `Node`"),this.unify(B,this.checkExpr(a,B),a.pos,"argument 2 of `web::on` has type `String`");let d=this.checkExpr(l),c=_(d);if(c.kind==="String")return this.webCalls.set(t,"on"),H;if(c.kind==="Fn"){let f=c.params.length===0||c.params.length===1&&_(c.params[0]).kind==="Node",g=_(c.ret).kind;if(f&&g==="Var"&&(_(c.ret).instance=H),f&&(g==="Unit"||g==="Var"))return this.webCalls.set(t,"on_closure"),H;throw u("E0301",`a \`web::on\` handler function value must be \`fn() -> Unit\` or \`fn(Node) -> Unit\`, found \`${k(d)}\``,l.pos,void 0,"pass a closure with no result and no argument, or one Node argument")}return this.unify(B,d,l.pos,"argument 3 of `web::on` is a handler name or a function value of type `fn() -> Unit` or `fn(Node) -> Unit`"),this.webCalls.set(t,"on"),H}if(n==="fetch"){let e="web::fetch";if(t.args.length<3||t.args.length>4)throw u("E0303",`\`${e}\` takes 3 or 4 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,"the signature is `web::fetch(url, on_done, on_error [, timeout_ms])`");let r=t.args[0];if(this.unify(B,this.checkExpr(r,B),r.pos,"argument 1 of `web::fetch` has type `String`"),this.checkWebCallback(t.args[1],["Int","String"],e,"on_done"),this.checkWebCallback(t.args[2],["String"],e,"on_error"),t.args.length===4){let a=t.args[3];this.unify(N,this.checkExpr(a,N),a.pos,"argument 4 of `web::fetch` has type `Int`")}return this.webCalls.set(t,"fetch"),H}if(n==="set_timeout"||n==="set_interval"){let e=`web::${n}`;if(t.args.length!==2)throw u("E0303",`\`${e}\` takes 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(delay_ms, callback) -> Int\``);let r=t.args[0];return this.unify(N,this.checkExpr(r,N),r.pos,`argument 1 of \`${e}\` has type \`Int\``),this.checkWebCallback(t.args[1],[],e,"timer"),this.webCalls.set(t,n),N}if(n==="clear_timeout"||n==="clear_interval"){let e=`web::${n}`;if(t.args.length!==1)throw u("E0303",`\`${e}\` takes 1 argument, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,e.length,`the signature is \`${e}(id) -> Unit\``);let r=t.args[0];return this.unify(N,this.checkExpr(r,N),r.pos,`argument 1 of \`${e}\` has type \`Int\``),this.webCalls.set(t,n),H}if(n!==null){let e=lt[n],r=`web::${n}`;if(t.args.length!==e.params.length){let a=e.params.length;throw u("E0303",`\`${r}\` takes ${a} ${a===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,`the signature is \`${r}(${e.params.join(", ")}) -> ${e.ret}\``)}for(let a=0;a<t.args.length;a++){let l=t.args[a],d=e.params[a],c=d==="Node"?ut:d==="String"?B:d==="Int"?N:d==="Bool"?R:H,f=this.checkExpr(l,c);this.unify(c,f,l.pos,`argument ${a+1} of \`${r}\` has type \`${d}\``)}return this.webCalls.set(t,n),e.ret==="Node"?ut:e.ret==="String"?B:e.ret==="Int"?N:e.ret==="Bool"?R:H}let s=Pe(t.callee);if(s!==null){let e=vt[s],r=`io::${s}`;if(t.args.length!==e.params.length){let l=e.params.length;throw u("E0303",`\`${r}\` takes ${l} ${l===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,r.length,`the signature is \`${r}(${e.params.join(", ")}) -> ${e.ret}\``)}let a=l=>l==="String"?B:l==="Int"?N:l==="Bool"?R:l==="Unit"?H:Y(B);for(let l=0;l<t.args.length;l++){let d=t.args[l],c=e.params[l],f=a(c),g=this.checkExpr(d,f);this.unify(f,g,d.pos,`argument ${l+1} of \`${r}\` has type \`${c}\``)}return this.ioCalls.set(t,s),a(e.ret)}let i=this.lookupFn(t.callee)??this.signatures.get(t.callee);if(!i){let e=this.lookup(t.callee)??this.lookupCapture(t.callee);if(e){let r=_(e.type);if(r.kind!=="Fn")throw u("E0304",`\`${t.callee}\` is not a function`,t.calleePos,t.callee.length,`\`${t.callee}\` is a variable of type \`${k(e.type)}\``);if(t.args.length!==r.params.length){let a=r.params.length;throw u("E0303",`function value \`${t.callee}\` takes ${a} ${a===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the type is \`${k(r)}\``)}this.valueCalls.set(t,e.type),this.ctx&&this.exprOwners.set(t,this.ctx.sig);for(let a=0;a<t.args.length;a++){let l=t.args[a],d=r.params[a],c=this.checkExpr(l,d);this.unify(d,c,l.pos,`argument ${a+1} of \`${t.callee}\` has type \`${k(d)}\``)}return r.ret}throw u("E0302",`cannot find function \`${t.callee}\``,t.calleePos,t.callee.length,`declare it with \`fn ${t.callee}(...) { ... }\``)}if(this.callTargets.set(t,i),this.ctx&&this.exprOwners.set(t,this.ctx.sig),t.args.length!==i.params.length){let e=i.params.length,r=`${i.name}${i.typeParams.length?`<${i.typeParams.join(", ")}>`:""}(${i.params.map(k).join(", ")})`;throw u("E0303",`function \`${i.name}\` takes ${e} ${e===1?"argument":"arguments"}, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.pos,t.callee.length,`the signature is \`${r}\``)}if(i.typeParams.length>0){let e=new Map;for(let a of i.typeParams)e.set(a,at());for(let a=0;a<t.args.length;a++){let l=t.args[a],d=rt(i.params[a],e),c=this.checkExpr(l,d);this.unify(d,c,l.pos,`argument ${a+1} of \`${i.name}\` has type \`${k(d)}\``)}for(let a of i.typeParams){let l=e.get(a);if(_(l).kind==="Var")throw u("E0323",`cannot infer type parameter \`${a}\` of \`${i.name}\``,t.calleePos,t.callee.length,`use \`${a}\` in a parameter type so it can be inferred from the arguments`)}let r=at();return this.constraints.push({kind:"callReturn",result:r,sig:i,map:e,pos:t.pos}),r}for(let e=0;e<t.args.length;e++){let r=t.args[e],a=i.params[e],l=this.checkExpr(r,a);this.unify(a,l,r.pos,`argument ${e+1} of \`${i.name}\` has type \`${k(a)}\``)}return this.inferTensorCall(t,i.returnType),i.returnType}checkBuiltin(t){let n=t.callee;if(n==="print"){this.expectArgs(t,1);let a=t.args[0],l=this.checkExpr(a);return this.constraints.push({kind:"print",arg:l,pos:a.pos}),H}if(n==="len"||n==="str"||n==="to_string"||n==="int"||n==="float"){this.expectArgs(t,1);let a=t.args[0],l=this.checkExpr(a),d=n==="to_string"?"str":n;return this.constraints.push({kind:d,arg:l,pos:a.pos}),n==="len"||n==="int"?N:n==="float"?A:B}if(n==="assert"){if(t.args.length<1||t.args.length>2)throw u("E0303",`\`assert\` takes 1 or 2 arguments, but ${t.args.length} ${t.args.length===1?"was":"were"} given`,t.calleePos,n.length,'write `assert(condition)` or `assert(condition, "message")`');let a=t.args[0],l=this.checkExpr(a,R);if(this.unify(R,l,a.pos,`\`assert\` needs a \`Bool\`, found \`${k(l)}\``),t.args.length===2){let d=t.args[1],c=this.checkExpr(d,B);this.unify(B,c,d.pos,`the \`assert\` message needs a \`String\`, found \`${k(c)}\``)}return H}if(n==="map"||n==="filter"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d);if(c.kind!=="List")throw u("E0324",`\`${n}\` needs a \`List\` as its first argument, found \`${k(d)}\``,a.pos,1,`call it as \`${n}(list, function)\``);let f=n==="map"?at():R,g={kind:"Fn",params:[c.elem],ret:f},y=this.checkExpr(l,g);return this.unify(g,y,l.pos,n==="map"?`\`map\` needs a function from \`${k(c.elem)}\` to a result type`:`\`filter\` needs a function \`fn(${k(c.elem)}) -> Bool\``),n==="map"?Y(f):Y(c.elem)}if(n==="fold"){this.expectArgs(t,3);let a=t.args[0],l=t.args[1],d=t.args[2],c=this.checkExpr(a),f=_(c);if(f.kind!=="List")throw u("E0324",`\`fold\` needs a \`List\` as its first argument, found \`${k(c)}\``,a.pos,1,"call it as `fold(list, initial, function)`");let g=this.checkExpr(l),y={kind:"Fn",params:[g,f.elem],ret:g},b=this.checkExpr(d,y);return this.unify(y,b,d.pos,`\`fold\` needs a function \`fn(${k(g)}, ${k(f.elem)}) -> ${k(g)}\``),g}if(n==="split"||n==="replace"){this.expectArgs(t,n==="split"?2:3);for(let a of t.args)this.unify(B,this.checkExpr(a,B),a.pos,`\`${n}\` needs \`String\` arguments`);return n==="split"?Y(B):B}if(n==="join"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1];return this.unify(Y(B),this.checkExpr(a,Y(B)),a.pos,"`join` needs a `List<String>` as its first argument"),this.unify(B,this.checkExpr(l,B),l.pos,"the separator of `join` has type `String`"),B}if(n==="trim"||n==="upper"||n==="lower"){this.expectArgs(t,1);let a=t.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`\`${n}\` needs a \`String\``),B}if(n==="starts_with"||n==="ends_with"){this.expectArgs(t,2);for(let a of t.args)this.unify(B,this.checkExpr(a,B),a.pos,`\`${n}\` needs \`String\` arguments`);return R}if(n==="parse_int"||n==="parse_float"){this.expectArgs(t,1);let a=t.args[0];return this.unify(B,this.checkExpr(a,B),a.pos,`\`${n}\` needs a \`String\``),n==="parse_int"?N:A}if(n==="from_int"||n==="from_float"){this.expectArgs(t,1);let a=t.args[0],l=n==="from_int"?N:A;return this.unify(l,this.checkExpr(a,l),a.pos,`\`${n}\` needs an \`${n==="from_int"?"Int":"Float"}\``),B}if(n==="from_codepoint"){this.expectArgs(t,1);let a=t.args[0];return this.unify(N,this.checkExpr(a,N),a.pos,"`from_codepoint` needs an `Int` code point"),B}if(n==="char_at"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1];return this.unify(B,this.checkExpr(a,B),a.pos,"`char_at` needs a `String` as its first argument"),this.unify(N,this.checkExpr(l,N),l.pos,"the index of `char_at` has type `Int`"),B}if(n==="contains"||n==="index_of"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d);if(c.kind==="String")return this.unify(B,this.checkExpr(l,B),l.pos,`the second argument of string \`${n}\` has type \`String\``),n==="contains"?R:N;if(c.kind==="List"){let f=this.checkExpr(l,c.elem);this.unify(c.elem,f,l.pos,`the list contains \`${k(c.elem)}\``);let g=_(c.elem);if(g.kind!=="Var"&&g.kind!=="IntLit"&&!je.has(g.kind))throw u("E0324",`list \`${n}\` supports Int, Float, Bool and String elements, found \`${k(g)}\``,a.pos,1,"use `find` with a predicate for other element types");return n==="contains"?R:N}throw u("E0324",`\`${n}\` needs a \`String\` or a \`List\` as its first argument, found \`${k(d)}\``,a.pos,1,`call it as \`${n}(text, part)\` or \`${n}(list, value)\``)}if(n==="slice"){this.expectArgs(t,3);let a=t.args[0],l=t.args[1],d=t.args[2],c=this.checkExpr(a),f=_(c);if(f.kind==="String")return this.unify(N,this.checkExpr(l,N),l.pos,"the start of `slice` has type `Int`"),this.unify(N,this.checkExpr(d,N),d.pos,"the end of `slice` has type `Int`"),B;if(f.kind==="List")return this.unify(N,this.checkExpr(l,N),l.pos,"the start of `slice` has type `Int`"),this.unify(N,this.checkExpr(d,N),d.pos,"the end of `slice` has type `Int`"),c;throw u("E0324",`\`slice\` needs a \`String\` or a \`List\` as its first argument, found \`${k(c)}\``,a.pos,1,"call it as `slice(text, start, end)` or `slice(list, start, end)`")}if(n==="pop"||n==="reverse"||n==="sort"){this.expectArgs(t,1);let a=t.args[0],l=this.checkExpr(a),d=_(l);if(d.kind!=="List")throw u("E0324",`\`${n}\` needs a \`List\` as its first argument, found \`${k(l)}\``,a.pos,1,`call it as \`${n}(list)\``);if(n==="pop")return d.elem;if(n==="sort"){let c=_(d.elem);if(c.kind!=="Var"&&c.kind!=="IntLit"&&!je.has(c.kind))throw u("E0324",`\`sort\` supports Int, Float and String elements, found \`${k(c)}\``,a.pos,1,"use `sort_by` with a comparator for other element types")}return l}if(n==="insert"){this.expectArgs(t,3);let a=t.args[0],l=t.args[1],d=t.args[2],c=this.checkExpr(a),f=_(c);if(f.kind!=="List")throw u("E0324",`\`insert\` needs a \`List\` as its first argument, found \`${k(c)}\``,a.pos,1,"call it as `insert(list, index, value)`");this.unify(N,this.checkExpr(l,N),l.pos,"the index of `insert` has type `Int`");let g=this.checkExpr(d,f.elem);return this.unify(f.elem,g,d.pos,`the list contains \`${k(f.elem)}\``),H}if(n==="remove_at"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d);if(c.kind!=="List")throw u("E0324",`\`remove_at\` needs a \`List\` as its first argument, found \`${k(d)}\``,a.pos,1,"call it as `remove_at(list, index)`");return this.unify(N,this.checkExpr(l,N),l.pos,"the index of `remove_at` has type `Int`"),c.elem}if(n==="find"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d);if(c.kind!=="List")throw u("E0324",`\`find\` needs a \`List\` as its first argument, found \`${k(d)}\``,a.pos,1,"call it as `find(list, predicate)`");let f={kind:"Fn",params:[c.elem],ret:R},g=this.checkExpr(l,f);return this.unify(f,g,l.pos,`\`find\` needs a function \`fn(${k(c.elem)}) -> Bool\``),N}if(n==="sort_by"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d);if(c.kind!=="List")throw u("E0324",`\`sort_by\` needs a \`List\` as its first argument, found \`${k(d)}\``,a.pos,1,"call it as `sort_by(list, less)`");let f={kind:"Fn",params:[c.elem,c.elem],ret:R},g=this.checkExpr(l,f);return this.unify(f,g,l.pos,`\`sort_by\` needs a comparator \`fn(${k(c.elem)}, ${k(c.elem)}) -> Bool\``),d}if(n==="abs"){this.expectArgs(t,1);let a=t.args[0],l=this.checkExpr(a),d=_(l);if(d.kind==="Int"||d.kind==="IntLit")return N;if(d.kind==="Float")return A;throw u("E0301",`\`abs\` needs an \`Int\` or a \`Float\`, found \`${k(l)}\``,a.pos,1,"move the value out or convert it with `int`/`float` first")}if(n==="floor"||n==="ceil"||n==="round"){this.expectArgs(t,1);let a=t.args[0];return this.unify(A,this.checkExpr(a,A),a.pos,`\`${n}\` needs a \`Float\``),A}if(n==="min"||n==="max"){this.expectArgs(t,2);let a=t.args[0],l=t.args[1],d=this.checkExpr(a),c=_(d),f=c.kind==="Float"?A:c.kind==="Int"||c.kind==="IntLit"?void 0:null;if(f===null)throw u("E0301",`\`${n}\` needs two \`Int\` or two \`Float\` values, found \`${k(d)}\``,a.pos,1,"pass two numbers of the same type");let g=this.checkExpr(l,f??void 0),y=this.unify(d,g,l.pos,`\`${n}\` needs both arguments to have the same numeric type`),b=_(y);if(b.kind==="Float")return A;if(b.kind==="Int"||b.kind==="IntLit")return N;throw u("E0301",`\`${n}\` needs two \`Int\` or two \`Float\` values, found \`${k(y)}\``,l.pos,1)}if(n==="pow"||n==="sqrt"){this.expectArgs(t,n==="pow"?2:1);for(let a of t.args)this.unify(A,this.checkExpr(a,A),a.pos,`\`${n}\` needs \`Float\` arguments`);return A}if(n==="random"){this.expectArgs(t,1);let a=t.args[0];return this.unify(N,this.checkExpr(a,N),a.pos,"`random` needs an `Int` seed"),A}if(n!=="push")throw new Error(`internal error: unhandled built-in ${n}`);this.expectArgs(t,2);let s=t.args[0],i=t.args[1],e=this.checkExpr(s),r=_(e);if(r.kind==="List"){let a=this.checkExpr(i,r.elem);return this.unify(r.elem,a,i.pos,`the list contains \`${k(r.elem)}\``),H}if(r.kind==="Var"){let a=this.checkExpr(i);return this.constraints.push({kind:"push",list:e,value:a,pos:s.pos}),H}throw r.kind==="Param"?u("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${r.name}\``,s.pos,1,"a generic function body can only push to a value typed `List<T>`"):u("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(r)}\``,s.pos,1,"call it as `push(list, value)`")}staticShapeOf(t){return this.tensorShapes.get(t)??null}staticShapeList(t){if(t.kind==="list"){let n=[];for(let s of t.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(t.kind==="ident"){let n=this.lookup(t.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(t,n,s){for(let i of t)if(i<=0)throw u("E0325",`tensor \`${n}\` shape mismatch: ${X(t)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(t,n){let s=t.callee;if(!s.startsWith(wt))return;let i=s.slice(wt.length),e=t.args;if((i==="zeros"||i==="ones"||i==="filled")&&e.length===1){let r=this.staticShapeList(e[0]);r&&(this.validateStaticShape(r,i,e[0].pos),this.tensorShapes.set(t,r));return}if(i==="variable"&&e.length===3){let r=this.staticShapeList(e[1]);r&&(this.validateStaticShape(r,i,e[1].pos),this.checkStaticElementCount(i,e[0],r,e[0].pos),this.tensorShapes.set(t,r));return}if(i==="from_list"&&e.length===2){let r=this.staticShapeList(e[1]);r&&(this.validateStaticShape(r,i,e[1].pos),this.checkStaticElementCount(i,e[0],r,e[0].pos),this.tensorShapes.set(t,r));return}if((i==="add"||i==="sub"||i==="mul"||i==="div")&&e.length===2){let r=this.staticShapeOf(e[0]),a=this.staticShapeOf(e[1]);if(r&&a&&!Ae(r,a))throw u("E0325",`tensor \`${i}\` shape mismatch: ${X(r)} and ${X(a)}`,t.pos,t.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");r?this.tensorShapes.set(t,r):a&&this.tensorShapes.set(t,a);return}if(i==="scale"&&e.length===2){let r=this.staticShapeOf(e[0]);r&&this.tensorShapes.set(t,r);return}if(i==="matmul"&&e.length===2){let r=this.staticShapeOf(e[0]),a=this.staticShapeOf(e[1]);if(r&&a){if(r.length!==2||a.length!==2)throw u("E0325",`tensor \`matmul\` shape mismatch: ${X(r)} and ${X(a)} (both must be rank 2)`,t.pos,t.callee.length,"matmul needs two rank 2 matrices");if(r[1]!==a[0])throw u("E0325",`tensor \`matmul\` shape mismatch: ${X(r)} and ${X(a)} (inner dimensions ${r[1]} and ${a[0]} differ)`,t.pos,t.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(t,[r[0],a[1]])}return}if(i==="transpose"&&e.length===1){let r=this.staticShapeOf(e[0]);if(r){if(r.length!==2)throw u("E0325",`tensor \`transpose\` shape mismatch: ${X(r)} is rank ${r.length}, needs rank 2`,t.pos,t.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(t,[r[1],r[0]])}return}if(i==="reshape"&&e.length===2){let r=this.staticShapeOf(e[0]),a=this.staticShapeList(e[1]);if(a&&this.validateStaticShape(a,i,e[1].pos),r&&a){let l=ne(r),d=ne(a);if(l!==d)throw u("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${X(r)} (${l} elements) to ${X(a)} (${d} elements)`,t.pos,t.callee.length,"reshape needs the same number of elements")}a&&this.tensorShapes.set(t,a);return}if((i==="relu"||i==="sigmoid"||i==="tanh")&&e.length===1){let r=this.staticShapeOf(e[0]);r&&this.tensorShapes.set(t,r);return}if(i==="augment"&&e.length===1){let r=this.staticShapeOf(e[0]);if(r){if(r.length!==2)throw u("E0325",`tensor \`augment\` shape mismatch: ${X(r)} is rank ${r.length}, needs rank 2`,t.pos,t.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(t,[r[0],r[1]+1])}return}if((i==="sum"||i==="mean")&&e.length===1){this.staticShapeOf(e[0])&&this.tensorShapes.set(t,[]);return}}checkStaticElementCount(t,n,s,i){if(n.kind!=="list")return;let e=ne(s);if(n.elems.length!==e)throw u("E0325",`tensor \`${t}\` shape mismatch: list has ${n.elems.length} elements and shape ${X(s)} needs ${e}`,i,t.length,"the list length must equal the product of the shape dimensions")}checkBinary(t,n){let s=t.op,i=n!==void 0&&_(n).kind==="Float";if(s==="&&"||s==="||"){let l=this.checkExpr(t.left,R);this.unify(R,l,t.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(l)}\` on the left`);let d=this.checkExpr(t.right,R);return this.unify(R,d,t.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${k(d)}\` on the right`),R}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let l=this.checkExpr(t.left,i?A:void 0),d=this.checkExpr(t.right,i?A:void 0),c=Ve(l),f=Ve(d);if(c||f){if(s==="%")throw u("E0307","`%` is not defined for `Tensor`",t.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(c&&f){let x=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",$=this.staticShapeOf(t.left),v=this.staticShapeOf(t.right);if($&&v&&!Ae($,v))throw u("E0325",`tensor \`${x}\` shape mismatch: ${X($)} and ${X(v)}`,t.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let V=this.unify(l,d,t.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(t,x),$?this.tensorShapes.set(t,$):v&&this.tensorShapes.set(t,v),V}if(s==="*"){if(c){let $=_(d);if($.kind==="Float"||$.kind==="IntLit"){$.kind==="IntLit"&&this.unify(A,d,t.right.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale");let v=this.staticShapeOf(t.left);return v&&this.tensorShapes.set(t,v),l}throw u("E0307",`\`*\` between a Tensor and \`${k(d)}\` is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let x=_(l);if(x.kind==="Float"||x.kind==="IntLit"){x.kind==="IntLit"&&this.unify(A,l,t.left.pos,"the scalar must be a Float"),this.tensorBinary.set(t,"scale_rev");let $=this.staticShapeOf(t.right);return $&&this.tensorShapes.set(t,$),d}throw u("E0307",`\`*\` between \`${k(l)}\` and a Tensor is not defined`,t.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let b=c?"left":"right";throw u("E0307",`\`${s}\` is not defined between a Tensor and \`${k(c?d:l)}\` on the ${b}`,t.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}i&&(this.unify(A,l,t.left.pos),this.unify(A,d,t.right.pos));let g=this.unify(l,d,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(l)}\` and the right side is \`${k(d)}\``),y=_(g);if(y.kind==="Param")throw u("E0307",`\`${s}\` is not available for the type parameter \`${y.name}\``,t.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:g,pos:t.opPos}),s==="%"?N:g}let e=this.checkExpr(t.left),r=this.checkExpr(t.right,e),a=this.unify(e,r,t.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${k(e)}\` and the right side is \`${k(r)}\``);return this.constraints.push({kind:"binary",op:s,operand:a,pos:t.opPos}),R}checkConstraint(t){switch(t.kind){case"binary":{let n=_(t.operand);if(n.kind==="Error")return;let s=k(n),i=t.op;if(n.kind==="Param")throw u("E0307",`\`${i}\` is not available for the type parameter \`${n.name}\``,t.pos,i.length,"a generic function body cannot use operators on a type parameter");if(i==="+"||i==="-"||i==="*"||i==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||i==="+"&&n.kind==="String")return;let e=i==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${i}\` works on two Int values or two Float values`;throw u("E0307",`\`${i}\` is not defined for \`${s}\``,t.pos,i.length,e)}if(i==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw u("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,t.pos,1,"use `/` for Float, or convert the values to Int first")}if(i==="<"||i==="<="||i===">"||i===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw u("E0307",`\`${i}\` works on \`Int\` or \`Float\`, found \`${s}\``,t.pos,i.length,"compare numbers of the same type")}if(i==="=="||i==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;throw u("E0307",`\`${i}\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${s}\``,t.pos,i.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=_(t.operand);if(n.kind==="Param")throw u("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,t.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw u("E0307",`unary \`-\` is not defined for \`${k(n)}\``,t.pos,1,"unary `-` works on Int and Float")}case"print":{let n=_(t.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${k(n)}\``;throw u("E0301",`\`print\` cannot print a value of type ${s}`,t.pos,void 0,"`print` accepts Int, Float, Bool and String")}case"len":{let n=_(t.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?u("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,t.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):u("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${k(n)}\``,t.pos,3)}case"str":{let n=_(t.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?u("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `str` on a type parameter"):u("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${k(n)}\``,t.pos,3)}case"int":{let n=_(t.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?u("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,t.pos,3,"a generic function body cannot use `int` on a type parameter"):u("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${k(n)}\``,t.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=_(t.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?u("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,t.pos,5,"a generic function body cannot use `float` on a type parameter"):u("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${k(n)}\``,t.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=_(t.list);if(n.kind==="List"){this.unify(n.elem,t.value,t.pos,`the list contains \`${k(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw u("E0324",`\`push\` needs a \`List\` as its first argument, found \`${k(n)}\``,t.pos,1)}case"varUnit":{if(_(t.type).kind==="Unit")throw u("E0301",`variable \`${t.name}\` cannot have type \`Unit\``,t.pos,t.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=_(t.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!Vt(t.sig.decl.body))throw u("E0312",`function \`${t.sig.name}\` can finish without returning a value of type \`${k(t.sig.returnType)}\``,t.sig.decl.name.pos,t.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=_(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw u("E0320",`cannot access field \`${t.field}\` on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw u("E0320",`cannot access field \`${t.field}\` on a value of type \`${k(n)}\``,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw u("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos);return}case"fieldAssign":{let n=_(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw u("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,t.pos,t.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw u("E0320",`cannot assign to a field: \`${k(n)}\` is not a struct`,t.pos,t.field.length,"field access works on structs only");let s=this.lookupField(n.name,t.field);if(s===null)throw u("E0320",`struct \`${n.name}\` has no field \`${t.field}\``,t.pos,t.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(t.result,s,t.pos),this.unify(s,t.value,t.pos,`field \`${t.field}\` has type \`${k(s)}\``);return}case"indexRead":{let n=_(t.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw u("E0323",`cannot index into a value of the type parameter \`${n.name}\``,t.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw u("E0323",`only a \`List\` can be indexed, found \`${k(n)}\``,t.pos,1,"indexing works on `List` values only");this.unify(t.result,n.elem,t.pos);return}case"callReturn":{let n=rt(t.sig.returnType,t.map);this.unify(t.result,n,t.pos);return}}}checkMain(){let t=this.signatures.get("main");if(!t){let i=this.program.items[0];throw u("E0317","this program has no `main` function",{file:i?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(t.typeParams.length>0)throw u("E0317","`main` cannot have type parameters",t.decl.name.pos,4,"write `fn main() { ... }`");if(t.params.length!==0)throw u("E0317","`main` must not take parameters",t.decl.name.pos,4,"write `fn main() { ... }`");let n=_(t.returnType);n.kind==="Var"&&(n.instance=H);let s=_(t.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw u("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${k(t.returnType)}\``,t.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function Vt(o){for(let t of o.stmts)if(Ue(t))return!0;return!1}function Ue(o){return o.kind==="return"?!0:o.kind==="if"&&o.else?"stmts"in o.else?Vt(o.then)&&Vt(o.else):Vt(o.then)&&Ue(o.else):!1}function Ve(o){let t=_(o);return t.kind==="Struct"&&Ie(t.name)}function Ae(o,t){if(o.length!==t.length)return!1;for(let n=0;n<o.length;n++)if(o[n]!==t[n])return!1;return!0}function X(o){return"["+o.join(", ")+"]"}function ne(o){let t=1;for(let n of o)t*=n;return t}function He(o){return o.startsWith("List<")}function W(o){return!o.startsWith("List<")||!o.endsWith(">")?null:o.slice(5,-1)}function pt(o){return o.startsWith("fn(")}function Ot(o){if(!pt(o))throw new Error(`internal error: ${o} is not a function type`);let t=(a,l)=>{let d=[],c=0,f=0;for(let g=0;g<a.length;g++){let y=a[g];y==="("||y==="<"?c++:y===")"||y===">"?c--:c===0&&a.startsWith(l,g)&&(d.push(a.slice(f,g)),g+=l.length-1,f=g+1)}return d.push(a.slice(f)),d},n=0,s=-1;for(let a=3;a<o.length;a++){let l=o[a];if(l==="("||l==="<")n++;else if(l===")"||l===">"){if(l===")"&&n===0){s=a;break}n--}}if(s<0||!o.startsWith("->",s+1))throw new Error(`internal error: malformed function type ${o}`);let i=o.slice(3,s),e=i===""?[]:t(i,",").map(a=>a.trim()),r=o.slice(s+3).trim();return{params:e,ret:r}}function F(o){switch(o.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return o.type;case"call":return o.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"closure":case"call_fn":case"map":case"filter":case"fold":case"web":case"io":return o.type;case"push":return"Unit"}}var m=127,E=126,st=124,nt=16,z=8,kn={split:"str_split",join:"str_join",trim:"str_trim",replace:"str_replace",starts_with:"str_starts_with",ends_with:"str_ends_with",upper:"str_upper",lower:"str_lower",char_at:"str_char_at",from_codepoint:"from_codepoint",sort:"list_sort",pow:"pow_f64",round:"round_f64",random:"random_f64"},ie={str_split:{params:[m,m],results:[m]},str_join:{params:[m,m],results:[m]},str_trim:{params:[m],results:[m]},str_replace:{params:[m,m,m],results:[m]},str_contains:{params:[m,m],results:[m]},str_index_of:{params:[m,m],results:[E]},str_starts_with:{params:[m,m],results:[m]},str_ends_with:{params:[m,m],results:[m]},str_upper:{params:[m],results:[m]},str_lower:{params:[m],results:[m]},str_char_at:{params:[m,E],results:[m]},from_codepoint:{params:[E],results:[m]},str_slice:{params:[m,E,E],results:[m]},list_index_of:{params:[m,E,m],results:[E]},list_sort:{params:[m,m],results:[m]},pow_f64:{params:[st,st],results:[st]},round_f64:{params:[st],results:[st]},random_f64:{params:[E],results:[st]},web_on_closure:{params:[E,m,m,m],results:[]},web_fetch:{params:[m,E,m,m],results:[]},web_set_timeout:{params:[E,m],results:[E]},web_set_interval:{params:[E,m],results:[E]},web_clear_timeout:{params:[E],results:[]},web_clear_interval:{params:[E],results:[]}},wn={Int:{name:"print_i64",params:[E],results:[]},Float:{name:"print_f64",params:[st],results:[]},Bool:{name:"print_bool",params:[m],results:[]},String:{name:"print_str",params:[m],results:[]}},D=class{constructor(){L(this,"bytes",[])}byte(t){this.bytes.push(t&255)}raw(t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let i=Number(s&0x7fn);s>>=7n;let e=(i&64)!==0,r=s===0n&&!e||s===-1n&&e;if(this.byte(r?i:i|128),r)break}}f64(t){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,t,!0);let s=new Uint8Array(n);for(let i of s)this.byte(i)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}loadF64(t=0){this.byte(43),this.uleb(3),this.uleb(t)}storeF64(t=0){this.byte(57),this.uleb(3),this.uleb(t)}str(t){let n=new TextEncoder().encode(t);this.uleb(n.length);for(let s of n)this.byte(s)}vec(t){this.uleb(t.length);for(let n of t)this.raw(n)}},M=class{constructor(){L(this,"b",[])}byte(t){this.b.push(t&255)}op(...t){for(let n of t)this.byte(n)}uleb(t){let n=t;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(t,n){let s=BigInt.asIntN(n,t);for(;;){let i=Number(s&0x7fn);s>>=7n;let e=(i&64)!==0,r=s===0n&&!e||s===-1n&&e;if(this.byte(r?i:i|128),r)break}}i32(t){this.byte(65),this.sleb(BigInt(t),32)}i64(t){this.byte(66),this.sleb(t,64)}lget(t){this.byte(32),this.uleb(t)}lset(t){this.byte(33),this.uleb(t)}gget(t){this.byte(35),this.uleb(t)}gset(t){this.byte(36),this.uleb(t)}call(t){this.byte(16),this.uleb(t)}br(t){this.byte(12),this.uleb(t)}brIf(t){this.byte(13),this.uleb(t)}load32(t=0){this.byte(40),this.uleb(2),this.uleb(t)}load64(t=0){this.byte(41),this.uleb(3),this.uleb(t)}store32(t=0){this.byte(54),this.uleb(2),this.uleb(t)}store64(t=0){this.byte(55),this.uleb(3),this.uleb(t)}load8u(t=0){this.byte(45),this.uleb(0),this.uleb(t)}store8(t=0){this.byte(58),this.uleb(0),this.uleb(t)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(t){this.op(4,t)}elseOp(){this.byte(5)}end(){this.byte(11)}},At=["alloc","free_raw","retain","drop_string","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at","list_pop","list_insert","list_remove","drop_closure"];function j(o,t){let n=[],s=0;for(;s<o.length;){let r=o[s],a=1;for(;s+a<o.length&&o[s+a]===r;)a++;let l=new D;l.uleb(a),l.byte(r),n.push(l.bytes),s+=a}let i=new D;i.vec(n),i.raw(t.b),i.byte(11);let e=new D;return e.uleb(i.bytes.length),e.raw(i.bytes),e.bytes}function vn(o,t,n,s){let i=[];{let e=new M;e.lget(0),e.i32(nt+7),e.op(106),e.i32(-8),e.op(113),e.lset(1),e.i32(0),e.lset(7),e.i32(0),e.lset(8),e.i32(0),e.lset(3),e.gget(1),e.lset(2),e.blockVoid(),e.loopVoid(),e.lget(2),e.op(69),e.brIf(1),e.lget(2),e.load32(4),e.lget(1),e.op(79),e.ifVoid(),e.lget(7),e.op(69),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.elseOp(),e.lget(2),e.load32(4),e.lget(7),e.load32(4),e.op(73),e.ifVoid(),e.lget(2),e.lset(7),e.lget(3),e.lset(8),e.end(),e.end(),e.end(),e.lget(2),e.lset(3),e.lget(2),e.load32(12),e.lset(2),e.br(0),e.end(),e.end(),e.lget(7),e.op(69),e.ifVoid(),e.gget(0),e.lset(4),e.lget(4),e.lget(1),e.op(106),e.gset(0),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(75),e.ifVoid(),e.gget(0),e.op(63,0),e.i32(16),e.op(116),e.op(107),e.i32(65535),e.op(106),e.i32(16),e.op(118),e.op(64,0),e.op(26),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.lget(1),e.store32(4),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(nt),e.op(106),e.op(15),e.end(),e.lget(7),e.lset(4),e.lget(7),e.lset(2),e.lget(8),e.lset(3),e.lget(3),e.op(69),e.ifVoid(),e.lget(2),e.load32(12),e.gset(1),e.elseOp(),e.lget(3),e.lget(2),e.load32(12),e.store32(12),e.end(),e.lget(2),e.load32(4),e.lget(1),e.op(107),e.lset(5),e.lget(5),e.i32(32),e.op(79),e.ifVoid(),e.lget(2),e.lget(1),e.store32(4),e.lget(2),e.lget(1),e.op(106),e.lset(6),e.lget(6),e.lget(5),e.store32(4),e.lget(6),e.gget(1),e.store32(12),e.lget(6),e.gset(1),e.end(),e.lget(4),e.i32(1),e.store32(0),e.lget(4),e.i32(0),e.store32(8),e.lget(4),e.i32(nt),e.op(106),i.push(j([m,m,m,m,m,m,m,m],e))}{let e=new M;e.lget(0),e.i32(nt),e.op(107),e.lset(1),e.lget(1),e.gget(1),e.store32(12),e.lget(1),e.gset(1),i.push(j([m],e))}{let e=new M;e.lget(0),e.op(69),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.lget(0),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.lget(1),e.i32(1),e.op(106),e.store32(0),e.lget(0),i.push(j([m],e))}{let e=new M;e.lget(0),e.op(69),e.ifVoid(),e.op(15),e.end(),e.lget(0),e.i32(nt),e.op(107),e.load32(0),e.lset(1),e.lget(1),e.i32(0),e.op(72),e.ifVoid(),e.op(15),e.end(),e.lget(1),e.i32(1),e.op(107),e.lset(1),e.lget(0),e.i32(nt),e.op(107),e.lget(1),e.store32(0),e.lget(1),e.op(69),e.ifVoid(),e.lget(0),e.call(o.free_raw),e.end(),i.push(j([m,m],e))}{let e=new M;e.i32(0),e.lset(3),e.blockVoid(),e.loopVoid(),e.lget(3),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(3),e.op(106),e.lget(1),e.lget(3),e.op(106),e.load8u(0),e.store8(0),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),i.push(j([m],e))}{let e=new M;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(o.alloc),e.lset(4),e.lget(4),e.lget(5),e.store32(0),e.lget(4),e.i32(4),e.op(106),e.lget(0),e.i32(4),e.op(106),e.lget(2),e.call(o.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(2),e.op(106),e.lget(1),e.i32(4),e.op(106),e.lget(3),e.call(o.memcpy),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),i.push(j([m,m,m,m],e))}{let e=new M;e.lget(0),e.load32(0),e.lset(2),e.lget(1),e.load32(0),e.lset(3),e.lget(2),e.lget(3),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.i32(0),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(2),e.op(79),e.brIf(1),e.lget(0),e.lget(4),e.op(106),e.load8u(4),e.lget(1),e.lget(4),e.op(106),e.load8u(4),e.op(71),e.ifVoid(),e.i32(0),e.op(15),e.end(),e.lget(4),e.i32(1),e.op(106),e.lset(4),e.br(0),e.end(),e.end(),e.i32(1),i.push(j([m,m,m],e))}{let e=new M;e.lget(0),e.i64(0n),e.op(83),e.lset(1),e.lget(1),e.ifResult(E),e.i64(0n),e.lget(0),e.op(125),e.op(5),e.lget(0),e.end(),e.lset(2),e.i32(1),e.lset(3),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(7),e.i64(10n),e.op(90),e.op(69),e.brIf(1),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(3),e.i32(1),e.op(106),e.lset(3),e.br(0),e.end(),e.end(),e.lget(3),e.lget(1),e.op(106),e.lset(5),e.lget(5),e.i32(5),e.op(106),e.call(o.alloc),e.lset(4),e.lget(4),e.lget(5),e.store32(0),e.lget(5),e.i32(3),e.op(106),e.lset(6),e.lget(2),e.lset(7),e.blockVoid(),e.loopVoid(),e.lget(4),e.lget(6),e.op(106),e.lget(7),e.i64(10n),e.op(130),e.op(167),e.i32(48),e.op(106),e.store8(0),e.lget(7),e.i64(10n),e.op(128),e.lset(7),e.lget(6),e.i32(1),e.op(107),e.lset(6),e.lget(7),e.op(80),e.op(69),e.brIf(0),e.end(),e.end(),e.lget(1),e.ifVoid(),e.lget(4),e.i32(4),e.op(106),e.i32(45),e.store8(0),e.end(),e.lget(4),e.i32(4),e.op(106),e.lget(5),e.op(106),e.i32(0),e.store8(0),e.lget(4),i.push(j([m,E,m,m,m,m,E],e))}{let e=new M;e.lget(0),e.ifResult(m),e.i32(t),e.op(5),e.i32(n),e.end(),i.push(j([],e))}{let e=new M;e.i32(24),e.call(o.alloc),e.lset(0),e.lget(0),e.i64(0n),e.store64(0),e.lget(0),e.i64(0n),e.store64(8),e.lget(0),e.i32(0),e.store32(16),e.lget(0),i.push(j([m],e))}{let e=new M;e.lget(0),e.load64(0),e.lset(2),e.lget(0),e.load64(8),e.lset(3),e.lget(2),e.lget(3),e.op(81),e.ifVoid(),e.lget(3),e.i64(0n),e.op(81),e.ifResult(E),e.i64(4n),e.elseOp(),e.lget(3),e.i64(2n),e.op(126),e.end(),e.lset(4),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.call(o.alloc),e.lset(5),e.lget(2),e.i64(0n),e.op(85),e.ifVoid(),e.lget(5),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.call(o.memcpy),e.end(),e.lget(0),e.load32(16),e.op(69),e.op(69),e.ifVoid(),e.lget(0),e.load32(16),e.call(o.free_raw),e.end(),e.lget(0),e.lget(5),e.store32(16),e.lget(0),e.lget(4),e.store64(8),e.end(),e.lget(0),e.load32(16),e.lget(2),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lget(1),e.store64(0),e.lget(0),e.lget(2),e.i64(1n),e.op(124),e.store64(0),i.push(j([E,E,E,m],e))}{let e=new M;e.lget(0),e.load64(0),i.push(j([],e))}{let e=new M;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(1),e.lget(0),e.load64(0),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),i.push(j([],e))}{let e=new M;e.lget(0),e.load64(0),e.op(80),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.lget(0),e.load64(0),e.i64(1n),e.op(125),e.store64(0),e.lget(0),e.load32(16),e.lget(0),e.load64(0),e.i64(8n),e.op(126),e.op(167),e.op(106),e.load64(0),i.push(j([],e))}{let e=new M;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(85),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.i64(0n),e.call(o.list_push),e.lget(3),e.lset(4),e.blockVoid(),e.loopVoid(),e.lget(1),e.lget(4),e.op(83),e.op(69),e.brIf(1),e.lget(0),e.load32(16),e.lget(4),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(5),e.i32(8),e.op(107),e.load64(0),e.store64(0),e.lget(4),e.i64(1n),e.op(125),e.lset(4),e.br(0),e.end(),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(5),e.lget(5),e.lget(2),e.store64(0),i.push(j([E,E,m],e))}{let e=new M;e.lget(1),e.i64(0n),e.op(83),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load64(0),e.lset(3),e.lget(1),e.lget(3),e.op(89),e.ifVoid(),e.op(0),e.end(),e.lget(0),e.load32(16),e.lget(1),e.i64(8n),e.op(126),e.op(167),e.op(106),e.lset(4),e.lget(4),e.load64(0),e.lset(2),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.i32(0),e.op(75),e.ifVoid(),e.lget(4),e.lget(4),e.i32(8),e.op(106),e.lget(3),e.lget(1),e.op(125),e.i64(1n),e.op(125),e.i64(8n),e.op(126),e.op(167),e.call(o.memcpy),e.end(),e.lget(0),e.lget(3),e.i64(1n),e.op(125),e.store64(0),e.lget(2),i.push(j([E,E,m],e))}{let e=new M;ze(e),e.lget(0),e.lget(0),e.load32(z),e.op(17),e.uleb(s),e.uleb(0),e.lget(0),e.call(o.free_raw),i.push(j([m],e))}return i}function ft(o,t){return t.structs.some(n=>n.name===o)}function mt(o,t){return t.enums.some(n=>n.name===o)}function dt(o,t){return o==="String"||o.startsWith("List<")||ft(o,t)||mt(o,t)||pt(o)}function _t(o,t){switch(o){case"Int":return E;case"Float":return st;case"Bool":return m;case"String":return m;case"Unit":return null;default:return dt(o,t)?m:null}}function Et(o,t){return o.structs.find(n=>n.name===t)??null}function Rt(o,t){return o.enums.find(n=>n.name===t)??null}function We(o,t){let n=Et(o,t);if(!n)throw new Error(`internal error: unknown struct ${t}`);return Math.max(z,n.fields.length*z)}function Ct(o,t,n){let s=Et(o,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let i=s.fields.findIndex(e=>e.name===n);if(i<0)throw new Error(`internal error: unknown field ${t}.${n}`);return i*z}function Tn(o,t,n){let s=Et(o,t);if(!s)throw new Error(`internal error: unknown struct ${t}`);let i=s.fields.find(e=>e.name===n);if(!i)throw new Error(`internal error: unknown field ${t}.${n}`);return i.type}function qe(o,t){let n=Rt(o,t);if(!n)throw new Error(`internal error: unknown enum ${t}`);let s=Math.max(0,...n.variants.map(i=>i.fields.length));return z*(1+s)}function Ke(o,t){if(o==="Int"||o==="Float"||o==="Bool"||o==="Unit"||o==="String")return null;if(o.startsWith("List<")){let n=W(o);return n===null?`the Wasm back end does not support the type \`${o}\``:Ke(n,t)}return ft(o,t)||mt(o,t)||pt(o)?null:`the Wasm back end does not support \`${o}\``}function _n(o){let t=(e,r)=>{throw u("E0401",r,e,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(e,r)=>{let a=Ke(e,o);a&&t(r,a)},s=e=>{switch(e.kind){case"string":case"int":case"float":case"bool":return;case"var":n(e.type,e.pos);return;case"call":n(e.type,e.pos);for(let r of e.args)s(r);return;case"closure":n(e.fnType,e.pos),n(e.type,e.pos);for(let r of e.captures)n(r.type,e.pos),s(r.value);return;case"call_fn":n(e.fnType,e.pos),n(e.type,e.pos),s(e.callee);for(let r of e.args)s(r);return;case"map":case"filter":n(e.fnType,e.pos),n(e.elemType,e.pos),n(e.type,e.pos),e.kind==="map"&&n(e.outType,e.pos),s(e.list),s(e.fn);return;case"fold":n(e.fnType,e.pos),n(e.elemType,e.pos),n(e.accType,e.pos),n(e.type,e.pos),s(e.list),s(e.init),s(e.fn);return;case"print":n(e.argType,e.pos),s(e.arg);return;case"unary":n(e.type,e.pos),n(e.operandType,e.pos),s(e.operand);return;case"binary":n(e.type,e.pos),n(e.operandType,e.pos),s(e.left),s(e.right);return;case"builtin":n(e.type,e.pos);for(let r of e.argTypes)n(r,e.pos);for(let r of e.args)s(r);return;case"struct_lit":n(e.type,e.pos);for(let r of e.fields)n(r.type,e.pos),s(r.value);return;case"field":n(e.type,e.pos),s(e.base);return;case"variant":n(e.type,e.pos);for(let r of e.args)s(r);return;case"match":n(e.scrutineeType,e.pos),n(e.type,e.pos),s(e.scrutinee);for(let r of e.arms){for(let a of r.bindings)n(a.type,e.pos);s(r.body)}return;case"list":n(e.type,e.pos),n(e.elemType,e.pos);for(let r of e.elems)s(r);return;case"index":n(e.baseType,e.pos),n(e.elemType,e.pos),n(e.type,e.pos),s(e.base),s(e.index);return;case"if_expr":n(e.type,e.pos),s(e.cond),s(e.thenExpr),s(e.elseExpr);return;case"push":n(F(e.list),e.pos),n(e.elemType,e.pos),s(e.list),s(e.value);return;case"web":n(e.type,e.pos);for(let r of e.args)s(r);return;case"io":throw u("E0401","the `io` module works only in native builds",e.pos,1,"build or run this program with the default native target (std/io reads files and stdin)")}},i=e=>{for(let r of e.stmts)switch(r.kind){case"let":n(r.type,r.pos),s(r.init);break;case"assign":n(r.type,r.pos),s(r.value);break;case"field_assign":n(r.fieldType,r.pos),s(r.target),s(r.value);break;case"if":s(r.cond),i(r.then),r.else&&i(r.else);break;case"while":s(r.cond),i(r.body);break;case"for":n(F(r.iterable),r.pos),s(r.iterable),i(r.body);break;case"return":n(r.valueType,r.pos),r.value&&s(r.value);break;case"expr":s(r.expr);break;default:break}};for(let e of o.functions){n(e.returnType,e.pos);for(let r of e.params)n(r.type,e.pos);i(e.body)}}var re=class{constructor(t,n){L(this,"fn");L(this,"w",new D);L(this,"locals",[]);L(this,"paramCount");L(this,"scopes",[]);L(this,"scopeVars",[]);L(this,"labels",[]);L(this,"ctx");L(this,"mod");this.fn=t;let i=(t.captures?.length??0)>0?1:0;this.paramCount=i+t.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let e=0;e<t.params.length;e++)this.scopes[0].set(t.params[e].name,i+e);if(t.captures)for(let e=0;e<t.captures.length;e++){let r=t.captures[e],a=this.declareTemp(r.type);this.getLocal(0);let l=z*(2+e);r.type==="Int"?this.w.load64(l):r.type==="Float"?this.w.loadF64(l):this.w.load32(l),this.setLocal(a),this.scopes[0].set(r.name,a)}}op(...t){this.w.raw(t)}ifVoid(){this.op(4,64)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(t){let n=_t(t,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${t}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(t,n){let s=_t(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let i=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(t,i),i}bindVar(t,n){let s=this.bind(t,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(t){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(t);if(s!==void 0)return s}throw new Error(`internal error: variable ${t} not found in Wasm back end`)}labelDepth(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(t){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===t)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(t){this.op(33),this.w.uleb(t)}getLocal(t){this.op(32),this.w.uleb(t)}i32(t){this.op(65),this.w.sleb(BigInt(t),32)}i64(t){this.op(66),this.w.sleb(t,64)}brIf(t){this.op(13),this.w.uleb(t)}br(t){this.op(12),this.w.uleb(t)}ifResult(t){this.op(4,t)}elseOp(){this.op(5)}isHeap(t){return dt(t,this.mod)}callHelper(t){this.op(16),this.w.uleb(this.ctx.helperIndex(t))}dropTop(t){this.isHeap(t)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(t)))}cloneTop(t){this.isHeap(t)&&(ft(t,this.mod)||mt(t,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(t))):this.callHelper("retain"))}releaseVars(t){for(let n=t.length-1;n>=0;n--){let s=t[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let t=this.scopeVars[this.scopeVars.length-1];t&&this.releaseVars(t)}releaseScopesAbove(t){for(let n=this.scopeVars.length-1;n>=t;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let t=this.scopeVars.length-1;t>=0;t--)this.releaseVars(this.scopeVars[t])}block(t){this.pushScope();for(let n of t.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(t){t==="Int"?this.w.load64(0):t==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(t){t==="Int"?this.w.store64(0):t==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=F(t.base);this.w.load32(Ct(this.mod,n,t.field));return}throw new Error(`internal error: expression of kind ${t.kind} is not a struct lvalue`)}emitFieldAddress(t){this.emitBaseStructPtr(t.base);let n=F(t.base),s=Ct(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(t){return t.kind==="var"?!0:t.kind==="field"?this.isBorrowableBase(t.base):!1}emitBorrowedHeapPtr(t){if(t.kind==="var"){this.getLocal(this.lookup(t.name));return}if(t.kind==="field"){this.emitBaseStructPtr(t.base);let n=F(t.base),s=Ct(this.mod,n,t.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${t.kind} is not a borrowed heap pointer`)}emitIndexAddress(t,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(t),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(t),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(t){switch(t.kind){case"let":{this.expr(t.init);let n=this.bindVar(t.name,t.type);this.setLocal(n);return}case"assign":{let n=this.lookup(t.name);if(this.isHeap(t.type)){this.expr(t.value);let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(n),this.dropTop(t.type),this.getLocal(s),this.setLocal(n)}else this.expr(t.value),this.setLocal(n);return}case"field_assign":{if(t.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(t.value);let n=this.declareTemp(t.fieldType);this.setLocal(n),this.emitFieldAddress(t.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.isHeap(t.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(t.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(t.fieldType);return}case"if":{this.expr(t.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(t.then),t.else&&(this.op(5),this.block(t.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.expr(t.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(t.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(t.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,F(t.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let i=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:i}),this.op(3,64),this.labels.push({kind:"loop",boundary:i}),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:i}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let e=t.varType;this.isHeap(e)?(this.w.load32(0),this.cloneTop(e)):this.emitLoadAt(e);let r=this.bindVar(t.varName,t.varType);this.setLocal(r);for(let a of t.body.stmts)this.stmt(a);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(t.value===null)this.releaseAllScopes(),this.op(15);else if(t.valueType==="Unit")this.expr(t.value),this.releaseAllScopes(),this.op(15);else{this.expr(t.value);let n=this.declareTemp(t.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let i=this.labels[s].kind;if(i==="loop"||i==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(t.expr),F(t.expr)!=="Unit"&&(this.isHeap(F(t.expr))?this.dropTop(F(t.expr)):this.op(26));return}}}callImport(t){this.op(16),this.w.uleb(this.ctx.importIndex(t))}binary(t){let n=t.op;if(n==="&&"){this.expr(t.left),this.op(4,m),this.expr(t.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(t.left),this.op(4,m,65),this.w.sleb(1n,32),this.op(5),this.expr(t.right),this.op(11);return}let s=t.operandType;if(s==="String"){this.expr(t.left);let i=this.declareTemp("String");this.setLocal(i),this.expr(t.right);let e=this.declareTemp("String");if(this.setLocal(e),this.getLocal(i),this.getLocal(e),n==="+"){this.callHelper("concat");let r=this.declareTemp("String");this.setLocal(r),this.getLocal(i),this.dropTop("String"),this.getLocal(e),this.dropTop("String"),this.getLocal(r);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let r=this.declareTemp("Bool");this.setLocal(r),this.getLocal(i),this.dropTop("String"),this.getLocal(e),this.dropTop("String"),this.getLocal(r);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(t.left),this.expr(t.right),s==="Int"){let i={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(i[n]);return}if(s==="Float"){let i={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(i[n]);return}if(s==="Bool"){let i={"==":70,"!=":71};this.op(i[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(t){this.expr(t.scrutinee);let n=this.declareTemp(t.scrutineeType);this.setLocal(n);let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type)),this.op(2,64);for(let i of t.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(i.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let r=0;r<i.bindings.length;r++){let a=i.bindings[r];this.getLocal(n);let l=z*(1+r);this.isHeap(a.type)?(this.w.load32(l),this.cloneTop(a.type)):(l!==0&&(this.op(65),this.w.sleb(BigInt(l),32),this.op(106)),this.emitLoadAt(a.type));let d=this.bindVar(a.name,a.type);this.setLocal(d)}let e=F(i.body);this.expr(i.body),s===null?(e!=="Unit"&&(this.isHeap(e)?this.dropTop(e):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(t.scrutineeType),s!==null&&this.getLocal(s)}extendedBuiltin(t){let n=t.name,s=t.args,i=t.argTypes,e=c=>{this.expr(s[c]);let f=this.declareTemp("String");return this.setLocal(f),f},r=c=>{this.expr(s[c]);let f=this.declareTemp("Int");return this.setLocal(f),f},a=c=>{this.expr(s[c]);let f=this.declareTemp("Float");return this.setLocal(f),f},l=c=>{this.getLocal(c),this.dropTop("String")},d=(c,f)=>{let g=[];for(let b=0;b<f;b++)g.push(e(b));for(let b of g)this.getLocal(b);this.callImport(c);let y=this.declareTemp(t.type);this.setLocal(y);for(let b=g.length-1;b>=0;b--)l(g[b]);this.getLocal(y)};if(n==="split")return d("str_split",2),!0;if(n==="join"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=e(1);this.getLocal(c),this.getLocal(f),this.callImport("str_join");let g=this.declareTemp("String");return this.setLocal(g),l(f),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="trim"||n==="upper"||n==="lower")return d(n==="trim"?"str_trim":n==="upper"?"str_upper":"str_lower",1),!0;if(n==="replace")return d("str_replace",3),!0;if(n==="starts_with"||n==="ends_with"){let c=e(0),f=e(1);this.getLocal(c),this.getLocal(f),this.callImport(n==="starts_with"?"str_starts_with":"str_ends_with");let g=this.declareTemp("Bool");return this.setLocal(g),l(f),l(c),this.getLocal(g),!0}if(n==="parse_int"||n==="parse_float"){let c=e(0);this.getLocal(c),this.callImport(n==="parse_int"?"parse_i64":"parse_f64");let f=n==="parse_int"?"Int":"Float",g=this.declareTemp(f);return this.setLocal(g),l(c),this.getLocal(g),!0}if(n==="from_int")return this.expr(s[0]),this.callHelper("from_i64"),!0;if(n==="from_float")return this.expr(s[0]),this.callImport("str_f64"),!0;if(n==="from_codepoint")return this.expr(s[0]),this.callImport("from_codepoint"),!0;if(n==="char_at"){let c=e(0),f=r(1);this.getLocal(c),this.getLocal(f),this.callImport("str_char_at");let g=this.declareTemp("String");return this.setLocal(g),l(c),this.getLocal(g),!0}if(n==="contains"||n==="index_of"){if(i[0]==="String"){let I=e(0),x=e(1);this.getLocal(I),this.getLocal(x),this.callImport(n==="contains"?"str_contains":"str_index_of");let $=n==="contains"?"Bool":"Int",v=this.declareTemp($);return this.setLocal(v),l(x),l(I),this.getLocal(v),!0}this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]);this.expr(s[1]);let g=this.declareTemp(f);this.setLocal(g),this.getLocal(c),this.getLocal(g),f==="Float"?this.op(189):(f==="Bool"||this.isHeap(f))&&this.op(173);let y=f==="Int"||f==="IntLit"?0:f==="Float"?1:f==="Bool"?2:3;this.op(65),this.w.sleb(BigInt(y),32),this.callImport("list_index_of");let b=this.declareTemp("Int");return this.setLocal(b),this.isHeap(f)&&(this.getLocal(g),this.dropTop(f)),this.getLocal(c),this.dropTop(i[0]),n==="index_of"?(this.getLocal(b),!0):(this.getLocal(b),this.i64(0n),this.op(89),!0)}if(n==="slice"){if(i[0]==="String"){let $=e(0),v=r(1),V=r(2);this.getLocal($),this.getLocal(v),this.getLocal(V),this.callImport("str_slice");let U=this.declareTemp("String");return this.setLocal(U),l($),this.getLocal(U),!0}this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]),g=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.expr(s[1]),this.setLocal(g);let y=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.expr(s[2]),this.setLocal(y),this.getLocal(g),this.i64(0n),this.op(83),this.ifVoid(),this.i64(0n),this.setLocal(g),this.end(),this.getLocal(y),this.getLocal(c),this.callHelper("list_len"),this.op(85),this.ifVoid(),this.getLocal(c),this.callHelper("list_len"),this.setLocal(y),this.end(),this.callHelper("list_new");let b=this.declareTemp(i[0]);this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.getLocal(g),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(y),this.op(89),this.brIf(1);let x=this.emitLoadListElem(c,I,f);return this.emitPushListElem(b,x,f),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="pop"||n==="insert"||n==="remove_at"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]);if(n==="pop")this.getLocal(c),this.callHelper("list_pop");else{let y=r(1);if(n==="remove_at")this.getLocal(c),this.getLocal(y),this.callHelper("list_remove");else{this.expr(s[2]);let b=this.declareTemp(f);return this.setLocal(b),this.getLocal(c),this.getLocal(y),this.getLocal(b),f==="Float"?this.op(189):(f==="Bool"||this.isHeap(f))&&this.op(173),this.callHelper("list_insert"),this.getLocal(c),this.dropTop(i[0]),!0}}f==="Float"?this.op(191):(f==="Bool"||this.isHeap(f))&&this.op(167);let g=this.declareTemp(f);return this.setLocal(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="reverse"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]);this.callHelper("list_new");let g=this.declareTemp(i[0]);this.setLocal(g);let y=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.getLocal(c),this.callHelper("list_len"),this.i64(1n),this.op(125),this.setLocal(y),this.blockVoid(),this.loopVoid(),this.getLocal(y),this.i64(0n),this.op(83),this.brIf(1);let b=this.emitLoadListElem(c,y,f);return this.emitPushListElem(g,b,f),this.getLocal(y),this.i64(1n),this.op(125),this.setLocal(y),this.br(0),this.end(),this.end(),this.getLocal(c),this.dropTop(i[0]),this.getLocal(g),!0}if(n==="sort"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]),g=f==="Int"||f==="IntLit"?0:f==="Float"?1:2;this.getLocal(c),this.op(65),this.w.sleb(BigInt(g),32),this.callImport("list_sort");let y=this.declareTemp(i[0]);return this.setLocal(y),this.getLocal(c),this.dropTop(i[0]),this.getLocal(y),!0}if(n==="find"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]);this.expr(s[1]);let g=i[1],y=this.declareTemp(g);this.setLocal(y);let b=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(-1n),this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(0n),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let x=this.emitLoadListElem(c,I,f);this.callClosure(y,g,[{idx:x,type:f}]);let $=this.declareTemp("Bool");return this.setLocal($),this.isHeap(f)&&(this.getLocal(x),this.dropTop(f)),this.getLocal($),this.ifVoid(),this.getLocal(I),this.setLocal(b),this.br(2),this.end(),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end(),this.getLocal(y),this.dropTop(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="sort_by"){this.expr(s[0]);let c=this.declareTemp(i[0]);this.setLocal(c);let f=W(i[0]);this.expr(s[1]);let g=i[1],y=this.declareTemp(g);this.setLocal(y),this.callHelper("list_new");let b=this.declareTemp(i[0]);this.setLocal(b);let I=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(0n),this.setLocal(I),this.blockVoid(),this.loopVoid(),this.getLocal(I),this.getLocal(c),this.callHelper("list_len"),this.op(89),this.brIf(1);let x=this.emitLoadListElem(c,I,f);this.emitPushListElem(b,x,f),this.getLocal(I),this.i64(1n),this.op(124),this.setLocal(I),this.br(0),this.end(),this.end();let $=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.i64(1n),this.setLocal($);let v=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let V=this.declareTemp("Int");this.locals[this.locals.length-1]=m;let U=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let G=this.declareTemp("Int");this.locals[this.locals.length-1]=E;let P=this.declareTemp("Bool");this.blockVoid(),this.loopVoid(),this.getLocal($),this.getLocal(b),this.callHelper("list_len"),this.op(89),this.brIf(1),this.getLocal($),this.setLocal(v),this.blockVoid(),this.loopVoid(),this.getLocal(v),this.i64(0n),this.op(87),this.brIf(1),this.getLocal(b),this.w.load32(16),this.getLocal(v),this.i64(8n),this.op(126),this.op(167),this.op(106),this.setLocal(V),this.getLocal(V),this.w.load64(0),this.setLocal(U),this.getLocal(V),this.i32(8),this.op(107),this.w.load64(0),this.setLocal(G);let J=U,Z=G;return f==="Float"?(this.getLocal(U),this.op(191),J=this.declareTemp("Float"),this.setLocal(J),this.getLocal(G),this.op(191),Z=this.declareTemp("Float"),this.setLocal(Z)):(f==="Bool"||this.isHeap(f))&&(this.getLocal(U),this.op(167),J=this.declareTemp(f),this.setLocal(J),this.getLocal(G),this.op(167),Z=this.declareTemp(f),this.setLocal(Z)),this.callClosure(y,g,[{idx:J,type:f},{idx:Z,type:f}]),this.setLocal(P),this.getLocal(P),this.op(69),this.brIf(1),this.getLocal(V),this.getLocal(G),this.w.store64(0),this.getLocal(V),this.i32(8),this.op(107),this.getLocal(U),this.w.store64(0),this.getLocal(v),this.i64(1n),this.op(125),this.setLocal(v),this.br(0),this.end(),this.end(),this.getLocal($),this.i64(1n),this.op(124),this.setLocal($),this.br(0),this.end(),this.end(),this.getLocal(y),this.dropTop(g),this.getLocal(c),this.dropTop(i[0]),this.getLocal(b),!0}if(n==="abs"){if(i[0]==="Float")this.expr(s[0]),this.op(153);else{this.expr(s[0]);let c=this.declareTemp("Int");this.setLocal(c),this.getLocal(c),this.i64(0n),this.op(83),this.ifResult(E),this.i64(0n),this.getLocal(c),this.op(125),this.elseOp(),this.getLocal(c),this.end()}return!0}if(n==="floor"||n==="ceil")return this.expr(s[0]),this.op(n==="floor"?156:155),!0;if(n==="round")return this.expr(s[0]),this.callImport("round_f64"),!0;if(n==="min"||n==="max"){let c=i[0]==="Float"?"Float":"Int",f=c==="Float"?a(0):r(0),g=c==="Float"?a(1):r(1);return this.getLocal(f),this.getLocal(g),this.getLocal(f),this.getLocal(g),c==="Float"?this.op(n==="min"?99:100):this.op(n==="min"?83:85),this.op(27),!0}if(n==="pow"){let c=a(0),f=a(1);return this.getLocal(c),this.getLocal(f),this.callImport("pow_f64"),!0}return n==="sqrt"?(this.expr(s[0]),this.op(159),!0):n==="random"?(this.expr(s[0]),this.callImport("random_f64"),!0):!1}builtin(t){if(this.extendedBuiltin(t))return;let n=t.argTypes[0];if(t.name==="assert"){this.expr(t.args[0]),this.op(69),this.op(4,64),t.args[1]?this.expr(t.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(t.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(t.name==="len"){this.expr(t.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let i=this.declareTemp("Int");this.setLocal(i),this.getLocal(s),this.dropTop(n),this.getLocal(i);return}if(t.name==="str"){if(n==="String"){this.expr(t.args[0]);return}if(n==="Int"){this.expr(t.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(t.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(t.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(t.name==="float"){if(n==="String"){this.expr(t.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let i=this.declareTemp("Float");this.setLocal(i),this.getLocal(s),this.dropTop("String"),this.getLocal(i);return}this.expr(t.args[0]),this.op(185);return}if(t.name==="int"){if(n==="String"){this.expr(t.args[0]);let i=this.declareTemp("String");this.setLocal(i),this.getLocal(i),this.callImport("parse_i64");let e=this.declareTemp("Int");this.setLocal(e),this.getLocal(i),this.dropTop("String"),this.getLocal(e);return}let s=this.declareTemp("Float");this.expr(t.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${t.name} reached the Wasm back end`)}callClosure(t,n,s){this.getLocal(t);for(let i of s)this.getLocal(i.idx);this.getLocal(t),this.w.load32(0),this.op(17),this.w.uleb(this.ctx.fnTypeIndex(n)),this.w.uleb(0)}emitLoadListElem(t,n,s){this.getLocal(t),this.getLocal(n),this.callHelper("list_at");let i=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(i);let e=this.declareTemp(s);return this.isHeap(s)?(this.getLocal(i),this.w.load32(0),this.cloneTop(s)):(this.getLocal(i),this.emitLoadAt(s)),this.setLocal(e),e}emitPushListElem(t,n,s){this.getLocal(t),this.getLocal(n),s==="Float"?this.op(189):s==="Bool"?this.op(173):this.isHeap(s)&&this.op(173),this.callHelper("list_push")}fnBuiltin(t){this.expr(t.list);let n=this.declareTemp(F(t.list));this.setLocal(n);let s=-1;t.kind==="fold"&&(s=this.declareTemp(t.accType),this.expr(t.init),this.setLocal(s)),this.expr(t.fn);let i=this.declareTemp(t.fnType);if(this.setLocal(i),t.kind==="map"||t.kind==="filter"){this.callHelper("list_new");let l=this.declareTemp(t.type);this.setLocal(l);let d=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(d),this.blockVoid(),this.loopVoid(),this.getLocal(d),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let c=this.emitLoadListElem(n,d,t.elemType);if(this.callClosure(i,t.fnType,[{idx:c,type:t.elemType}]),t.kind==="map"){let f=this.declareTemp(t.outType);this.setLocal(f),this.isHeap(t.elemType)&&(this.getLocal(c),this.dropTop(t.elemType)),this.emitPushListElem(l,f,t.outType)}else{let f=this.declareTemp("Bool");this.setLocal(f),this.getLocal(f),this.ifVoid(),this.emitPushListElem(l,c,t.elemType),this.isHeap(t.elemType)&&(this.op(5),this.getLocal(c),this.dropTop(t.elemType)),this.end()}this.getLocal(d),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(d),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(F(t.list)),this.getLocal(l);return}let e=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.op(66),this.w.sleb(0n,64),this.setLocal(e),this.blockVoid(),this.loopVoid(),this.getLocal(e),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(1);let r=this.emitLoadListElem(n,e,t.elemType);this.callClosure(i,t.fnType,[{idx:s,type:t.accType},{idx:r,type:t.elemType}]);let a=this.declareTemp(t.accType);this.setLocal(a),this.isHeap(t.accType)&&(this.getLocal(s),this.dropTop(t.accType)),this.getLocal(a),this.setLocal(s),this.isHeap(t.elemType)&&(this.getLocal(r),this.dropTop(t.elemType)),this.getLocal(e),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(e),this.op(12),this.w.uleb(0),this.end(),this.end(),this.getLocal(i),this.dropTop(t.fnType),this.getLocal(n),this.dropTop(F(t.list)),this.getLocal(s)}expr(t){switch(t.kind){case"int":this.op(66),this.w.sleb(t.value,64);return;case"float":this.op(68),this.w.f64(t.value);return;case"bool":this.op(65),this.w.sleb(t.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(t.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(t.name);this.getLocal(n),this.isHeap(t.type)&&this.cloneTop(t.type);return}case"call":{let n=[];for(let i of t.args){let e=F(i);this.expr(i);let r=this.declareTemp(e);this.setLocal(r),n.push({idx:r,type:e})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(t.name));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let e=n[i];this.isHeap(e.type)&&(this.getLocal(e.idx),this.dropTop(e.type))}s!==null&&this.getLocal(s);return}case"print":{if(t.argType==="String"){this.expr(t.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(t.argType);if(!n)throw new Error(`internal error: no print import for ${t.argType}`);this.expr(t.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(t.op==="-"){t.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(t.operand),this.op(125)):(this.expr(t.operand),this.op(154));return}this.expr(t.operand),this.op(69);return}case"binary":this.binary(t);return;case"builtin":this.builtin(t);return;case"struct_lit":{let n=We(this.mod,t.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s);for(let i of t.fields){let e=i.type;this.expr(i.value);let r=this.declareTemp(e);this.setLocal(r),this.getLocal(s);let a=Ct(this.mod,t.name,i.name);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(r),this.emitStoreAt(e)}this.getLocal(s);return}case"field":{let n=F(t.base),s=Tn(this.mod,n,t.field),i=Ct(this.mod,n,t.field);if(this.isBorrowableBase(t.base)){t.base.kind==="var"?this.getLocal(this.lookup(t.base.name)):this.emitBaseStructPtr(t.base),i!==0&&(this.op(65),this.w.sleb(BigInt(i),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(t.base);let e=this.declareTemp(n);this.setLocal(e),this.isHeap(s)?(this.getLocal(e),this.w.load32(i),this.cloneTop(s)):(this.getLocal(e),s==="Int"?this.w.load64(i):s==="Float"?this.w.loadF64(i):this.w.load32(i));let r=this.declareTemp(s);this.setLocal(r),this.getLocal(e),this.dropTop(n),this.getLocal(r);return}case"variant":{let n=qe(this.mod,t.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s),this.getLocal(s),this.op(65),this.w.sleb(BigInt(t.variantIndex),32),this.w.store32(0);for(let i=0;i<t.args.length;i++){let e=t.args[i],r=F(e);this.expr(e);let a=this.declareTemp(r);this.setLocal(a),this.getLocal(s);let l=z*(1+i);this.op(65),this.w.sleb(BigInt(l),32),this.op(106),this.getLocal(a),this.emitStoreAt(r)}this.getLocal(s);return}case"match":this.match(t);return;case"if_expr":{this.expr(t.cond);let n=t.type==="Int"?E:t.type==="Float"?st:t.type==="Unit"?64:m;this.op(4,n),this.expr(t.thenExpr),this.op(5),this.expr(t.elseExpr),this.op(11);return}case"list":{this.callHelper("list_new");let n=this.declareTemp(t.type);this.setLocal(n);for(let s of t.elems){let i=t.elemType;this.expr(s);let e=this.declareTemp(i);this.setLocal(e),this.getLocal(n),this.getLocal(e),i==="Int"||(i==="Float"?this.op(189):i==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(t.base);n?this.emitBorrowedHeapPtr(t.base):this.expr(t.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=m,this.setLocal(s),this.expr(t.index);let i=this.declareTemp("Int");this.locals[this.locals.length-1]=E,this.setLocal(i),this.emitIndexAddress(s,i);let e=this.declareTemp("Int");if(this.locals[this.locals.length-1]=m,this.setLocal(e),this.isHeap(t.elemType)){this.getLocal(e),this.w.load32(0),this.cloneTop(t.elemType);let r=this.declareTemp(t.elemType);this.setLocal(r),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(r)}else{this.getLocal(e),this.emitLoadAt(t.elemType);let r=this.declareTemp(t.elemType);this.setLocal(r),n||(this.getLocal(s),this.dropTop(t.baseType)),this.getLocal(r)}return}case"io":throw new Error("internal error: io call reached the Wasm back end");case"web":{if(t.op==="fetch"){let i=[];for(let e of t.args){let r=F(e);this.expr(e);let a=this.declareTemp(r);this.setLocal(a),i.push({idx:a,type:r})}this.getLocal(i[0].idx),i.length===4?this.getLocal(i[3].idx):(this.op(66),this.w.sleb(10000n,64)),this.getLocal(i[1].idx),this.getLocal(i[2].idx),this.op(16),this.w.uleb(this.ctx.importIndex("web_fetch")),this.getLocal(i[0].idx),this.dropTop("String");return}if(t.op==="set_timeout"||t.op==="set_interval"){let i=[];for(let r of t.args){let a=F(r);this.expr(r);let l=this.declareTemp(a);this.setLocal(l),i.push({idx:l,type:a})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.op(16),this.w.uleb(this.ctx.importIndex(Tt(t.op)));let e=this.declareTemp(t.type);this.setLocal(e),this.getLocal(e);return}if(t.op==="on_closure"){let i=[];for(let r of t.args){let a=F(r);this.expr(r);let l=this.declareTemp(a);this.setLocal(l),i.push({idx:l,type:a})}this.getLocal(i[0].idx),this.getLocal(i[1].idx),this.getLocal(i[2].idx);let e=Ot(i[2].type).params.length;this.op(65),this.w.sleb(BigInt(e),32),this.op(16),this.w.uleb(this.ctx.importIndex("web_on_closure")),this.getLocal(i[1].idx),this.dropTop("String");return}let n=[];for(let i of t.args){let e=F(i);this.expr(i);let r=this.declareTemp(e);this.setLocal(r),n.push({idx:r,type:e})}for(let i of n)this.getLocal(i.idx);this.op(16),this.w.uleb(this.ctx.importIndex(Tt(t.op)));let s=null;t.type!=="Unit"&&(s=this.declareTemp(t.type),this.setLocal(s));for(let i=n.length-1;i>=0;i--){let e=n[i];this.isHeap(e.type)&&(this.getLocal(e.idx),this.dropTop(e.type))}s!==null&&this.getLocal(s);return}case"closure":{let n=[];for(let e of t.captures){this.expr(e.value);let r=this.declareTemp(e.type);this.setLocal(r),n.push({idx:r,type:e.type})}this.op(65),this.w.sleb(BigInt(z*(2+t.captures.length)),32),this.callHelper("alloc");let s=this.declareTemp(t.type);this.setLocal(s);let i=this.ctx.closureInfo(t.fnName);this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.call),32),this.w.store32(0),this.getLocal(s),this.op(65),this.w.sleb(BigInt(i.drop),32),this.w.store32(z);for(let e=0;e<n.length;e++){let r=t.captures[e];this.getLocal(s);let a=z*(2+e);a!==0&&(this.op(65),this.w.sleb(BigInt(a),32),this.op(106)),this.getLocal(n[e].idx),this.emitStoreAt(r.type)}this.getLocal(s);return}case"call_fn":{this.expr(t.callee);let n=this.declareTemp(t.fnType);this.setLocal(n);let s=[];for(let e of t.args){let r=F(e);this.expr(e);let a=this.declareTemp(r);this.setLocal(a),s.push({idx:a,type:r})}this.callClosure(n,t.fnType,s);let i=null;t.type!=="Unit"&&(i=this.declareTemp(t.type),this.setLocal(i));for(let e=s.length-1;e>=0;e--){let r=s[e];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}this.getLocal(n),this.dropTop(t.fnType),i!==null&&this.getLocal(i);return}case"map":case"filter":case"fold":this.fnBuiltin(t);return;case"push":{let n=F(t.list);this.expr(t.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(t.value);let i=this.declareTemp(t.elemType);this.setLocal(i),this.getLocal(s),this.getLocal(i),t.elemType==="Float"?this.op(189):t.elemType==="Bool"?this.op(173):this.isHeap(t.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let t=[],n=0;for(;n<this.locals.length;){let e=this.locals[n],r=1;for(;n+r<this.locals.length&&this.locals[n+r]===e;)r++;let a=new D;a.uleb(r),a.byte(e),t.push(a.bytes),n+=r}let s=new D;s.vec(t),s.raw(this.w.bytes),s.byte(11);let i=new D;return i.uleb(s.bytes.length),i.raw(s.bytes),i.bytes}};function ze(o){o.lget(0),o.op(69),o.ifVoid(),o.op(15),o.end(),o.lget(0),o.i32(nt),o.op(107),o.load32(0),o.lset(1),o.lget(1),o.i32(0),o.op(72),o.ifVoid(),o.op(15),o.end(),o.lget(1),o.i32(1),o.op(107),o.lset(1),o.lget(0),o.i32(nt),o.op(107),o.lget(1),o.store32(0),o.lget(1),o.ifVoid(),o.op(15),o.end()}function De(o,t,n,s,i,e,r,a){n==="Int"||n==="Float"?(o.lget(i),o.lget(s),o.load64(e),o.store64(e)):n==="Bool"?(o.lget(i),o.lget(s),o.load32(e),o.store32(e)):ft(n,t)||mt(n,t)?(o.lget(i),o.lget(s),o.load32(e),o.call(r(n)),o.store32(e)):(n==="String"||n.startsWith("List<")||pt(n))&&(o.lget(i),o.lget(s),o.load32(e),o.call(a),o.store32(e))}function Ge(o){_n(o);let t=new Set,n=!1,s=!1,i=!1,e=!1,r=new Set,a=new Set,l=new Map,d=[],c=16,f=p=>{let h=l.get(p);if(h!==void 0)return h;let S=new TextEncoder().encode(p),T=4+S.length+1,w=c,O=w+nt,C=[];C.push(255,255,255,255),C.push(T&255,T>>>8&255,T>>>16&255,T>>>24&255),C.push(0,0,0,0,0,0,0,0);let K=S.length;C.push(K&255,K>>>8&255,K>>>16&255,K>>>24&255);for(let bt of S)C.push(bt);return C.push(0),l.set(p,O),d.push({ptr:w,bytes:C}),c=w+C.length+7&-8,O},g=f("true"),y=f("false"),b=new Set,I=new Set,x=p=>{if(I.has(p))return;I.add(p),dt(p,o)&&b.add(p);let h=W(p);if(h!==null&&x(h),pt(p)){let w=Ot(p);for(let O of w.params)x(O);x(w.ret)}let S=Et(o,p);if(S)for(let w of S.fields)x(w.type);let T=Rt(o,p);if(T)for(let w of T.variants)for(let O of w.fields)x(O)},$=new Map,v=p=>{switch(p.kind){case"closure":{let h=o.functions.find(S=>S.name===p.fnName);if(!h)throw new Error(`internal error: closure target ${p.fnName} not found`);$.set(p.fnName,h),x(p.fnType),x(p.type);for(let S of p.captures)x(S.type),v(S.value);return}case"call_fn":x(p.fnType),x(p.type),v(p.callee);for(let h of p.args)v(h);return;case"map":case"filter":x(p.type),x(p.fnType),x(p.elemType),p.kind==="map"&&x(p.outType),v(p.list),v(p.fn);return;case"fold":x(p.type),x(p.fnType),x(p.elemType),x(p.accType),v(p.list),v(p.init),v(p.fn);return;case"string":f(p.value),x("String");return;case"int":x("Int");return;case"float":x("Float");return;case"bool":x("Bool");return;case"var":x(p.type);return;case"print":t.add(p.argType),x(p.argType),v(p.arg);return;case"call":x(p.type),p.args.forEach(v);return;case"unary":x(p.type),x(p.operandType),v(p.operand);return;case"binary":x(p.type),x(p.operandType),v(p.left),v(p.right);return;case"builtin":{p.name==="str"&&p.argTypes[0]==="Float"&&(n=!0),p.name==="int"&&p.argTypes[0]==="String"&&(s=!0),p.name==="float"&&p.argTypes[0]==="String"&&(i=!0),p.name==="parse_int"&&(s=!0),p.name==="parse_float"&&(i=!0),p.name==="from_float"&&(n=!0),p.name==="assert"&&(e=!0);let h=kn[p.name];h&&r.add(h),p.name==="slice"&&p.argTypes[0]==="String"&&r.add("str_slice"),(p.name==="contains"||p.name==="index_of")&&(p.argTypes[0]==="String"?r.add(p.name==="contains"?"str_contains":"str_index_of"):r.add("list_index_of")),x(p.type);for(let S of p.argTypes)x(S);p.args.forEach(v);return}case"web":a.add(p.op),x(p.type);for(let h of p.args)v(h);return;case"io":x(p.type);for(let h of p.args)v(h);return;case"struct_lit":x(p.type);for(let h of p.fields)x(h.type),v(h.value);return;case"field":x(p.type),v(p.base);return;case"variant":x(p.type);for(let h of p.args)v(h);return;case"match":x(p.scrutineeType),x(p.type),v(p.scrutinee);for(let h of p.arms){for(let S of h.bindings)x(S.type);v(h.body)}return;case"list":x(p.type),x(p.elemType);for(let h of p.elems)v(h);return;case"index":x(p.baseType),x(p.elemType),x(p.type),v(p.base),v(p.index);return;case"if_expr":x(p.type),v(p.cond),v(p.thenExpr),v(p.elseExpr);return;case"push":x(F(p.list)),x(p.elemType),v(p.list),v(p.value);return}},V=p=>{for(let h of p.stmts)switch(h.kind){case"let":x(h.type),v(h.init);break;case"assign":x(h.type),v(h.value);break;case"field_assign":x(h.fieldType),v(h.target),v(h.value);break;case"if":v(h.cond),V(h.then),h.else&&V(h.else);break;case"while":v(h.cond),V(h.body);break;case"for":x(F(h.iterable)),x(h.varType),v(h.iterable),V(h.body);break;case"return":x(h.valueType),h.value&&v(h.value);break;case"expr":v(h.expr);break;default:break}};for(let p of o.structs)for(let h of p.fields)x(h.type);for(let p of o.enums)for(let h of p.variants)for(let S of h.fields)x(S);for(let p of o.functions){x(p.returnType);for(let h of p.params)x(h.type);if(p.captures)for(let h of p.captures)x(h.type);V(p.body)}let U=[],G=new Map,P=(p,h)=>{let S=`${p.join(",")}=>${h.join(",")}`,T=G.get(S);if(T!==void 0)return T;let w=U.length;return U.push({params:p,results:h}),G.set(S,w),w},J=[],Z=new Map,ct=new Map,Q=(p,h,S)=>{let T=P(h,S);ct.set(p,J.length),J.push({mod:"env",name:p,typeIdx:T})};for(let p of["Int","Float","Bool","String"]){if(!t.has(p))continue;let h=wn[p];Q(h.name,h.params,h.results),Z.set(p,h.name)}n&&Q("str_f64",[st],[m]),s&&Q("parse_i64",[m],[E]),i&&Q("parse_f64",[m],[st]),e&&Q("assert_fail",[m,E],[]);for(let p of r){let h=ie[p];Q(p,h.params,h.results)}let on=new Set(te);for(let p of Ce){if(!a.has(p)||on.has(p))continue;let h=lt[p],S=O=>O==="String"||O==="Bool"?m:O==="Node"||O==="Int"?E:0,T=h.params.map(S),w=h.ret==="Unit"?[]:[S(h.ret)];Q(Tt(p),T,w)}if(a.has("on_closure")){let p=ie.web_on_closure;Q("web_on_closure",p.params,p.results)}for(let p of te){if(!a.has(p))continue;let h=ie[Tt(p)];Q(Tt(p),h.params,h.results)}let ce=J.length,he={alloc:P([m],[m]),free_raw:P([m],[]),retain:P([m],[m]),drop_string:P([m],[]),memcpy:P([m,m,m],[]),concat:P([m,m],[m]),eq:P([m,m],[m]),from_i64:P([E],[m]),from_bool:P([m],[m]),list_new:P([],[m]),list_push:P([m,E],[]),list_len:P([m],[E]),list_at:P([m,E],[m]),list_pop:P([m],[E]),list_insert:P([m,E,E],[]),list_remove:P([m,E],[E]),drop_closure:P([m],[])},q={};At.forEach((p,h)=>{q[p]=ce+h});let $t=[...b].filter(p=>p!=="String"&&!pt(p)).sort(),ue=ce+At.length,Dt=new Map;Dt.set("String",q.drop_string),$t.forEach((p,h)=>Dt.set(p,ue+h));let Ft=p=>{if(pt(p))return q.drop_closure;let h=Dt.get(p);if(h===void 0)throw new Error(`internal error: no drop function for ${p}`);return h},Nt=[...o.structs.map(p=>p.name),...o.enums.map(p=>p.name)],de=ue+$t.length,fe=new Map;Nt.forEach((p,h)=>fe.set(p,de+h));let Wt=p=>{let h=fe.get(p);if(h===void 0)throw new Error(`internal error: no clone function for ${p}`);return h},ln=$t.length+Nt.length,me=de+Nt.length,ge=new Map,Bt=new Map;for(let p=0;p<o.functions.length;p++){let h=o.functions[p],S=[];(h.captures?.length??0)>0&&S.push(m);for(let w of h.params){let O=_t(w.type,o);if(O===null)throw new Error(`internal error: bad parameter type in ${h.name}`);S.push(O)}let T=_t(h.returnType,o);ge.set(h.name,P(S,T===null?[]:[T])),Bt.set(h.name,me+p)}let Mt=[],xe=new Map,ye=new Map,ot=[],gt=me+o.functions.length,pn=P([m],[]);for(let p of $.values()){let h=`fn(${p.params.map(Zt=>Zt.type).join(",")})->${p.returnType}`,S=[m];for(let Zt of p.params){let _e=_t(Zt.type,o);if(_e===null)throw new Error(`internal error: bad closure parameter type in ${p.name}`);S.push(_e)}let T=_t(p.returnType,o);ye.set(h,P(S,T===null?[]:[T]));let w=null,O=null;(p.captures?.length??0)===0&&(w=gt++,O=P(S,T===null?[]:[T]));let C=gt++,K=(p.captures?.length??0)>0?Bt.get(p.name):w,bt=ot.length;ot.push(K);let Xt=ot.length;ot.push(C),xe.set(p.name,{call:bt,drop:Xt}),Mt.push({target:p,wrapperIdx:w,dropIdx:C,wrapperTypeIdx:O,fnType:h})}let cn=a.has("on_closure"),ht=a.has("fetch"),xt=cn||ht||a.has("set_timeout")||a.has("set_interval"),qt=-1,Kt=-1,be=null,ke=null;xt&&(qt=P([m],[]),Kt=P([m,E],[]),be=gt++,ke=gt++);let zt=-1,Gt=-1,we=null,ve=null;ht&&(zt=P([m,E,m],[]),Gt=P([m,m],[]),we=gt++,ve=gt++);let Te=c+7&-8,hn=Math.max(1,Math.ceil((Te+4096)/65536)),et=[];{let p=new D;p.uleb(U.length);for(let h of U){p.byte(96),p.uleb(h.params.length);for(let S of h.params)p.byte(S);p.uleb(h.results.length);for(let S of h.results)p.byte(S)}et.push({id:1,data:p.bytes})}if(J.length>0){let p=new D;p.uleb(J.length);for(let h of J)p.str(h.mod),p.str(h.name),p.byte(0),p.uleb(h.typeIdx);et.push({id:2,data:p.bytes})}{let p=new D,h=Mt.reduce((w,O)=>w+(O.wrapperIdx!==null?1:0)+1,0);p.uleb(At.length+ln+o.functions.length+h+(xt?2:0)+(ht?2:0));for(let w of At)p.uleb(he[w]);let S=P([m],[]);for(let w=0;w<$t.length;w++)p.uleb(S);let T=P([m],[m]);for(let w=0;w<Nt.length;w++)p.uleb(T);for(let w of o.functions)p.uleb(ge.get(w.name));for(let w of Mt)w.wrapperIdx!==null&&p.uleb(w.wrapperTypeIdx),p.uleb(S);xt&&(p.uleb(qt),p.uleb(Kt)),ht&&(p.uleb(zt),p.uleb(Gt)),et.push({id:3,data:p.bytes})}{let p=new D;p.uleb(1),p.byte(112),p.byte(0),p.uleb(ot.length),et.push({id:4,data:p.bytes})}{let p=new D;p.uleb(1),p.byte(0),p.uleb(hn),et.push({id:5,data:p.bytes})}{let p=new D;p.uleb(2),p.byte(m),p.byte(1),p.byte(65),p.sleb(BigInt(Te),32),p.byte(11),p.byte(m),p.byte(1),p.byte(65),p.sleb(0n,32),p.byte(11),et.push({id:6,data:p.bytes})}{let p=o.functions.filter(S=>!S.name.includes("$")&&!S.name.startsWith("__mod")),h=new D;h.uleb(p.length+2+(xt?3:0)+(ht?2:0));for(let S of p)h.str(S.name),h.byte(0),h.uleb(Bt.get(S.name));h.str("memory"),h.byte(2),h.uleb(0),h.str("__vel_alloc"),h.byte(0),h.uleb(q.alloc),xt&&(h.str("__vel_drop_closure"),h.byte(0),h.uleb(q.drop_closure),h.str("__vel_call_closure0"),h.byte(0),h.uleb(be),h.str("__vel_call_closure1"),h.byte(0),h.uleb(ke)),ht&&(h.str("__vel_call_closure2is"),h.byte(0),h.uleb(we),h.str("__vel_call_closure1s"),h.byte(0),h.uleb(ve)),et.push({id:7,data:h.bytes})}if(ot.length>0){let p=new D;p.uleb(1),p.uleb(0),p.byte(65),p.sleb(0n,32),p.byte(11),p.uleb(ot.length);for(let h of ot)p.uleb(h);et.push({id:9,data:p.bytes})}let Jt=[];for(let p of $t){let h=new M;if(ze(h),ft(p,o))Et(o,p).fields.forEach((C,K)=>{dt(C.type,o)&&(h.lget(0),h.load32(K*z),h.call(Ft(C.type)))}),h.lget(0),h.call(q.free_raw);else if(mt(p,o)){let O=Rt(o,p);h.lget(0),h.load32(0),h.lset(2),O.variants.forEach((C,K)=>{C.fields.length!==0&&(h.lget(2),h.i32(K),h.op(70),h.ifVoid(),C.fields.forEach((bt,Xt)=>{dt(bt,o)&&(h.lget(0),h.load32(z*(1+Xt)),h.call(Ft(bt)))}),h.end())}),h.lget(0),h.call(q.free_raw)}else{let O=W(p);h.lget(0),h.load64(0),h.lset(2),h.lget(0),h.load32(16),h.lset(3),dt(O,o)&&(h.i64(0n),h.lset(4),h.blockVoid(),h.loopVoid(),h.lget(4),h.lget(2),h.op(89),h.brIf(1),h.lget(3),h.lget(4),h.i64(8n),h.op(126),h.op(167),h.op(106),h.load32(0),h.call(Ft(O)),h.lget(4),h.i64(1n),h.op(124),h.lset(4),h.br(0),h.end(),h.end()),h.lget(3),h.ifVoid(),h.lget(3),h.call(q.free_raw),h.end(),h.lget(0),h.call(q.free_raw)}let S=mt(p,o),T=!ft(p,o)&&!mt(p,o),w=[m];S&&w.push(m),T&&w.push(E,m,E),Jt.push(j(w,h))}for(let p of Nt){let h=new M;if(ft(p,o)){let S=Et(o,p);h.i32(We(o,p)),h.call(q.alloc),h.lset(1),S.fields.forEach((T,w)=>{De(h,o,T.type,0,1,w*z,Wt,q.retain)}),h.lget(1),Jt.push(j([m],h))}else{let S=Rt(o,p);h.i32(qe(o,p)),h.call(q.alloc),h.lset(1),h.lget(1),h.lget(0),h.load32(0),h.store32(0),h.lget(0),h.load32(0),h.lset(2),S.variants.forEach((T,w)=>{T.fields.length!==0&&(h.lget(2),h.i32(w),h.op(70),h.ifVoid(),T.fields.forEach((O,C)=>{De(h,o,O,0,1,z*(1+C),Wt,q.retain)}),h.end())}),h.lget(1),Jt.push(j([m,m],h))}}{let p=new D,h=[];h.push(...vn(q,g,y,he.free_raw)),h.push(...Jt);let S={mod:o,fnIndex:T=>{let w=Bt.get(T);if(w===void 0)throw new Error(`internal error: unknown function ${T}`);return w},importIndex:T=>{let w=ct.get(T);if(w===void 0)throw new Error(`internal error: missing import ${T}`);return w},helperIndex:T=>q[T],dropIndex:Ft,cloneIndex:Wt,literalPtr:T=>{let w=l.get(T);if(w===void 0)throw new Error("internal error: missing string literal");return w},importNames:Z,fnTypeIndex:T=>{let w=ye.get(T);if(w===void 0)throw new Error(`internal error: no closure type for ${T}`);return w},closureInfo:T=>{let w=xe.get(T);if(!w)throw new Error(`internal error: no closure entry for ${T}`);return w}};for(let T of o.functions){let w=new re(T,S);w.block(T.body),h.push(w.finish())}for(let T of Mt){if(T.wrapperIdx!==null){let C=new M;for(let K=0;K<T.target.params.length;K++)C.lget(1+K);C.call(Bt.get(T.target.name)),h.push(j([],C))}let w=new M,O=T.target.captures??[];for(let C=0;C<O.length;C++){let K=O[C];dt(K.type,o)&&(w.lget(0),w.load32(z*(2+C)),w.call(Ft(K.type)))}h.push(j([],w))}if(xt){let T=new M;T.lget(0),T.lget(0),T.load32(0),T.op(17),T.uleb(qt),T.uleb(0),h.push(j([],T));let w=new M;w.lget(0),w.lget(1),w.lget(0),w.load32(0),w.op(17),w.uleb(Kt),w.uleb(0),h.push(j([],w))}if(ht){let T=new M;T.lget(0),T.lget(1),T.lget(2),T.lget(0),T.load32(0),T.op(17),T.uleb(zt),T.uleb(0),T.lget(2),T.call(q.drop_string),h.push(j([],T));let w=new M;w.lget(0),w.lget(1),w.lget(0),w.load32(0),w.op(17),w.uleb(Gt),w.uleb(0),w.lget(1),w.call(q.drop_string),h.push(j([],w))}p.vec(h),et.push({id:10,data:p.bytes})}{let p=new D;p.uleb(d.length);for(let h of d)p.byte(0),p.byte(65),p.sleb(BigInt(h.ptr),32),p.byte(11),p.vec(h.bytes.map(S=>[S]));et.push({id:11,data:p.bytes})}let yt=new D;yt.raw([0,97,115,109]),yt.raw([1,0,0,0]);for(let p of et)yt.byte(p.id),yt.uleb(p.data.length),yt.raw(p.data);return new Uint8Array(yt.bytes)}var En=new Set(["len","str","to_string","int","float","assert","split","join","trim","replace","contains","index_of","starts_with","ends_with","upper","lower","parse_int","parse_float","char_at","slice","from_int","from_float","from_codepoint","pop","insert","remove_at","find","sort","sort_by","reverse","abs","floor","ceil","round","min","max","pow","sqrt","random"]),ae=class{constructor(t){L(this,"res");L(this,"functions",[]);L(this,"instances",new Set);this.res=t}irTypeFrom(t){let n=it(t);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":case"Enum":return n.name;case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Fn":return`fn(${n.params.map(s=>this.irTypeFrom(s)).join(",")})->${this.irTypeFrom(n.ret)}`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${k(n)} to IR`)}}irType(t,n){if(!t)throw new Error("internal error: missing type for expression");return this.irTypeFrom(rt(t,n))}typeKey(t){return k(it(t))}matchPattern(t,n,s){let i=_(t),e=it(n);if(i.kind==="Param"){s.set(i.name,e);return}if(i.kind==="List"&&e.kind==="List"&&this.matchPattern(i.elem,e.elem,s),i.kind==="Fn"&&e.kind==="Fn"){for(let r=0;r<i.params.length&&r<e.params.length;r++)this.matchPattern(i.params[r],e.params[r],s);this.matchPattern(i.ret,e.ret,s)}}build(){let t=[];for(let s of this.res.structs.values())t.push({name:s.name,fields:s.fields.map(i=>({name:i.name,type:this.irTypeFrom(i.type)}))});let n=[];for(let s of this.res.enums.values())n.push({name:s.name,variants:s.variants.map(i=>({name:i.name,fields:i.fields.map(e=>this.irTypeFrom(e))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return{functions:this.functions,structs:t,enums:n}}buildFunction(t,n,s){let i=t.params.map((l,d)=>({name:t.paramNames[d],type:this.irType(l,s)})),e=this.irType(t.returnType,s),r=this.block(t.decl.body,s),a={name:n,params:i,returnType:e,body:r,pos:t.decl.name.pos};return t.captures.length>0&&(a.captures=t.captures.map(l=>({name:l.name,type:this.irType(l.type,s)}))),a}instantiate(t,n,s){let i=`${t.name}$${n.map(a=>this.typeKey(a)).join("$")}`;if(this.instances.has(i))return i;this.instances.add(i);let e=new Map;t.typeParams.forEach((a,l)=>e.set(a,it(n[l])));let r={name:i,params:[],returnType:"Unit",body:{stmts:[]},pos:t.decl.name.pos};return this.functions.push(r),Object.assign(r,this.buildFunction(t,i,e)),i}block(t,n){return{stmts:t.stmts.filter(s=>s.kind!=="nested_fn").map(s=>this.stmt(s,n))}}ifStmt(t,n){let s=null;return t.else&&("stmts"in t.else?s=this.block(t.else,n):s={stmts:[this.ifStmt(t.else,n)]}),{kind:"if",cond:this.expr(t.cond,n),then:this.block(t.then,n),else:s,pos:t.pos}}stmt(t,n){switch(t.kind){case"let":case"var":{let s=this.expr(t.init,n);return{kind:"let",name:t.name.name,mutable:t.kind==="var",type:F(s),init:s,pos:t.name.pos}}case"assign":{let s=this.expr(t.value,n),i=t.target;if(i.kind==="field"){let e=this.expr(i,n);return{kind:"field_assign",target:e,field:i.field.name,fieldType:F(e),value:s,pos:t.pos}}if(i.kind!=="ident")throw new Error("internal error: bad assignment target");return{kind:"assign",name:i.name,type:F(s),value:s,pos:t.pos}}case"if":return this.ifStmt(t,n);case"while":return{kind:"while",cond:this.expr(t.cond,n),body:this.block(t.body,n),pos:t.pos};case"for":{let s=this.expr(t.iterable,n),i=W(F(s));if(i===null)throw new Error("internal error: for loop over a non-list");return{kind:"for",varName:t.name.name,varType:i,iterable:s,body:this.block(t.body,n),pos:t.pos}}case"return":{if(!t.value)return{kind:"return",value:null,valueType:"Unit",pos:t.pos};let s=this.expr(t.value,n);return{kind:"return",value:s,valueType:F(s),pos:t.pos}}case"break":return{kind:"break",pos:t.pos};case"continue":return{kind:"continue",pos:t.pos};case"expr_stmt":return{kind:"expr",expr:this.expr(t.expr,n),pos:t.pos};case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(t,n){return this.irType(this.res.exprTypes.get(t),n)}instantiateCall(t,n,s){let i=this.res.callTargets.get(t),e=new Map;for(let a=0;a<i.params.length;a++){let l=rt(this.res.exprTypes.get(t.args[a]),s);this.matchPattern(i.params[a],l,e)}let r=i.typeParams.map(a=>{let l=e.get(a);if(!l)throw new Error(`internal error: cannot infer type parameter ${a} of ${i.name}`);return it(l)});return this.instantiate(i,r,t.pos)}makeClosure(t,n,s,i){let e=t.captures.map(r=>{let a=this.irType(r.type,i);return{name:r.name,type:a,value:{kind:"var",name:r.name,type:a,pos:s}}});return{kind:"closure",fnName:t.name,fnType:n,captures:e,type:n,pos:s}}expr(t,n){switch(t.kind){case"int":return this.res.floatLits.has(t)?{kind:"float",value:Number(t.value),pos:t.pos}:{kind:"int",value:t.value,pos:t.pos};case"float":return{kind:"float",value:t.value,pos:t.pos};case"bool":return{kind:"bool",value:t.value,pos:t.pos};case"string":return{kind:"string",value:t.value,pos:t.pos};case"ident":{let s=this.res.fnRefs.get(t);return s?this.makeClosure(s,this.exprType(t,n),t.pos,n):{kind:"var",name:t.name,type:this.exprType(t,n),pos:t.pos}}case"method_call":{let s=this.res.methodCalls.get(t),i=this.expr(t.base,n),e=t.args.map(r=>this.expr(r,n));return{kind:"call",name:s.name,args:[i,...e],type:this.exprType(t,n),pos:t.pos}}case"call":{if(t.callee==="print"){let d=this.expr(t.args[0],n);return{kind:"print",arg:d,argType:F(d),pos:t.pos}}if(t.callee==="push"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),f=W(F(d));if(f===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:d,value:c,elemType:f,pos:t.pos}}if(En.has(t.callee)){let d=t.args.map(c=>this.expr(c,n));return{kind:"builtin",name:t.callee==="to_string"?"str":t.callee,args:d,argTypes:d.map(c=>F(c)),type:this.exprType(t,n),pos:t.pos}}if(t.callee==="map"||t.callee==="filter"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),f=F(c),g=W(F(d));if(g===null)throw new Error("internal error: map/filter over a non-list");let y=this.exprType(t,n);if(t.callee==="map"){let b=Ot(f).ret;return{kind:"map",list:d,fn:c,fnType:f,elemType:g,outType:b,type:y,pos:t.pos}}return{kind:"filter",list:d,fn:c,fnType:f,elemType:g,type:y,pos:t.pos}}if(t.callee==="fold"){let d=this.expr(t.args[0],n),c=this.expr(t.args[1],n),f=this.expr(t.args[2],n),g=F(f),y=W(F(d));if(y===null)throw new Error("internal error: fold over a non-list");let b=F(c);return{kind:"fold",list:d,init:c,fn:f,fnType:g,elemType:y,accType:b,type:this.exprType(t,n),pos:t.pos}}let s=t.args.map(d=>this.expr(d,n)),i=this.res.webCalls.get(t);if(i!==void 0)return{kind:"web",op:i,args:s,type:this.exprType(t,n),pos:t.pos};let e=this.res.ioCalls.get(t);if(e!==void 0)return{kind:"io",op:e,args:s,type:this.exprType(t,n),pos:t.pos};let r=this.res.valueCalls.get(t);if(r!==void 0){let d=this.irType(r,n);return{kind:"call_fn",callee:{kind:"var",name:t.callee,type:d,pos:t.calleePos},fnType:d,args:s,type:this.exprType(t,n),pos:t.pos}}let a=this.res.callTargets.get(t);if(a.captures.length>0){let d=this.irType({kind:"Fn",params:a.params,ret:a.returnType},n);return{kind:"call_fn",callee:this.makeClosure(a,d,t.calleePos,n),fnType:d,args:s,type:this.exprType(t,n),pos:t.pos}}return{kind:"call",name:a.typeParams.length>0?this.instantiateCall(t,s,n):a.name,args:s,type:this.exprType(t,n),pos:t.pos}}case"unary":{let s=this.expr(t.operand,n);return{kind:"unary",op:t.op,operand:s,type:this.exprType(t,n),operandType:F(s),pos:t.pos}}case"binary":{let s=this.expr(t.left,n),i=this.expr(t.right,n),e=this.res.tensorBinary.get(t);if(e!==void 0){let r=e==="scale_rev";return{kind:"call",name:wt+(r?"scale":e),args:r?[i,s]:[s,i],type:this.exprType(t,n),pos:t.pos}}return{kind:"binary",op:t.op,left:s,right:i,type:this.exprType(t,n),operandType:F(s),pos:t.pos}}case"struct_lit":{let s=this.res.structs.get(t.structName),i=t.fields.map(e=>{let r=s.fields.find(a=>a.name===e.name.name);return{name:e.name.name,type:this.irType(r.type,n),value:this.expr(e.value,n)}});return{kind:"struct_lit",name:t.structName,fields:i,type:t.structName,pos:t.pos}}case"field":return{kind:"field",base:this.expr(t.base,n),field:t.field.name,type:this.exprType(t,n),pos:t.pos};case"variant":{let i=this.res.enums.get(t.enumName).variants.findIndex(r=>r.name===t.variant.name),e=t.args.map(r=>this.expr(r,n));return{kind:"variant",enumName:t.enumName,variant:t.variant.name,variantIndex:i,args:e,type:t.enumName,pos:t.pos}}case"match":{let s=this.expr(t.scrutinee,n),i=F(s),e=this.res.enums.get(i),r=t.arms.map(a=>{let l=e.variants.findIndex(f=>f.name===a.pattern.variant.name),d=e.variants[l],c=a.pattern.bindings.map((f,g)=>({name:f.name,type:this.irType(d.fields[g],n)}));return{variant:d.name,variantIndex:l,bindings:c,body:this.expr(a.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:i,arms:r,type:this.exprType(t,n),pos:t.pos}}case"list":{let s=this.exprType(t,n),i=W(s);if(i===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:t.elems.map(e=>this.expr(e,n)),elemType:i,type:s,pos:t.pos}}case"index":{let s=this.expr(t.base,n),i=this.expr(t.index,n),e=F(s),r=W(e);if(r===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:i,baseType:e,elemType:r,type:this.exprType(t,n),pos:t.pos}}case"if_expr":{let s=this.expr(t.cond,n),i=this.expr(t.thenExpr,n),e=this.expr(t.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:i,elseExpr:e,type:this.exprType(t,n),pos:t.pos}}case"interp":{let s=[];for(let e of t.parts)if(typeof e=="string")s.push({kind:"string",value:e,pos:t.pos});else{let r=this.expr(e,n);F(r)==="String"?s.push(r):s.push({kind:"builtin",name:"str",args:[r],argTypes:[F(r)],type:"String",pos:e.pos})}if(s.length===0)return{kind:"string",value:"",pos:t.pos};let i=s[0];for(let e=1;e<s.length;e++){let r=s[e];i={kind:"binary",op:"+",left:i,right:r,type:"String",operandType:"String",pos:t.pos}}return i}}}};function Xe(o){return new ae(o).build()}function Ut(o){return!1}function Ze(o){throw new Error("file imports are not available in the browser playground")}function It(...o){let t="";for(let s of o)s&&(s.startsWith("/")?t=s:t=t===""?s:`${t.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of t.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(t.startsWith("/")?"/":"")+n.join("/")}function Lt(o){let t=o.lastIndexOf("/");return t<0?".":t===0?"/":o.slice(0,t)}function St(o){let t=o.lastIndexOf("/");return t<0?o:o.slice(t+1)}function Ye(o){return String(o).replace(/^file:\/\//,"")}var In={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Ln(o){return In[o]}function Qe(o,t){let n=[],s=t.length,i=0,e=1,r=1,a=()=>({file:o,line:e,col:r,offset:i}),l=()=>{let c=t[i];return i+=1,c===`
`?(e+=1,r=1):r+=1,c},d=(c,f,g,y,b)=>{let I={kind:c,text:t.slice(y,i),line:f,col:g,offset:y,endOffset:i,endCol:r};b!==void 0&&(I.str=b),n.push(I)};for(;i<s;){let c=t[i];if(c===" "||c==="	"||c==="\r"){l();continue}if(c===`
`){let b=e,I=r,x=i;l(),d("newline",b,I,x);continue}if(c==="/"&&t[i+1]==="/"){for(;i<s&&t[i]!==`
`;)l();continue}if(c==="/"&&t[i+1]==="*"){let b=a();l(),l();let I=!1;for(;i<s;){if(t[i]==="*"&&t[i+1]==="/"){l(),l(),I=!0;break}l()}if(!I)throw u("E0104","unterminated block comment",b,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(c)){let b=e,I=r,x=i;for(;i<s&&/[A-Za-z0-9_]/.test(t[i]);)l();let $=t.slice(x,i),v=Ln($);d(v??"ident",b,I,x);continue}if(/[0-9]/.test(c)){let b=e,I=r,x=i,$=!1,v=()=>{for(;i<s&&/[0-9_]/.test(t[i]);)l()};if(v(),t[i]==="."&&/[0-9]/.test(t[i+1]??"")&&($=!0,l(),v()),t[i]==="e"||t[i]==="E"){let U=t[i+1]??"",G=t[i+2]??"";(/[0-9]/.test(U)||(U==="+"||U==="-")&&/[0-9]/.test(G))&&($=!0,l(),(t[i]==="+"||t[i]==="-")&&l(),v())}if(i<s&&/[A-Za-z_]/.test(t[i]))throw u("E0105","invalid number literal",{file:o,line:b,col:I,offset:x},i-x,"numbers cannot contain letters; use `_` to separate digits");let V=t.slice(x,i);if(/__|^_|_$|_\.|\._/.test(V))throw u("E0105","invalid number literal",{file:o,line:b,col:I,offset:x},V.length,"`_` can only separate digits");d($?"float":"int",b,I,x);continue}if(c==='"'){let b=e,I=r,x=i;l();let $="",v=!1;for(;i<s;){let V=t[i];if(V==='"'){l(),v=!0;break}if(V===`
`)break;if(V==="\\"){let U=e,G=r,P=i;if(l(),i>=s)break;let J=l();switch(J){case"{":$+="\uE001";break;case"}":$+="\uE002";break;case"n":$+=`
`;break;case"t":$+="	";break;case"r":$+="\r";break;case"\\":$+="\\";break;case'"':$+='"';break;case"0":$+="\0";break;default:throw u("E0103",`invalid escape sequence \`\\${J}\``,{file:o,line:U,col:G,offset:P},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}$+=l()}if(!v)throw u("E0102","unterminated string literal",{file:o,line:b,col:I,offset:x},1,'add a closing `"` on the same line');d("string",b,I,x,$);continue}let f=t.slice(i,i+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(f)){let b=e,I=r,x=i;l(),l(),d(f,b,I,x);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#"].includes(c)){let b=e,I=r,x=i;l(),d(c,b,I,x);continue}throw u("E0101",`unexpected character \`${c}\``,a(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:e,col:r,offset:i,endOffset:i,endCol:r}),n}var tn=["pub"];function tt(o,t){return o==="eof"?"end of file":o==="newline"?"end of line":o==="string"?"a string":o==="ident"?`\`${t}\``:`\`${t}\``}var Ht=class{constructor(t,n){L(this,"tokens");L(this,"i",0);L(this,"file");L(this,"noStructLit",!1);this.file=t,this.tokens=Qe(t,n)}peek(t=0){return this.tokens[Math.min(this.i+t,this.tokens.length-1)]}advance(){let t=this.peek();return t.kind!=="eof"&&(this.i+=1),t}check(t){return this.peek().kind===t}match(t){return this.check(t)?this.advance():null}posOf(t){return{file:this.file,line:t.line,col:t.col,offset:t.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(t,n,s){let i=this.peek();if(i.kind===t)return this.advance();throw u("E0201",`expected ${n}, found ${tt(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length),s)}expectIdent(t){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw tn.includes(n.kind)||n.kind==="match"?u("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):u("E0201",`expected ${t}, found ${tt(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let t=[],n=[];for(this.skipSeparators();this.check("import");){if(t.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw u("E0202",`expected a newline after the import, found ${tt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,i=null;for(;this.check("#");){let r=this.advance();i=this.posOf(r),this.expect("[","`[` after `#`");let a=this.peek();if(a.kind!=="ident"||a.text!=="test")throw u("E0202",`unknown attribute \`${a.text}\``,this.posOf(a),Math.max(1,a.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let e=this.peek();if(e.kind==="fn"){let r=this.parseFn();s&&(r.test=!0),n.push(r)}else if(e.kind==="struct"){if(s)throw u("E0202","`#[test]` can only mark a function",i??this.posOf(e),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(e.kind==="enum"){if(s)throw u("E0202","`#[test]` can only mark a function",i??this.posOf(e),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?u("E0202","`#[test]` can only mark a function",i??this.posOf(e),4,"put `#[test]` above a top-level `fn`"):e.kind==="import"?u("E0203","imports must come before other items",this.posOf(e),e.text.length,"move all `import` lines to the top of the file"):e.kind==="as"?u("E0203","`as` is only used in `import name as alias`",this.posOf(e),e.text.length):tn.includes(e.kind)?u("E0203",`\`${e.text}\` declarations are planned and not supported yet`,this.posOf(e),e.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):u("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(e),Math.max(1,e.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let r=this.peek();throw u("E0202",`expected a newline after the declaration, found ${tt(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length))}this.skipSeparators()}return{imports:t,items:n}}parseImport(){let t=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=n.name;for(;this.check("::")||this.check("/");){let e=this.check("::")?"::":"/";this.advance();let r=this.expectIdent("a module name part after `::`");s+=e+r.name}s!==n.name&&(n.name=s,n.pos={...n.pos});let i=null;return this.check("as")&&(this.advance(),i=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:i,pos:this.posOf(t)}}parseStruct(){let t=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw u("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let e=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let r=this.parseType();if(s.push({name:e,type:r,pos:e.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw u("E0202",`expected \`,\` or a newline after the field, found ${tt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:i.offset}}parseEnum(){let t=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw u("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let e=this.expectIdent("a variant name"),r=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),r.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:e,fields:r,pos:e.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let a=this.peek();throw u("E0202",`expected \`,\` or a newline after the variant, found ${tt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(t),endCol:n.endCol,closeOffset:i.offset}}parseFn(){let t=this.expect("fn","`fn`"),n=null;if(this.check("(")){this.advance(),this.skipNewlines();let l=this.expectIdent("a receiver name");this.expect(":","`:` after the receiver name","write a method receiver as `(p: Point)`"),this.skipNewlines();let d=this.parseType();this.skipNewlines(),this.expect(")","`)` to close the receiver"),n={name:l,type:d,pos:l.pos},this.skipNewlines()}let s=this.expectIdent(n?"a method name":"a function name"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let e=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let l=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let d=this.parseType();if(e.push({name:l,type:d,pos:l.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let r=null;this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let a=this.parseBlock();return{kind:"fn",name:s,receiver:n,typeParams:i,params:e,returnType:r,body:a,pos:this.posOf(t),endCol:a.endCol}}parseType(){let t=this.peek();if(t.kind==="fn"){this.advance(),this.expect("(","`(` after `fn` in a function type");let e=[];if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the function type parameters"),this.skipNewlines(),this.expect("->","`->` after function type parameters","write a function type as `fn(Int) -> Int`"),this.skipNewlines();let r=this.parseType();return{name:"fn",args:e,fnReturn:r,pos:this.posOf(t),endCol:t.endCol}}if(t.kind!=="ident")throw u("E0201",`expected a type, found ${tt(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct or enum name, `List<T>`, or `fn(T) -> R`");this.advance();let n=[t.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),i=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:i,pos:this.posOf(t),endCol:t.endCol}}parseBlock(){let t=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw u("E0202","unexpected end of file: this block is not closed",this.posOf(t),1,"add a `}` to close the block");let i=this.parseStmt();if(n.push(i),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let e=this.peek();throw u("E0202",`expected a newline or \`;\` after the statement, found ${tt(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(t),endCol:t.endCol,endOffset:s.offset}}parseStmt(){let t=this.peek();switch(t.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(t),endCol:t.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(t)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(t)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw u("E0203",`\`${t.text}\` is reserved for a planned feature and not supported yet`,this.posOf(t),t.text.length,"see docs/spec/02-syntax.md");case"import":throw u("E0203","`import` is only allowed at the top of a file",this.posOf(t),t.text.length,"move the import to the top of the file");default:break}if(t.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let i=this.parseExpr();return{kind:"assign",target:s,value:i,pos:this.posOf(t)}}if(t.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance(),this.advance();let i=this.advance(),e={name:i.text,pos:this.posOf(i),endCol:i.endCol};this.advance();let r={kind:"field",base:s,field:e,pos:this.posOf(t)},a=this.parseExpr();return{kind:"assign",target:r,value:a,pos:this.posOf(t)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let t=this.expect("for","`for`"),n=this.expectIdent("a loop variable name");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let i;try{i=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let e=this.parseBlock();return{kind:"for",name:n,iterable:i,body:e,pos:this.posOf(t),endCol:t.endCol}}parseLet(){let t=this.advance(),n=this.expectIdent("a variable name"),s=null;this.match(":")&&(this.skipNewlines(),s=this.parseType()),this.expect("=",`\`=\` and a value after \`${t.text} ${n.name}\``,`write \`${t.text} ${n.name} = <value>\``);let i=this.parseExpr();return{kind:t.kind==="var"?"var":"let",name:n,type:s,init:i,pos:this.posOf(t)}}parseCond(){let t=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=t}}parseIf(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),i=null,e=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?i=this.parseIf():i=this.parseBlock()):this.i=e,{kind:"if",cond:n,then:s,else:i,pos:this.posOf(t),endCol:s.endCol}}parseWhile(){let t=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(t),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let t=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();t=this.binary("||",t,s,n)}return t}parseAnd(){let t=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();t=this.binary("&&",t,s,n)}return t}parseEquality(){let t=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();t=this.binary(n.text,t,s,n)}return t}parseComparison(){let t=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();t=this.binary(n.text,t,s,n)}return t}parseAdditive(){let t=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();t=this.binary(n.text,t,s,n)}return t}parseMultiplicative(){let t=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();t=this.binary(n.text,t,s,n)}return t}binary(t,n,s,i){return{kind:"binary",op:t,left:n,right:s,pos:n.pos,opPos:this.posOf(i)}}parseUnary(){let t=this.peek();if(t.kind==="-"||t.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:t.kind,operand:n,pos:this.posOf(t)}}return this.parsePostfix()}parsePostfix(){let t=this.parsePrimary();for(;;){if(this.check("(")){if(this.advance(),t.kind!=="ident")throw u("E0202","only named functions can be called in v0.1",t.pos,1,"call a function by its name, for example `f(x)`");let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list"),t={kind:"call",callee:t.name,args:n,pos:t.pos,calleePos:t.pos,calleeEndCol:t.endCol};continue}if(this.check(".")){this.advance();let n=this.expectIdent("a field or method name");if(this.check("(")){this.advance();let s=[],i=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),s.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=i}this.expect(")","`)` to close the method argument list"),t={kind:"method_call",base:t,method:n,args:s,pos:t.pos};continue}t={kind:"field",base:t,field:n,pos:t.pos};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),t={kind:"index",base:t,index:s,pos:t.pos};continue}break}return t}parsePattern(){let t=this.expectIdent("an enum name"),n=[this.tokens[this.i-1]];this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`");let s=this.expectIdent("a variant name"),i=[t.name,s.name];for(;this.check("::");)this.advance(),s=this.expectIdent("a variant name"),i.push(s.name);let e=s,r={name:i.slice(0,-1).join("::"),pos:t.pos,endCol:t.endCol},a=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),a.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:r,variant:e,bindings:a,pos:r.pos}}parseMatch(){let t=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw u("E0202","unexpected end of file: the match is not closed",this.posOf(t),5,"add a `}` after the last arm");let e=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let r=this.parseExpr();if(s.push({pattern:e,body:r,pos:e.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let a=this.peek();throw u("E0202",`expected \`,\` or a newline after the match arm, found ${tt(a.kind,a.text)}`,this.posOf(a),Math.max(1,a.text.length))}let i=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(t),closeOffset:i.offset}}parseStructLit(t){return this.parseStructLitName(t.text,this.posOf(t),t.endCol)}parseStructLitName(t,n,s){this.expect("{","`{` to start the struct literal");let i=[],e=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let r=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let a=this.parseExpr();if(i.push({name:r,value:a}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=e}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:t,namePos:n,fields:i,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let t=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),t.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),t}parseIfExpr(){let t=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),i=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=i,u("E0202","an `if` expression needs an `else` branch",this.posOf(t),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let e;return this.check("if")?e=this.parseIfExpr():e=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:e,pos:this.posOf(t)}}parseIfExprBranch(){let t=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw u("E0202","an `if` expression branch needs one expression",this.posOf(t),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw u("E0202",`an \`if\` expression branch holds one expression, found ${tt(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(t){let n=t.str??"",s=this.posOf(t),i=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:t.endCol};let e=[],r="",a=0,l=()=>{r.length>0&&(e.push(r),r="")};for(;a<n.length;){let d=n[a];if(d==="\uE001"){r+="{",a+=1;continue}if(d==="\uE002"){r+="}",a+=1;continue}if(d==="{"){l();let c=a;a+=1;let f=1,g=null,y=!1;for(;a<n.length&&f>0;){let x=n[a];if(g!==null)y?y=!1:x==="\\"?y=!0:x===g&&(g=null);else if(x==='"'||x==="'")g=x;else if(x==="{")f+=1;else if(x==="}"&&(f-=1,f===0))break;a+=1}if(f!==0)throw u("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let b=n.slice(c+1,a);if(b.trim().length===0)throw u("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let I=Sn(t.line,t.col,b);e.push(I),a+=1;continue}if(d==="}"){r+="}",a+=1;continue}r+=d,a+=1}return l(),e.length===1&&typeof e[0]=="string"?{kind:"string",value:e[0],pos:s,endCol:t.endCol}:{kind:"interp",parts:e,pos:s,endCol:t.endCol}}parsePrimary(){let t=this.peek();switch(t.kind){case"int":{this.advance();let n=t.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw u("E0105",`invalid integer literal \`${t.text}\``,this.posOf(t),t.text.length)}if(s>9223372036854775807n)throw u("E0105",`integer literal \`${t.text}\` is too large for Int (64-bit)`,this.posOf(t),t.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"float":{this.advance();let n=Number(t.text.replace(/_/g,""));if(!Number.isFinite(n))throw u("E0105",`float literal \`${t.text}\` is not a finite number`,this.posOf(t),t.text.length);return{kind:"float",value:n,text:t.text,pos:this.posOf(t),endCol:t.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:t.kind==="true",pos:this.posOf(t),endCol:t.endCol};case"string":return this.advance(),this.parseInterpolatedString(t);case"ident":{this.advance();let n=[t];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw u("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(l=>l.text),i=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),i,n[n.length-1].endCol);let r=this.check("(")?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:i,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:r,pos:i};let a=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:i,variant:{name:a.text,pos:this.posOf(a),endCol:a.endCol},args:r,pos:i}}return this.check("{")&&!this.noStructLit?this.parseStructLit(t):{kind:"ident",name:t.text,pos:this.posOf(t),endCol:t.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(t)}}case"(":{this.advance();let n=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let s=this.parseExpr();return this.skipNewlines(),this.expect(")","`)` to close the expression"),s}finally{this.noStructLit=n}}default:throw u("E0202",`expected an expression, found ${tt(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length))}}};function oe(o,t){return new Ht(o,t).parseProgram()}function Sn(o,t,n){let s=new Ht("<interpolation>",n);s.skipNewlines();let i=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let e=s.peek();throw u("E0202",`unexpected ${tt(e.kind,e.text)} in an interpolated expression`,{file:"<interpolation>",line:o,col:t,offset:0},Math.max(1,e.text.length))}return i}var en=It(Lt(Ye("file:///velith/compiler/src/modules.ts")),"../../stdlib"),nn=new Set(["tensor","nn","json"]);function $n(o){return o.startsWith("std::")?o.slice(5):o.startsWith("std/")?o.slice(4):o}function Fn(o){let t=Math.max(o.lastIndexOf("::"),o.lastIndexOf("/"));return t>=0?o.slice(t+(o[t]===":"?2:1)):o}function Nn(o,t){return o==="."||o===""||o==="/"?t:`${o.replace(/\/+$/,"")}/${t}`}var le=class{constructor(t={}){L(this,"cache",new Map);L(this,"loading",new Map);L(this,"stack",[]);L(this,"completed",[]);L(this,"counter",0);L(this,"rootPath","");L(this,"builtinWeb",null);L(this,"builtinIo",null);L(this,"options");this.options=t}get virtual(){return this.options.files!==void 0}virtualSource(t){let n=this.options.files;if(n){let s=n.get(t);if(s!==void 0)return s;if(t.startsWith("stdlib/")&&t.endsWith(".vel"))return this.options.stdlib?.get(t.slice(7,-4))}}fileExists(t){return this.virtual?this.virtualSource(t)!==void 0:Ut(t)}stdlibNameForPath(t){let n=St(t);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?Lt(t)!=="stdlib"&&!t.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:Lt(t)!==en?null:nn.has(s)?s:null}loadRoot(t,n){let s=this.virtual?t:It(t);this.rootPath=s;let i=oe(t,n);this.loadModule(i,s,t,!0);let e=[];for(let r of this.completed)e.push(...r.items);return{imports:[],items:e}}loadModule(t,n,s,i){let e=this.cache.get(n);if(e)return e;this.loading.has(n)&&this.cycleError(t,n);let r=this.stdlibNameForPath(n),a=i?"":r!==null?`__std_${r}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let l=new Map;for(let y of t.imports){let b=y.module.name,I=y.alias?y.alias.name:Fn(b);if(l.has(I))throw u("E0406",`module alias \`${I}\` is imported more than once`,y.alias?y.alias.pos:y.module.pos,I.length,"give each import a different alias");let x=J=>{l.set(I,{alias:I,pos:y.pos,module:J}),b!==I&&!l.has(b)&&l.set(b,{alias:b,pos:y.pos,module:J})};if(b==="web"){x(this.webModule());continue}if(Oe(b)!==null){x(this.ioModule());continue}let $=$n(b),v=this.virtual?Nn(Lt(n),`${b}.vel`):It(Lt(n),`${b}.vel`);if(!this.fileExists(v)){let J=this.options.packages?.get(b);if(J&&!this.virtual&&this.fileExists(J.entry))v=J.entry;else{let Z=!1;if(!this.virtual)for(let ct of this.options.searchDirs??[]){let Q=It(ct,`${b}.vel`);if(Ut(Q)){v=Q,Z=!0;break}}if(!Z)if(this.virtual)this.options.stdlib?.has($)&&(v=`stdlib/${$}.vel`);else{let ct=It(en,`${$}.vel`);nn.has($)&&Ut(ct)&&(v=ct)}}}let V=this.loading.get(v);if(V!==void 0){let J=[...this.stack.slice(V),v].map(Z=>St(Z)).join(" -> ");throw u("E0406",`circular import: ${J}`,y.module.pos,b.length,"remove one import from the cycle")}if(!this.fileExists(v)){let J=this.options.packages&&this.options.packages.size>0?`looked next to \`${St(s)}\`, in dependency modules and in stdlib/`:`looked next to \`${St(s)}\` and in stdlib/`;throw u("E0406",`cannot find module file \`${b}.vel\``,y.module.pos,b.length,`${J}; create the file or fix the import name`)}let U;try{U=this.virtual?this.virtualSource(v)??"":Ze(v,"utf8")}catch{throw u("E0406",`cannot read module file \`${v}\``,y.module.pos,b.length)}let G=oe(v,U),P=this.loadModule(G,v,v,!1);x(P)}let d=new Map;for(let y of t.items){if(y.kind==="fn"&&y.receiver)continue;let b=y.name.name;if(d.has(b))continue;let I=a+b;d.set(b,{canonical:I,kind:y.kind})}let c={path:n,prefix:a,isRoot:i,own:d,imports:l,localFns:new Set},f=[];for(let y of t.items)if(y.kind==="fn")y.receiver||(y.name.name=c.own.get(y.name.name)?.canonical??y.name.name),this.rewriteFn(y,c),f.push(y);else if(y.kind==="struct"){y.name.name=c.own.get(y.name.name)?.canonical??y.name.name;for(let b of y.fields)b.type=this.rewriteType(b.type,c);f.push(y)}else{y.name.name=c.own.get(y.name.name)?.canonical??y.name.name;for(let b of y.variants)b.fields=b.fields.map(I=>this.rewriteType(I,c));f.push(y)}let g={path:n,prefix:a,exports:d,items:f};return this.cache.set(n,g),this.loading.delete(n),this.stack.pop(),this.completed.push(g),g}webModule(){if(this.builtinWeb)return this.builtinWeb;let t=new Map;t.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(lt))t.set(n,{canonical:Me(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:t,items:[]},this.builtinWeb}ioModule(){if(this.builtinIo)return this.builtinIo;let t=new Map;for(let n of Object.keys(vt))t.set(n,{canonical:Be(n),kind:"fn"});return this.builtinIo={path:"<builtin:io>",prefix:"__io__",exports:t,items:[]},this.builtinIo}cycleError(t,n){let s=this.loading.get(n)??0,i=[...this.stack.slice(s),n].map(r=>St(r)).join(" -> "),e=t.items[0]?.pos??t.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw u("E0406",`circular import: ${i}`,e,1,"remove one import from the cycle")}resolveModuleExport(t,n,s,i){let e=t.imports.get(n);if(!e)throw u("E0406",`unknown module alias \`${n}\``,i,n.length,"add `import name` at the top of the file");let r=e.module.exports.get(s);if(!r)throw u("E0406",`module \`${n}\` has no export \`${s}\``,i,n.length,"all top-level functions, structs and enums in that file are exported");return r}resolveEnumName(t,n,s){if(t.includes("::")){let i=t.split("::"),e=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(s,e,r,n);if(a.kind!=="enum")throw u("E0406",`module \`${e}\` export \`${r}\` is not an enum`,n,e.length);return a.canonical}return s.own.get(t)?.canonical??t}rewriteType(t,n){if(t.name==="fn")return{...t,args:t.args.map(i=>this.rewriteType(i,n)),fnReturn:t.fnReturn?this.rewriteType(t.fnReturn,n):t.fnReturn};let s=t.name;if(s.includes("::")){let i=s.split("::"),e=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(n,e,r,t.pos);if(a.kind==="fn")throw u("E0406",`module \`${e}\` export \`${r}\` is a function, not a type`,t.pos,e.length);s=a.canonical}else if(n.own.has(s)){let i=n.own.get(s);i.kind!=="fn"&&(s=i.canonical)}else if(s==="Node"){for(let i of n.imports.values())if(i.module.path==="<builtin:web>"){s="__web__Node";break}}return{...t,name:s,args:t.args.map(i=>this.rewriteType(i,n))}}collectLocalFns(t){let n=new Set,s=e=>{for(let r of e.stmts)r.kind==="nested_fn"?(n.add(r.decl.name.name),s(r.decl.body)):i(r)},i=e=>{e.kind==="if"?(s(e.then),e.else&&("stmts"in e.else?s(e.else):i(e.else))):(e.kind==="while"||e.kind==="for")&&s(e.body)};return s(t.body),n}rewriteFn(t,n){let s=this.collectLocalFns(t),i=n.localFns;n.localFns=s,t.receiver&&(t.receiver.type=this.rewriteType(t.receiver.type,n));for(let e of t.params)e.type=this.rewriteType(e.type,n);t.returnType&&(t.returnType=this.rewriteType(t.returnType,n)),this.rewriteBlock(t.body,n),n.localFns=i}rewriteBlock(t,n){for(let s of t.stmts)this.rewriteStmt(s,n)}rewriteStmt(t,n){switch(t.kind){case"let":case"var":t.type&&(t.type=this.rewriteType(t.type,n)),t.init=this.rewriteExpr(t.init,n);return;case"assign":t.target=this.rewriteExpr(t.target,n),t.value=this.rewriteExpr(t.value,n);return;case"if":this.rewriteIf(t,n);return;case"while":t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.body,n);return;case"for":t.iterable=this.rewriteExpr(t.iterable,n),this.rewriteBlock(t.body,n);return;case"nested_fn":for(let s of t.decl.params)s.type=this.rewriteType(s.type,n);t.decl.returnType&&(t.decl.returnType=this.rewriteType(t.decl.returnType,n)),this.rewriteBlock(t.decl.body,n);return;case"return":t.value&&(t.value=this.rewriteExpr(t.value,n));return;case"break":case"continue":return;case"expr_stmt":t.expr=this.rewriteExpr(t.expr,n);return}}rewriteIf(t,n){t.cond=this.rewriteExpr(t.cond,n),this.rewriteBlock(t.then,n),t.else&&("stmts"in t.else?this.rewriteBlock(t.else,n):this.rewriteIf(t.else,n))}rewritePattern(t,n){t.enumName.name=this.resolveEnumName(t.enumName.name,t.enumName.pos,n)}rewriteExpr(t,n){switch(t.kind){case"int":case"float":case"bool":case"string":case"ident":return t;case"call":{if(!n.localFns.has(t.callee)){let s=n.own.get(t.callee);s&&s.kind==="fn"&&(t.callee=s.canonical)}return t.args=t.args.map(s=>this.rewriteExpr(s,n)),t}case"method_call":return t.base=this.rewriteExpr(t.base,n),t.args=t.args.map(s=>this.rewriteExpr(s,n)),t;case"unary":return t.operand=this.rewriteExpr(t.operand,n),t;case"binary":return t.left=this.rewriteExpr(t.left,n),t.right=this.rewriteExpr(t.right,n),t;case"struct_lit":{let s=t.structName;if(s.includes("::")){let i=s.split("::"),e=i[0],r=i.slice(1).join("::"),a=this.resolveModuleExport(n,e,r,t.namePos);if(a.kind!=="struct")throw u("E0406",`module \`${e}\` export \`${r}\` is not a struct`,t.namePos,e.length);s=a.canonical}else{let i=n.own.get(s);i&&i.kind==="struct"&&(s=i.canonical)}return t.structName=s,t.fields=t.fields.map(i=>({...i,value:this.rewriteExpr(i.value,n)})),t}case"field":return t.base=this.rewriteExpr(t.base,n),t;case"variant":{let s=t.enumName;if(n.imports.has(s)){let i=this.resolveModuleExport(n,s,t.variant.name,t.enumPos);if(i.kind!=="fn")throw u("E0406",`module \`${s}\` export \`${t.variant.name}\` is not a function`,t.variant.pos,t.variant.name.length);return{kind:"call",callee:i.canonical,args:t.args.map(r=>this.rewriteExpr(r,n)),calleePos:t.enumPos,calleeEndCol:t.variant.endCol,pos:t.pos}}return t.enumName=this.resolveEnumName(s,t.enumPos,n),t.args=t.args.map(i=>this.rewriteExpr(i,n)),t}case"match":t.scrutinee=this.rewriteExpr(t.scrutinee,n);for(let s of t.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return t;case"list":return t.elems=t.elems.map(s=>this.rewriteExpr(s,n)),t;case"index":return t.base=this.rewriteExpr(t.base,n),t.index=this.rewriteExpr(t.index,n),t;case"if_expr":return t.cond=this.rewriteExpr(t.cond,n),t.thenExpr=this.rewriteExpr(t.thenExpr,n),t.elseExpr=this.rewriteExpr(t.elseExpr,n),t;case"interp":return t.parts=t.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),t}}};function sn(o,t,n={}){return new le(n).loadRoot(o,t)}var rn=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
    let doc = json::parse("\\{\\"name\\":\\"Ada\\",\\"tags\\":[\\"math\\",\\"code\\"],\\"active\\":true\\}")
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
    fn on_done(status: Int, body: String) {
        if status == 200 {
            let data = json::parse(body)
            let now = json::get(data, "current")
            let temp = json::as_number(json::get(now, "temperature_2m"))
            print("Berlin " + from_float(round(temp * 10.0) / 10.0) + " \xB0C")
        } else {
            print("HTTP " + from_int(status))
        }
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
`}]}];var pe={json:`// Velith standard library: JSON values, parse, serialize, get and set (v0.13).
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

fn parse_hex4(s: String, at: Int) -> Int {
    if at + 4 > len(s) {
        invalid("short \\\\u escape at byte " + from_int(at))
        return 0
    }
    var value = 0
    var i = 0
    while i < 4 {
        let ch = char_at(s, at + i)
        if !is_hex(ch) {
            invalid("bad hex digit in \\\\u escape at byte " + from_int(at + i))
            return 0
        }
        value = value * 16 + hex_value(ch)
        i = i + 1
    }
    return value
}

fn parse_escape(s: String, st: List<Int>) -> String {
    // The caller consumed the backslash and put st at the escape letter.
    if st[0] >= len(s) {
        invalid("unterminated escape in string")
        return ""
    }
    let esc = char_at(s, st[0])
    set_pos(st, st[0] + 1)
    if esc == "\\"" {
        return "\\""
    }
    if esc == "\\\\" {
        return "\\\\"
    }
    if esc == "/" {
        return "/"
    }
    if esc == "b" {
        return from_codepoint(8)
    }
    if esc == "f" {
        return from_codepoint(12)
    }
    if esc == "n" {
        return "\\n"
    }
    if esc == "r" {
        return "\\r"
    }
    if esc == "t" {
        return "\\t"
    }
    if esc == "u" {
        var code = parse_hex4(s, st[0])
        set_pos(st, st[0] + 4)
        if code >= 55296 && code <= 56319 {
            if st[0] + 2 > len(s) || char_at(s, st[0]) != "\\\\" || char_at(s, st[0] + 1) != "u" {
                invalid(
                    "high surrogate must be followed by a low surrogate at byte " + from_int(st[0]),
                )
                return ""
            }
            let low = parse_hex4(s, st[0] + 2)
            if low < 56320 || low > 57343 {
                invalid("bad low surrogate in \\\\u escape at byte " + from_int(st[0] + 2))
                return ""
            }
            set_pos(st, st[0] + 6)
            code = 65536 + (code - 55296) * 1024 + (low - 56320)
        } else if code >= 56320 && code <= 57343 {
            invalid("lone low surrogate in \\\\u escape at byte " + from_int(st[0]))
            return ""
        }
        let ch = from_codepoint(code)
        if len(ch) == 0 {
            invalid("bad Unicode code point in \\\\u escape at byte " + from_int(st[0]))
            return ""
        }
        return ch
    }
    invalid("unknown string escape \\\\" + esc + " at byte " + from_int(st[0] - 1))
    return ""
}

fn parse_string(s: String, st: List<Int>) -> String {
    // Caller saw the opening quote at st[0]; consume it.
    set_pos(st, st[0] + 1)
    let parts: List<String> = []
    while true {
        if st[0] >= len(s) {
            invalid("unterminated string")
            return ""
        }
        let ch = char_at(s, st[0])
        if ch == "\\"" {
            set_pos(st, st[0] + 1)
            return join(parts, "")
        }
        if ch == "\\\\" {
            set_pos(st, st[0] + 1)
            push(parts, parse_escape(s, st))
        } else {
            push(parts, ch)
            set_pos(st, st[0] + len(ch))
        }
    }
    return ""
}

fn parse_literal(s: String, st: List<Int>, word: String, kind: Int) -> Json {
    let end = st[0] + len(word)
    if end > len(s) || slice(s, st[0], end) != word {
        invalid("expected \`" + word + "\` at byte " + from_int(st[0]))
        return Json::Null
    }
    set_pos(st, end)
    if kind == 0 {
        return Json::Bool(true)
    }
    if kind == 1 {
        return Json::Bool(false)
    }
    return Json::Null
}

fn parse_number(s: String, st: List<Int>) -> Json {
    let start = st[0]
    var i = start
    if char_at(s, i) == "-" {
        i = i + 1
    }
    if i >= len(s) || !is_digit(char_at(s, i)) {
        invalid("expected digits in number at byte " + from_int(start))
        return Json::Number(0.0)
    }
    let first_digit = i
    while i < len(s) && is_digit(char_at(s, i)) {
        i = i + 1
    }
    let int_digits = i - first_digit
    if int_digits > 1 && char_at(s, first_digit) == "0" {
        invalid("number cannot have a leading zero at byte " + from_int(start))
        return Json::Number(0.0)
    }
    if i < len(s) && char_at(s, i) == "." {
        i = i + 1
        var frac = 0
        while i < len(s) && is_digit(char_at(s, i)) {
            frac = frac + 1
            i = i + 1
        }
        if frac == 0 {
            invalid("expected digits after decimal point at byte " + from_int(i))
            return Json::Number(0.0)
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
            invalid("expected digits in exponent at byte " + from_int(i))
            return Json::Number(0.0)
        }
    }
    let text = slice(s, start, i)
    set_pos(st, i)
    return Json::Number(parse_float(text))
}

fn parse_array(s: String, st: List<Int>) -> Json {
    set_pos(st, st[0] + 1)
    let items: List<Json> = []
    skip_ws(s, st)
    if st[0] < len(s) && char_at(s, st[0]) == "]" {
        set_pos(st, st[0] + 1)
        return Json::Array(items)
    }
    while true {
        skip_ws(s, st)
        if st[0] >= len(s) {
            invalid("unterminated array")
            return Json::Array(items)
        }
        if char_at(s, st[0]) == "]" {
            invalid("trailing comma in array at byte " + from_int(st[0]))
            return Json::Array(items)
        }
        push(items, parse_value(s, st))
        skip_ws(s, st)
        if st[0] >= len(s) {
            invalid("unterminated array")
            return Json::Array(items)
        }
        let ch = char_at(s, st[0])
        if ch == "," {
            set_pos(st, st[0] + 1)
        } else if ch == "]" {
            set_pos(st, st[0] + 1)
            return Json::Array(items)
        } else {
            invalid("expected \`,\` or \`]\` in array at byte " + from_int(st[0]))
            return Json::Array(items)
        }
    }
    return Json::Array(items)
}

fn parse_object(s: String, st: List<Int>) -> Json {
    set_pos(st, st[0] + 1)
    let fields: List<JsonField> = []
    skip_ws(s, st)
    if st[0] < len(s) && char_at(s, st[0]) == "\\}" {
        set_pos(st, st[0] + 1)
        return Json::Object(fields)
    }
    while true {
        skip_ws(s, st)
        if st[0] >= len(s) {
            invalid("unterminated object")
            return Json::Object(fields)
        }
        if char_at(s, st[0]) != "\\"" {
            invalid("expected a string key at byte " + from_int(st[0]))
            return Json::Object(fields)
        }
        let key = parse_string(s, st)
        skip_ws(s, st)
        if st[0] >= len(s) || char_at(s, st[0]) != ":" {
            invalid("expected \`:\` after object key at byte " + from_int(st[0]))
            return Json::Object(fields)
        }
        set_pos(st, st[0] + 1)
        skip_ws(s, st)
        let value = parse_value(s, st)
        push(fields, JsonField { key: key, value: value })
        skip_ws(s, st)
        if st[0] >= len(s) {
            invalid("unterminated object")
            return Json::Object(fields)
        }
        let ch = char_at(s, st[0])
        if ch == "," {
            set_pos(st, st[0] + 1)
        } else if ch == "\\}" {
            set_pos(st, st[0] + 1)
            return Json::Object(fields)
        } else {
            invalid("expected \`,\` or \`\\}\` in object at byte " + from_int(st[0]))
            return Json::Object(fields)
        }
    }
    return Json::Object(fields)
}

fn parse_value(s: String, st: List<Int>) -> Json {
    skip_ws(s, st)
    if st[0] >= len(s) {
        invalid("unexpected end of input")
        return Json::Null
    }
    let ch = char_at(s, st[0])
    if ch == "\\{" {
        return parse_object(s, st)
    }
    if ch == "[" {
        return parse_array(s, st)
    }
    if ch == "\\"" {
        return Json::String(parse_string(s, st))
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
    invalid("unexpected character \`" + ch + "\` at byte " + from_int(st[0]))
    return Json::Null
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

fn parse(text: String) -> Json {
    let st: List<Int> = [0]
    skip_ws(text, st)
    if st[0] >= len(text) {
        invalid("unexpected end of input")
        return Json::Null
    }
    let value = parse_value(text, st)
    skip_ws(text, st)
    if st[0] < len(text) {
        invalid("unexpected text after value at byte " + from_int(st[0]))
        return Json::Null
    }
    return value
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
`};var Bn=rn,Pn=new Map(Object.entries(pe));function On(o,t){return o.startsWith("stdlib/")&&o.endsWith(".vel")?pe[o.slice(7,-4)]??"":t.get(o)??""}function Cn(o,t,n){if(o instanceof kt){let e=o.diag,r=Ee(e,On(e.pos.file,n));return{ok:!1,diagnostics:[{code:e.code,file:e.pos.file,line:e.pos.line,col:e.pos.col,message:e.message,help:e.help,text:r}],code:e.code,file:e.pos.file,line:e.pos.line,col:e.pos.col,message:e.message,help:e.help,error:r}}let s=o instanceof Error?o.message:String(o),i=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:t,line:1,col:1,message:s,text:i}],code:"E0400",file:t,line:1,col:1,message:s,error:i}}function an(o,t){let n=new Map;for(let i of o)n.set(i.name,i.source);let s=n.get(t);if(s===void 0){let i=`entry file \`${t}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:t,line:1,col:1,message:i,text:`error[E0406]: ${i}`}],code:"E0406",file:t,line:1,col:1,message:i,error:`error[E0406]: ${i}`}}try{let i=sn(t,s,{files:n,stdlib:Pn}),e=Re(i),r=Xe(e);return{ok:!0,wasm:Ge(r)}}catch(i){return Cn(i,t,n)}}function Mn(o){return an([{name:"playground.vel",source:o}],"playground.vel")}return yn(Jn);})();
