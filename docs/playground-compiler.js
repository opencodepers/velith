"use strict";var VelithPlayground=(()=>{var Ie=Object.defineProperty;var Pt=Object.getOwnPropertyDescriptor;var Bt=Object.getOwnPropertyNames;var Mt=Object.prototype.hasOwnProperty;var Ot=(a,e,n)=>e in a?Ie(a,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):a[e]=n;var Ct=(a,e)=>{for(var n in e)Ie(a,n,{get:e[n],enumerable:!0})},Vt=(a,e,n,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of Bt(e))!Mt.call(a,t)&&t!==n&&Ie(a,t,{get:()=>e[t],enumerable:!(s=Pt(e,t))||s.enumerable});return a};var Rt=a=>Vt(Ie({},"__esModule",{value:!0}),a);var b=(a,e,n)=>Ot(a,typeof e!="symbol"?e+"":e,n);var tn={};Ct(tn,{PRESETS:()=>Zt,compile:()=>en,compileProject:()=>_t});var oe=class extends Error{constructor(n){super(`${n.code}: ${n.message}`);b(this,"diag");this.name="CompileError",this.diag=n}};function h(a,e,n,s,t){return new oe({code:a,message:e,pos:n,length:s,help:t})}function Ye(a,e){let s=e.split(`
`)[a.pos.line-1]??"",t=String(a.pos.line),r=" ".repeat(t.length),i=s.replace(/\t/g," "),o=Math.max(1,a.pos.col),c=Math.max(1,a.length??1),d="^".repeat(Math.max(1,Math.min(c,i.length-o+1||c))),m=[];return m.push(`error[${a.code}]: ${a.message}`),m.push(`${r}--> ${a.pos.file}:${a.pos.line}:${o}`),m.push(`${r} |`),m.push(`${t} | ${i}`),m.push(`${r} | ${" ".repeat(o-1)}${d}`),a.help&&m.push(`${r} = help: ${a.help}`),m.join(`
`)}var le="__std_tensor__";var Ut=`${le}Tensor`;function Qe(a){return a===Ut}var Q={kind:"Int"},D={kind:"Float"},O={kind:"Bool"},Z={kind:"String"},q={kind:"Unit"},me={kind:"Node"},et={kind:"Error"},tt=1;function ee(){return{kind:"Var",id:tt++,instance:null}}function nt(){tt=1}function Me(a){return{kind:"Struct",name:a}}function Oe(a){return{kind:"Enum",name:a}}function ne(a){return{kind:"List",elem:a}}function st(a,e){return{kind:"Param",name:a,index:e}}function k(a){if(a.kind==="Var"&&a.instance){let e=k(a.instance);return a.instance=e,e}return a}function K(a){let e=k(a);switch(e.kind){case"Var":case"Int":case"Float":case"Bool":case"String":case"Unit":case"Node":case"IntLit":case"Error":case"Struct":case"Enum":case"Param":return e;case"List":return ne(K(e.elem));case"Fn":return{kind:"Fn",params:e.params.map(K),ret:K(e.ret)}}}function rt(a){switch(a){case"Int":return Q;case"Float":return D;case"Bool":return O;case"String":return Z;case"Unit":return q;case"Node":return me}}function x(a){switch(a.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Node";case"Var":return"?";case"Error":return"<error>";case"Struct":case"Enum":return a.name;case"Param":return a.name;case"List":return`List<${x(a.elem)}>`;case"Fn":return`fn(${a.params.map(x).join(", ")}) -> ${x(a.ret)}`}}function X(a,e){let n=k(a);switch(n.kind){case"Param":{let s=e.get(n.name);return s?K(s):n}case"List":return ne(X(n.elem,e));case"Fn":return{kind:"Fn",params:n.params.map(s=>X(s,e)),ret:X(n.ret,e)};default:return n}}var te={by_id:{params:["String"],ret:"Node"},create:{params:["String"],ret:"Node"},append:{params:["Node","Node"],ret:"Unit"},set_text:{params:["Node","String"],ret:"Unit"},set_attr:{params:["Node","String","String"],ret:"Unit"},get_attr:{params:["Node","String"],ret:"String"},get_value:{params:["Node"],ret:"String"},set_value:{params:["Node","String"],ret:"Unit"},on:{params:["Node","String","String"],ret:"Unit"},clear_children:{params:["Node"],ret:"Unit"},log:{params:["String"],ret:"Unit"}},it=Object.keys(te);function at(a){return`__web__${a}`}function Ce(a){return`web_${a}`}function ot(a){if(!a.startsWith("__web__"))return null;let e=a.slice(7);return Object.prototype.hasOwnProperty.call(te,e)?e:null}var ge=new Set(["print","len","str","to_string","int","float","assert","push"]),Ve=new Set(["Int","Float","Bool","String","Unit"]);function ht(a,e={}){return new Ue(a,e).run()}var Ue=class{constructor(e,n={}){b(this,"program");b(this,"signatures",new Map);b(this,"structs",new Map);b(this,"enums",new Map);b(this,"typeNames",new Map);b(this,"exprTypes",new Map);b(this,"floatLits",new Set);b(this,"constraints",[]);b(this,"scopes",[]);b(this,"captureScopes",null);b(this,"fnScopes",[]);b(this,"blockFns",new WeakMap);b(this,"callTargets",new Map);b(this,"webCalls",new Map);b(this,"tensorShapes",new Map);b(this,"tensorBinary",new Map);b(this,"ctx",null);b(this,"allowNoMain");this.program=e,this.allowNoMain=n.allowNoMain===!0}run(){nt();for(let e of this.program.items){if(e.kind!=="struct"&&e.kind!=="enum")continue;let n=e.name.name,s=e.kind;if(Ve.has(n)||n==="List")throw h(s==="struct"?"E0320":"E0321",`\`${n}\` is a built-in type and cannot be redefined`,e.name.pos,n.length,"choose another name");if(this.typeNames.has(n))throw h(s==="struct"?"E0320":"E0321",`type \`${n}\` is declared more than once`,e.name.pos,n.length,"struct and enum names must be unique in a file");this.typeNames.set(n,s)}for(let e of this.program.items)if(e.kind==="struct"){if(e.fields.length===0)throw h("E0320",`struct \`${e.name.name}\` needs at least one field`,e.name.pos,e.name.name.length,"add fields, for example `x: Float`");let n={name:e.name.name,fields:[]};for(let s of e.fields){if(n.fields.some(t=>t.name===s.name.name))throw h("E0320",`field \`${s.name.name}\` is declared more than once in struct \`${e.name.name}\``,s.name.pos,s.name.name.length,"field names must be unique in a struct");n.fields.push({name:s.name.name,type:this.resolveTypeExpr(s.type,[]),pos:s.name.pos})}this.structs.set(n.name,n)}else if(e.kind==="enum"){if(e.variants.length===0)throw h("E0321",`enum \`${e.name.name}\` needs at least one variant`,e.name.pos,e.name.name.length,"add variants, for example `None`");let n={name:e.name.name,variants:[]};for(let s of e.variants){if(n.variants.some(t=>t.name===s.name.name))throw h("E0321",`variant \`${s.name.name}\` is declared more than once in enum \`${e.name.name}\``,s.name.pos,s.name.name.length,"variant names must be unique in an enum");n.variants.push({name:s.name.name,fields:s.fields.map(t=>this.resolveTypeExpr(t,[])),pos:s.name.pos})}this.enums.set(n.name,n)}this.checkTypeCycles();for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=n.name.name;if(this.signatures.has(s))throw h("E0311",`function \`${s}\` is declared more than once`,n.name.pos,s.length,"function names must be unique in a file");if(ge.has(s))throw h("E0316",`\`${s}\` is a built-in function and cannot be redefined`,n.name.pos,s.length,"choose another function name");this.registerSignature(n,s)}for(let e of this.program.items)e.kind==="fn"&&this.collectNested(e.body,e.name.name);for(let e of this.program.items){if(e.kind!=="fn")continue;let n=e,s=this.signatures.get(n.name.name);this.ctx={sig:s,loopDepth:0},this.scopes=[new Map],this.captureScopes=null,this.fnScopes=[];for(let t=0;t<n.params.length;t++)this.scopes[0].set(s.paramNames[t],{type:s.params[t],mutable:!1});this.checkBlock(n.body),this.ctx=null,this.constraints.push({kind:"returnPath",sig:s})}for(let e of this.signatures.values())if(!e.declaredReturn){let n=k(e.returnType);n.kind==="Var"&&(n.instance=q)}for(let e of this.constraints)this.checkConstraint(e);return(!this.allowNoMain||this.signatures.has("main"))&&this.checkMain(),{program:this.program,signatures:this.signatures,structs:this.structs,enums:this.enums,exprTypes:this.exprTypes,floatLits:this.floatLits,callTargets:this.callTargets,webCalls:this.webCalls,tensorShapes:this.tensorShapes,tensorBinary:this.tensorBinary}}registerSignature(e,n){let s=[];for(let d of e.typeParams){if(s.includes(d.name))throw h("E0323",`type parameter \`${d.name}\` is declared more than once`,d.pos,d.name.length);if(Ve.has(d.name)||d.name==="List"||this.typeNames.has(d.name))throw h("E0323",`type parameter \`${d.name}\` has the same name as a type`,d.pos,d.name.length,"use a name like `T`");s.push(d.name)}let t=[],r=[];for(let d of e.params){if(r.includes(d.name.name))throw h("E0315",`parameter \`${d.name.name}\` is declared more than once`,d.name.pos,d.name.name.length,"give each parameter a different name");let m=this.resolveTypeExpr(d.type,s);if(m.kind==="Unit")throw h("E0301",`parameter \`${d.name.name}\` cannot have type \`Unit\``,d.type.pos,4,'Unit means "no value"; remove the parameter');t.push(m),r.push(d.name.name)}let i=e.returnType!==null,o=e.returnType?this.resolveTypeExpr(e.returnType,s):ee(),c={name:n,typeParams:s,params:t,paramNames:r,returnType:o,declaredReturn:i,decl:e};return this.signatures.set(n,c),c}collectNested(e,n){let s=new Map;for(let t of e.stmts){if(t.kind!=="nested_fn")continue;let r=t.decl,i=r.name.name;if(s.has(i))throw h("E0311",`function \`${i}\` is declared more than once in this block`,r.name.pos,i.length,"nested function names must be unique in a block");let o=`${n}$${i}`,c=2;for(;this.signatures.has(o);)o=`${n}$${i}$${c}`,c+=1;if(ge.has(i))throw h("E0316",`\`${i}\` is a built-in function and cannot be redefined`,r.name.pos,i.length,"choose another function name");r.name.name=o;let d=this.registerSignature(r,o);s.set(i,d)}this.blockFns.set(e,s);for(let t of e.stmts)this.collectNestedInStmt(t,n)}collectNestedInStmt(e,n){e.kind==="nested_fn"?this.collectNested(e.decl.body,e.decl.name.name):e.kind==="if"?(this.collectNested(e.then,n),e.else&&("stmts"in e.else?this.collectNested(e.else,n):this.collectNestedInStmt(e.else,n))):e.kind==="while"?this.collectNested(e.body,n):e.kind==="for"&&this.collectNested(e.body,n)}resolveTypeExpr(e,n){let s=e.name;if(s==="__web__Node"){if(e.args.length>0)throw h("E0323","type `Node` does not take type arguments",e.pos,4);return me}let t=n.indexOf(s);if(t>=0){if(e.args.length>0)throw h("E0323",`type parameter \`${s}\` does not take type arguments`,e.pos,s.length);return st(s,t)}if(Ve.has(s)){if(e.args.length>0)throw h("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);return rt(s)}if(s==="List"){if(e.args.length!==1)throw h("E0323","`List` needs one type argument",e.pos,4,"write `List<Int>`, `List<String>` and so on");return ne(this.resolveTypeExpr(e.args[0],n))}if(e.args.length>0)throw h("E0323",`type \`${s}\` does not take type arguments`,e.pos,s.length);let r=this.typeNames.get(s);if(r==="struct")return Me(s);if(r==="enum")return Oe(s);throw h("E0314",`unknown type \`${s}\``,e.pos,s.length,"known types are Int, Float, Bool, String, Unit, List<T>, and the structs and enums declared in this file")}checkTypeCycles(){let e=new Map,n=t=>{let r=this.structs.get(t);if(r)return r.fields.map(o=>({type:o.type,pos:o.pos}));let i=this.enums.get(t);if(i){let o=[];for(let c of i.variants)for(let d of c.fields)o.push({type:d,pos:c.pos});return o}return[]},s=(t,r)=>{e.set(t,1);for(let i of n(t)){let o=k(i.type);if(o.kind==="Struct"||o.kind==="Enum"){let c=o.name,d=e.get(c);if(d===1)throw h("E0320",`type \`${c}\` contains itself by value`,r??i.pos,c.length,`use \`List<${c}>\` to make a recursive type`);d===void 0&&s(c,r??i.pos)}}e.set(t,2)};for(let t of this.typeNames.keys())e.get(t)===void 0&&s(t)}lookupField(e,n){let s=this.structs.get(e);if(!s)return null;let t=s.fields.find(r=>r.name===n);return t?t.type:null}fieldNames(e){let n=this.structs.get(e);return n?n.fields.map(s=>`\`${s.name}\``).join(", "):""}variantNames(e){let n=this.enums.get(e);return n?n.variants.map(s=>`\`${s.name}\``).join(", "):""}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s)return s}return null}bind(e,n){this.scopes[this.scopes.length-1].set(e,n)}unify(e,n,s,t,r){let i=k(e),o=k(n);if(i===o)return i;if(i.kind==="Error"||o.kind==="Error")return et;if(i.kind==="Var")return i.instance=o,o;if(o.kind==="Var")return o.instance=i,i;if((i.kind==="Int"||i.kind==="IntLit")&&(o.kind==="Int"||o.kind==="IntLit"))return Q;if(i.kind==="Float"&&o.kind==="IntLit")return this.floatLits.add(o.expr),D;if(i.kind==="IntLit"&&o.kind==="Float")return this.floatLits.add(i.expr),D;if((i.kind==="Struct"||i.kind==="Enum")&&i.kind===o.kind&&i.name===o.name||i.kind==="Param"&&o.kind==="Param"&&i.name===o.name&&i.index===o.index)return i;if(i.kind==="List"&&o.kind==="List"){let c=this.unify(i.elem,o.elem,s,t,r);return ne(c)}if(i.kind==="Fn"&&o.kind==="Fn"&&i.params.length===o.params.length){for(let c=0;c<i.params.length;c++)this.unify(i.params[c],o.params[c],s,t,r);return this.unify(i.ret,o.ret,s,t,r),i}throw h("E0301",`type mismatch: expected \`${x(i)}\`, found \`${x(o)}\``,s,r,t)}checkBlock(e){this.scopes.push(new Map),this.fnScopes.push(this.blockFns.get(e)??new Map);for(let n of e.stmts)this.checkStmt(n);this.fnScopes.pop(),this.scopes.pop()}reportCapture(e,n){if(this.captureScopes){for(let s=this.captureScopes.length-1;s>=0;s--)if(this.captureScopes[s].has(e)){let t=this.ctx?.sig.name.split("$").pop()??e;throw h("E0318",`nested function \`${t}\` cannot capture \`${e}\` from an enclosing scope`,n,e.length,"pass the value as a parameter; nested functions do not capture variables")}}}checkNoBuiltinName(e,n,s){if(ge.has(e))throw h("E0316",`\`${e}\` is a built-in function and cannot be used as ${s}`,n,e.length,"choose another name")}checkStmt(e){switch(e.kind){case"let":case"var":{let n=e.name.name;this.checkNoBuiltinName(n,e.name.pos,"a variable name");let s=e.type?this.resolveTypeExpr(e.type,this.ctx.sig.typeParams):null;if(s&&s.kind==="Unit")throw h("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.type.pos,4,'Unit means "no value"; remove the annotation');let t=this.checkExpr(e.init,s??void 0),r;if(s)r=this.unify(s,t,e.init.pos,`the annotation says \`${x(s)}\`, but the value is \`${x(t)}\``);else{r=t;let i=k(r);if(i.kind==="Unit")throw h("E0301",`variable \`${n}\` cannot have type \`Unit\``,e.name.pos,n.length,'Unit means "no value"; remove the binding or use the expression directly');if(i.kind==="IntLit"&&(r=Q),k(r).kind==="Var"&&this.constraints.push({kind:"varUnit",name:n,type:r,pos:e.name.pos}),k(r).kind==="Fn")throw h("E0301",`variable \`${n}\` cannot have a function type`,e.name.pos,n.length,"call the function directly instead")}this.bind(n,{type:r,mutable:e.kind==="var",staticShape:this.staticShapeOf(e.init),intList:this.staticShapeList(e.init)});return}case"assign":{let n=e.target;if(n.kind==="field"){this.checkFieldAssign(n,e.value);return}if(n.kind!=="ident")throw h("E0306","this assignment target is not supported",e.pos,1,"assign to a variable or to a field of a variable");let s=this.lookup(n.name);if(!s)throw this.reportCapture(n.name,n.pos),h("E0302",`cannot find variable \`${n.name}\``,n.pos,n.name.length,"declare it first with `let` or `var`");if(!s.mutable)throw h("E0306",`cannot assign to \`${n.name}\`, because it is a \`let\` binding`,n.pos,n.name.length,`change \`let ${n.name}\` to \`var ${n.name}\` to make it mutable`);let t=this.checkExpr(e.value,s.type);this.unify(s.type,t,e.value.pos,`\`${n.name}\` has type \`${x(s.type)}\``),s.staticShape=this.staticShapeOf(e.value),s.intList=this.staticShapeList(e.value);return}case"if":this.checkIf(e);return;case"while":this.checkCond(e.cond,"while"),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1;return;case"for":{let n=this.checkExpr(e.iterable),s=k(n);if(s.kind!=="List")throw h("E0301",`the value in a \`for\` loop must be a \`List\`, found \`${x(n)}\``,e.iterable.pos,1,"iterate over a list, for example `for x in xs`");this.checkNoBuiltinName(e.name.name,e.name.pos,"a loop variable name"),this.scopes.push(new Map),this.bind(e.name.name,{type:s.elem,mutable:!1}),this.ctx.loopDepth+=1,this.checkBlock(e.body),this.ctx.loopDepth-=1,this.scopes.pop();return}case"return":{let n=this.ctx.sig.returnType;if(e.value===null)this.unify(n,q,e.pos,this.returnHelp());else{let s=this.checkExpr(e.value,n);this.unify(n,s,e.value.pos,this.returnHelp())}return}case"break":if(this.ctx.loopDepth===0)throw h("E0310","`break` is only allowed inside a loop",e.pos,5,"remove it or move it into a loop");return;case"continue":if(this.ctx.loopDepth===0)throw h("E0310","`continue` is only allowed inside a loop",e.pos,8,"remove it or move it into a loop");return;case"nested_fn":{let n=this.signatures.get(e.decl.name.name),s=this.ctx,t=this.scopes,r=this.captureScopes;this.captureScopes=r?[...r,...t]:[...t],this.scopes=[new Map];for(let i=0;i<e.decl.params.length;i++)this.scopes[0].set(n.paramNames[i],{type:n.params[i],mutable:!1});this.ctx={sig:n,loopDepth:0},this.checkBlock(e.decl.body),this.ctx=s,this.scopes=t,this.captureScopes=r,this.constraints.push({kind:"returnPath",sig:n});return}case"expr_stmt":this.checkExpr(e.expr);return}}checkFieldAssign(e,n){if(e.base.kind!=="ident")throw h("E0306","a field can only be assigned on a variable",e.pos,1,"copy the value to a `var` first");let s=e.base.name,t=this.lookup(s);if(!t)throw h("E0302",`cannot find variable \`${s}\``,e.base.pos,s.length,"declare it first with `let` or `var`");if(this.exprTypes.set(e.base,t.type),!t.mutable)throw h("E0306",`cannot change a field of \`${s}\`, because \`${s}\` is a \`let\` binding`,e.base.pos,s.length,`change \`let ${s}\` to \`var ${s}\` to make it mutable; parameters are immutable too`);let r=k(t.type),i=e.field.name;if(r.kind==="Struct"){let o=this.lookupField(r.name,i);if(!o)throw h("E0320",`struct \`${r.name}\` has no field \`${i}\``,e.field.pos,i.length,`fields of \`${r.name}\`: ${this.fieldNames(r.name)}`);let c=this.checkExpr(n,o);this.unify(o,c,n.pos,`field \`${i}\` has type \`${x(o)}\``),this.exprTypes.set(e,o);return}if(r.kind==="Var"){let o=this.checkExpr(n),c=ee();this.exprTypes.set(e,c),this.constraints.push({kind:"fieldAssign",base:t.type,field:i,result:c,value:o,pos:e.field.pos});return}throw h("E0320",`cannot assign to a field of \`${s}\`: \`${x(r)}\` is not a struct`,e.field.pos,i.length,"field access works on structs only")}returnHelp(){return this.ctx?.sig.declaredReturn?`function \`${this.ctx.sig.name}\` is declared to return \`${x(this.ctx.sig.returnType)}\``:void 0}checkIf(e){this.checkCond(e.cond,"if"),this.checkBlock(e.then),e.else&&("stmts"in e.else?this.checkBlock(e.else):this.checkIf(e.else))}checkCond(e,n){let s=this.checkExpr(e,O);this.unify(O,s,e.pos,`the condition of \`${n}\` must be \`Bool\`, found \`${x(s)}\``)}checkExpr(e,n){let s=this.checkExprInner(e,n);return this.exprTypes.set(e,s),s}checkExprInner(e,n){switch(e.kind){case"int":return{kind:"IntLit",expr:e};case"float":return D;case"bool":return O;case"string":return Z;case"ident":{let s=this.lookup(e.name);if(s)return s.staticShape&&this.tensorShapes.set(e,s.staticShape),s.type;throw this.signatures.has(e.name)?h("E0304",`function \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it with arguments, for example \`${e.name}(...)\``):ge.has(e.name)?h("E0304",`built-in \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it, for example \`${e.name}(x)\``):(this.reportCapture(e.name,e.pos),this.lookupFn(e.name)?h("E0304",`function \`${e.name}\` cannot be used as a value`,e.pos,e.name.length,`call it with arguments, for example \`${e.name}(...)\``):h("E0302",`cannot find value \`${e.name}\` in this scope`,e.pos,e.name.length,"declare it first with `let` or `var`"))}case"call":return this.checkCall(e);case"unary":{let s=this.checkExpr(e.operand,e.op==="-"?n&&k(n).kind==="Float"?D:void 0:O);if(e.op==="!")return this.unify(O,s,e.operand.pos,`\`!\` needs a \`Bool\`, found \`${x(s)}\``),O;let t=k(s);if(t.kind==="IntLit")return t;if(t.kind==="Int"||t.kind==="Float"||t.kind==="Var"||t.kind==="Param")return this.constraints.push({kind:"neg",operand:s,pos:e.pos}),s;throw h("E0307",`unary \`-\` is not defined for \`${x(s)}\``,e.pos,1,"unary `-` works on Int and Float")}case"binary":return this.checkBinary(e,n);case"struct_lit":return this.checkStructLit(e);case"field":return this.checkField(e);case"variant":return this.checkVariant(e);case"match":return this.checkMatch(e);case"list":return this.checkList(e,n);case"index":return this.checkIndex(e);case"if_expr":{this.checkCond(e.cond,"if");let s=this.checkExpr(e.thenExpr,n),t=this.checkExpr(e.elseExpr,n??s);return this.unify(s,t,e.elseExpr.pos,`both branches of an \`if\` expression must have the same type; the then branch is \`${x(k(s))}\` and the else branch is \`${x(k(t))}\``)}case"interp":{for(let s of e.parts){if(typeof s=="string")continue;let t=this.checkExpr(s),r=k(t);if(r.kind==="Param")throw h("E0324",`cannot put the type parameter \`${r.name}\` in a string`,s.pos,1,"a generic function body can only interpolate Int, Float, Bool and String");if(r.kind!=="Int"&&r.kind!=="IntLit"&&r.kind!=="Float"&&r.kind!=="Bool"&&r.kind!=="String"&&r.kind!=="Var"&&r.kind!=="Error")throw h("E0324",`cannot put \`${x(r)}\` in a string`,s.pos,1,"interpolation works with Int, Float, Bool and String; convert the value with `str` first")}return Z}}}lookupFn(e){for(let n=this.fnScopes.length-1;n>=0;n--){let s=this.fnScopes[n].get(e);if(s)return s}return null}checkStructLit(e){let n=e.structName,s=this.typeNames.get(n);if(s===void 0)throw h("E0320",`cannot find struct \`${n}\``,e.namePos,n.length,`declare it with \`struct ${n} { ... }\``);if(s==="enum")throw h("E0320",`\`${n}\` is an enum, not a struct`,e.namePos,n.length,`create a value with \`${n}::Variant\``);let t=this.structs.get(n),r=new Set,i=new Map;for(let o of e.fields){let c=o.name.name;if(r.has(c))throw h("E0320",`field \`${c}\` is given more than once`,o.name.pos,c.length,"give each field one value");r.add(c);let d=this.lookupField(n,c);if(d===null)throw h("E0320",`struct \`${n}\` has no field \`${c}\``,o.name.pos,c.length,`fields of \`${n}\`: ${this.fieldNames(n)}`);let m=this.checkExpr(o.value,d);this.unify(d,m,o.value.pos,`field \`${c}\` has type \`${x(d)}\``),i.set(c,o.value)}for(let o of t.fields)if(!r.has(o.name))throw h("E0320",`struct literal for \`${n}\` is missing field \`${o.name}\``,e.namePos,n.length,`add \`${o.name}: ...\`, or check the field name`);return Me(n)}checkField(e){let n=this.checkExpr(e.base),s=k(n),t=e.field.name;if(s.kind==="Struct"){let r=this.lookupField(s.name,t);if(r===null)throw h("E0320",`struct \`${s.name}\` has no field \`${t}\``,e.field.pos,t.length,`fields of \`${s.name}\`: ${this.fieldNames(s.name)}`);return r}if(s.kind==="Var"){let r=ee();return this.constraints.push({kind:"fieldRead",base:n,field:t,result:r,pos:e.field.pos}),r}throw s.kind==="Param"?h("E0320",`cannot access a field on the type parameter \`${s.name}\``,e.field.pos,t.length,"a generic function body cannot use fields of a type parameter"):h("E0320",`cannot access field \`${t}\` on a value of type \`${x(s)}\``,e.field.pos,t.length,"field access works on structs only")}checkVariant(e){let n=e.enumName,s=this.typeNames.get(n);if(s===void 0)throw h("E0321",`cannot find enum \`${n}\``,e.enumPos,n.length,`declare it with \`enum ${n} { ... }\``);if(s==="struct")throw h("E0321",`\`${n}\` is a struct, not an enum`,e.enumPos,n.length,`create a value with \`${n} { ... }\``);let r=this.enums.get(n).variants.find(i=>i.name===e.variant.name);if(!r)throw h("E0321",`enum \`${n}\` has no variant \`${e.variant.name}\``,e.variant.pos,e.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(e.args.length!==r.fields.length){let i=r.fields.length;throw h("E0321",`variant \`${n}::${r.name}\` takes ${i} ${i===1?"value":"values"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,n.length,i===0?`write \`${n}::${r.name}\` without parentheses`:void 0)}for(let i=0;i<e.args.length;i++){let o=e.args[i],c=this.checkExpr(o,r.fields[i]);this.unify(r.fields[i],c,o.pos,`value ${i+1} of \`${n}::${r.name}\` has type \`${x(r.fields[i])}\``)}return Oe(n)}checkMatch(e){let n=this.checkExpr(e.scrutinee),s=k(n);if(s.kind==="Var")throw h("E0322","cannot match on a value whose type is not known yet",e.scrutinee.pos,1,"add a type annotation, or declare the return type of the function that makes the value");if(s.kind==="Param")throw h("E0322",`cannot match on the type parameter \`${s.name}\``,e.scrutinee.pos,1,"a generic function body cannot use `match` on a type parameter");if(s.kind!=="Enum")throw h("E0322",`\`match\` needs an enum value, found \`${x(s)}\``,e.scrutinee.pos,1,"match works on enum values only");let t=this.enums.get(s.name);if(e.arms.length===0)throw h("E0322","`match` needs at least one arm",e.pos,5);let r=new Set,i=ee();for(let c of e.arms)this.checkArm(c,s.name,t,r,i);let o=t.variants.filter(c=>!r.has(c.name));if(o.length>0){let c=o.map(d=>`\`${s.name}::${d.name}\``).join(", ");throw h("E0322",`\`match\` does not cover ${c}`,e.pos,5,`add ${o.length===1?"an arm":"arms"} for ${c}`)}return i}checkArm(e,n,s,t,r){let i=e.pattern;if(i.enumName.name!==n)throw this.typeNames.get(i.enumName.name)===void 0?h("E0322",`cannot find enum \`${i.enumName.name}\``,i.enumName.pos,i.enumName.name.length):h("E0322",`pattern \`${i.enumName.name}::${i.variant.name}\` does not match an enum of type \`${n}\``,i.pos,i.enumName.name.length,`use \`${n}::...\` here`);let o=s.variants.find(d=>d.name===i.variant.name);if(!o)throw h("E0322",`enum \`${n}\` has no variant \`${i.variant.name}\``,i.variant.pos,i.variant.name.length,`variants of \`${n}\`: ${this.variantNames(n)}`);if(t.has(o.name))throw h("E0322",`variant \`${n}::${o.name}\` is already covered by an earlier arm`,i.pos,n.length);if(t.add(o.name),i.bindings.length!==o.fields.length){let d=o.fields.length;throw h("E0322",`pattern \`${n}::${o.name}\` needs ${d} ${d===1?"binding":"bindings"}, but ${i.bindings.length} ${i.bindings.length===1?"was":"were"} given`,i.pos,n.length,d===0?`write \`${n}::${o.name}\` without parentheses`:`write \`${n}::${o.name}(${o.fields.map((m,S)=>`x${S+1}`).join(", ")})\``)}this.scopes.push(new Map);for(let d=0;d<i.bindings.length;d++){let m=i.bindings[d];if(this.checkNoBuiltinName(m.name,m.pos,"a binding name"),i.bindings.slice(0,d).some(S=>S.name===m.name))throw h("E0315",`binding \`${m.name}\` is given more than once`,m.pos,m.name.length,"give each binding a different name");this.bind(m.name,{type:o.fields[d],mutable:!1})}let c=this.checkExpr(e.body,k(r).kind==="Var"?void 0:r);this.scopes.pop(),this.unify(r,c,e.body.pos,"all arms of a `match` must have the same type")}checkList(e,n){let s=n?k(n):null;if(s&&s.kind==="List"){let i=s.elem,o=k(i);for(let c=0;c<e.elems.length;c++){let d=e.elems[c],m=this.checkExpr(d,o.kind==="Var"||o.kind==="IntLit"?i:o);o=this.unify(i,m,d.pos,"all list elements must have the same type")}return ne(o)}if(e.elems.length===0)throw h("E0323","cannot infer the type of an empty list",e.pos,2,"add a type annotation, for example `let xs: List<Int> = []`");let t=e.elems[0],r=this.checkExpr(t);for(let i=1;i<e.elems.length;i++){let o=e.elems[i],c=this.checkExpr(o);r=this.unify(r,c,o.pos,"all list elements must have the same type")}return ne(r)}checkIndex(e){let n=this.checkExpr(e.base),s=this.checkExpr(e.index,Q);this.unify(Q,s,e.index.pos,`a list index must be \`Int\`, found \`${x(s)}\``);let t=k(n);if(t.kind==="List")return t.elem;if(t.kind==="Var"){let r=ee();return this.constraints.push({kind:"indexRead",base:n,result:r,pos:e.index.pos}),r}throw t.kind==="Param"?h("E0323",`cannot index into a value of the type parameter \`${t.name}\``,e.base.pos,1,"indexing works on `List` values only"):h("E0323",`only a \`List\` can be indexed, found \`${x(t)}\``,e.base.pos,1,"indexing works on `List` values only")}expectArgs(e,n){if(e.args.length!==n)throw h("E0303",e.args.length===0?`\`${e.callee}\` needs ${n} ${n===1?"argument":"arguments"}, but none was given`:`\`${e.callee}\` takes ${n} ${n===1?"argument":"arguments"}, but ${e.args.length} were given`,e.pos,e.callee.length)}checkCall(e){if(ge.has(e.callee))return this.checkBuiltin(e);let n=ot(e.callee);if(n!==null){let t=te[n],r=`web::${n}`;if(e.args.length!==t.params.length){let i=t.params.length;throw h("E0303",`\`${r}\` takes ${i} ${i===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,r.length,`the signature is \`${r}(${t.params.join(", ")}) -> ${t.ret}\``)}for(let i=0;i<e.args.length;i++){let o=e.args[i],c=t.params[i],d=c==="Node"?me:c==="String"?Z:q,m=this.checkExpr(o,d);this.unify(d,m,o.pos,`argument ${i+1} of \`${r}\` has type \`${c}\``)}return this.webCalls.set(e,n),t.ret==="Node"?me:t.ret==="String"?Z:q}let s=this.lookupFn(e.callee)??this.signatures.get(e.callee);if(!s){this.reportCapture(e.callee,e.calleePos);let t=this.lookup(e.callee);throw t?h("E0304",`\`${e.callee}\` is not a function`,e.calleePos,e.callee.length,`only named functions can be called; \`${e.callee}\` is a variable of type \`${x(t.type)}\``):h("E0302",`cannot find function \`${e.callee}\``,e.calleePos,e.callee.length,`declare it with \`fn ${e.callee}(...) { ... }\``)}if(this.callTargets.set(e,s),e.args.length!==s.params.length){let t=s.params.length,r=`${s.name}${s.typeParams.length?`<${s.typeParams.join(", ")}>`:""}(${s.params.map(x).join(", ")})`;throw h("E0303",`function \`${s.name}\` takes ${t} ${t===1?"argument":"arguments"}, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.pos,e.callee.length,`the signature is \`${r}\``)}if(s.typeParams.length>0){let t=new Map;for(let i of s.typeParams)t.set(i,ee());for(let i=0;i<e.args.length;i++){let o=e.args[i],c=X(s.params[i],t),d=this.checkExpr(o,c);this.unify(c,d,o.pos,`argument ${i+1} of \`${s.name}\` has type \`${x(c)}\``)}for(let i of s.typeParams){let o=t.get(i);if(k(o).kind==="Var")throw h("E0323",`cannot infer type parameter \`${i}\` of \`${s.name}\``,e.calleePos,e.callee.length,`use \`${i}\` in a parameter type so it can be inferred from the arguments`)}let r=ee();return this.constraints.push({kind:"callReturn",result:r,sig:s,map:t,pos:e.pos}),r}for(let t=0;t<e.args.length;t++){let r=e.args[t],i=s.params[t],o=this.checkExpr(r,i);this.unify(i,o,r.pos,`argument ${t+1} of \`${s.name}\` has type \`${x(i)}\``)}return this.inferTensorCall(e,s.returnType),s.returnType}checkBuiltin(e){let n=e.callee;if(n==="print"){this.expectArgs(e,1);let o=e.args[0],c=this.checkExpr(o);return this.constraints.push({kind:"print",arg:c,pos:o.pos}),q}if(n==="len"||n==="str"||n==="to_string"||n==="int"||n==="float"){this.expectArgs(e,1);let o=e.args[0],c=this.checkExpr(o),d=n==="to_string"?"str":n;return this.constraints.push({kind:d,arg:c,pos:o.pos}),n==="len"||n==="int"?Q:n==="float"?D:Z}if(n==="assert"){if(e.args.length<1||e.args.length>2)throw h("E0303",`\`assert\` takes 1 or 2 arguments, but ${e.args.length} ${e.args.length===1?"was":"were"} given`,e.calleePos,n.length,'write `assert(condition)` or `assert(condition, "message")`');let o=e.args[0],c=this.checkExpr(o,O);if(this.unify(O,c,o.pos,`\`assert\` needs a \`Bool\`, found \`${x(c)}\``),e.args.length===2){let d=e.args[1],m=this.checkExpr(d,Z);this.unify(Z,m,d.pos,`the \`assert\` message needs a \`String\`, found \`${x(m)}\``)}return q}this.expectArgs(e,2);let s=e.args[0],t=e.args[1],r=this.checkExpr(s),i=k(r);if(i.kind==="List"){let o=this.checkExpr(t,i.elem);return this.unify(i.elem,o,t.pos,`the list contains \`${x(i.elem)}\``),q}if(i.kind==="Var"){let o=this.checkExpr(t);return this.constraints.push({kind:"push",list:r,value:o,pos:s.pos}),q}throw i.kind==="Param"?h("E0324",`\`push\` needs a \`List\` as its first argument, found the type parameter \`${i.name}\``,s.pos,1,"a generic function body can only push to a value typed `List<T>`"):h("E0324",`\`push\` needs a \`List\` as its first argument, found \`${x(i)}\``,s.pos,1,"call it as `push(list, value)`")}staticShapeOf(e){return this.tensorShapes.get(e)??null}staticShapeList(e){if(e.kind==="list"){let n=[];for(let s of e.elems){if(s.kind!=="int")return null;n.push(Number(s.value))}return n}if(e.kind==="ident"){let n=this.lookup(e.name);if(n&&n.intList)return n.intList}return null}validateStaticShape(e,n,s){for(let t of e)if(t<=0)throw h("E0325",`tensor \`${n}\` shape mismatch: ${R(e)} has a non-positive dimension`,s,n.length,"tensor shapes must have positive dimensions")}inferTensorCall(e,n){let s=e.callee;if(!s.startsWith(le))return;let t=s.slice(le.length),r=e.args;if((t==="zeros"||t==="ones"||t==="filled")&&r.length===1){let i=this.staticShapeList(r[0]);i&&(this.validateStaticShape(i,t,r[0].pos),this.tensorShapes.set(e,i));return}if(t==="variable"&&r.length===3){let i=this.staticShapeList(r[1]);i&&(this.validateStaticShape(i,t,r[1].pos),this.checkStaticElementCount(t,r[0],i,r[0].pos),this.tensorShapes.set(e,i));return}if(t==="from_list"&&r.length===2){let i=this.staticShapeList(r[1]);i&&(this.validateStaticShape(i,t,r[1].pos),this.checkStaticElementCount(t,r[0],i,r[0].pos),this.tensorShapes.set(e,i));return}if((t==="add"||t==="sub"||t==="mul"||t==="div")&&r.length===2){let i=this.staticShapeOf(r[0]),o=this.staticShapeOf(r[1]);if(i&&o&&!pt(i,o))throw h("E0325",`tensor \`${t}\` shape mismatch: ${R(i)} and ${R(o)}`,e.pos,e.callee.length,"both sides must have the same shape; use reshape or transpose to change a shape");i?this.tensorShapes.set(e,i):o&&this.tensorShapes.set(e,o);return}if(t==="scale"&&r.length===2){let i=this.staticShapeOf(r[0]);i&&this.tensorShapes.set(e,i);return}if(t==="matmul"&&r.length===2){let i=this.staticShapeOf(r[0]),o=this.staticShapeOf(r[1]);if(i&&o){if(i.length!==2||o.length!==2)throw h("E0325",`tensor \`matmul\` shape mismatch: ${R(i)} and ${R(o)} (both must be rank 2)`,e.pos,e.callee.length,"matmul needs two rank 2 matrices");if(i[1]!==o[0])throw h("E0325",`tensor \`matmul\` shape mismatch: ${R(i)} and ${R(o)} (inner dimensions ${i[1]} and ${o[0]} differ)`,e.pos,e.callee.length,"the columns of the left matrix must equal the rows of the right matrix");this.tensorShapes.set(e,[i[0],o[1]])}return}if(t==="transpose"&&r.length===1){let i=this.staticShapeOf(r[0]);if(i){if(i.length!==2)throw h("E0325",`tensor \`transpose\` shape mismatch: ${R(i)} is rank ${i.length}, needs rank 2`,e.pos,e.callee.length,"transpose works on rank 2 matrices");this.tensorShapes.set(e,[i[1],i[0]])}return}if(t==="reshape"&&r.length===2){let i=this.staticShapeOf(r[0]),o=this.staticShapeList(r[1]);if(o&&this.validateStaticShape(o,t,r[1].pos),i&&o){let c=Re(i),d=Re(o);if(c!==d)throw h("E0325",`tensor \`reshape\` shape mismatch: cannot reshape ${R(i)} (${c} elements) to ${R(o)} (${d} elements)`,e.pos,e.callee.length,"reshape needs the same number of elements")}o&&this.tensorShapes.set(e,o);return}if((t==="relu"||t==="sigmoid"||t==="tanh")&&r.length===1){let i=this.staticShapeOf(r[0]);i&&this.tensorShapes.set(e,i);return}if(t==="augment"&&r.length===1){let i=this.staticShapeOf(r[0]);if(i){if(i.length!==2)throw h("E0325",`tensor \`augment\` shape mismatch: ${R(i)} is rank ${i.length}, needs rank 2`,e.pos,e.callee.length,"augment adds a bias column to a rank 2 matrix");this.tensorShapes.set(e,[i[0],i[1]+1])}return}if((t==="sum"||t==="mean")&&r.length===1){this.staticShapeOf(r[0])&&this.tensorShapes.set(e,[]);return}}checkStaticElementCount(e,n,s,t){if(n.kind!=="list")return;let r=Re(s);if(n.elems.length!==r)throw h("E0325",`tensor \`${e}\` shape mismatch: list has ${n.elems.length} elements and shape ${R(s)} needs ${r}`,t,e.length,"the list length must equal the product of the shape dimensions")}checkBinary(e,n){let s=e.op,t=n!==void 0&&k(n).kind==="Float";if(s==="&&"||s==="||"){let c=this.checkExpr(e.left,O);this.unify(O,c,e.left.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${x(c)}\` on the left`);let d=this.checkExpr(e.right,O);return this.unify(O,d,e.right.pos,`\`${s}\` needs \`Bool\` on both sides, found \`${x(d)}\` on the right`),O}if(s==="+"||s==="-"||s==="*"||s==="/"||s==="%"){let c=this.checkExpr(e.left,t?D:void 0),d=this.checkExpr(e.right,t?D:void 0),m=lt(c),S=lt(d);if(m||S){if(s==="%")throw h("E0307","`%` is not defined for `Tensor`",e.opPos,1,"tensor operators are `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar");if(m&&S){let g=s==="+"?"add":s==="-"?"sub":s==="*"?"mul":"div",E=this.staticShapeOf(e.left),L=this.staticShapeOf(e.right);if(E&&L&&!pt(E,L))throw h("E0325",`tensor \`${g}\` shape mismatch: ${R(E)} and ${R(L)}`,e.opPos,s.length,"both sides must have the same shape; use reshape or transpose to change a shape");let U=this.unify(c,d,e.right.pos,"both sides must be the same Tensor type");return this.tensorBinary.set(e,g),E?this.tensorShapes.set(e,E):L&&this.tensorShapes.set(e,L),U}if(s==="*"){if(m){let E=k(d);if(E.kind==="Float"||E.kind==="IntLit"){E.kind==="IntLit"&&this.unify(D,d,e.right.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale");let L=this.staticShapeOf(e.left);return L&&this.tensorShapes.set(e,L),c}throw h("E0307",`\`*\` between a Tensor and \`${x(d)}\` is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `t * 2.0`")}let g=k(c);if(g.kind==="Float"||g.kind==="IntLit"){g.kind==="IntLit"&&this.unify(D,c,e.left.pos,"the scalar must be a Float"),this.tensorBinary.set(e,"scale_rev");let E=this.staticShapeOf(e.right);return E&&this.tensorShapes.set(e,E),d}throw h("E0307",`\`*\` between \`${x(c)}\` and a Tensor is not defined`,e.opPos,1,"multiply a Tensor by a Float scalar, for example `2.0 * t`")}let v=m?"left":"right";throw h("E0307",`\`${s}\` is not defined between a Tensor and \`${x(m?d:c)}\` on the ${v}`,e.opPos,s.length,"use `+`, `-`, `*`, `/` on two Tensors, or `*` with a Float scalar")}t&&(this.unify(D,c,e.left.pos),this.unify(D,d,e.right.pos));let N=this.unify(c,d,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${x(c)}\` and the right side is \`${x(d)}\``),y=k(N);if(y.kind==="Param")throw h("E0307",`\`${s}\` is not available for the type parameter \`${y.name}\``,e.opPos,s.length,"a generic function body cannot use operators on a type parameter");return this.constraints.push({kind:"binary",op:s,operand:N,pos:e.opPos}),s==="%"?Q:N}let r=this.checkExpr(e.left),i=this.checkExpr(e.right,r),o=this.unify(r,i,e.right.pos,`both sides of \`${s}\` must have the same type; the left side is \`${x(r)}\` and the right side is \`${x(i)}\``);return this.constraints.push({kind:"binary",op:s,operand:o,pos:e.opPos}),O}checkConstraint(e){switch(e.kind){case"binary":{let n=k(e.operand);if(n.kind==="Error")return;let s=x(n),t=e.op;if(n.kind==="Param")throw h("E0307",`\`${t}\` is not available for the type parameter \`${n.name}\``,e.pos,t.length,"a generic function body cannot use operators on a type parameter");if(t==="+"||t==="-"||t==="*"||t==="/"){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||t==="+"&&n.kind==="String")return;let r=t==="+"?"`+` works on two Int values, two Float values or two String values; Int and Float do not mix":`\`${t}\` works on two Int values or two Float values`;throw h("E0307",`\`${t}\` is not defined for \`${s}\``,e.pos,t.length,r)}if(t==="%"){if(n.kind==="Int"||n.kind==="IntLit")return;throw h("E0307",`\`%\` is only defined for \`Int\`, found \`${s}\``,e.pos,1,"use `/` for Float, or convert the values to Int first")}if(t==="<"||t==="<="||t===">"||t===">="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit")return;throw h("E0307",`\`${t}\` works on \`Int\` or \`Float\`, found \`${s}\``,e.pos,t.length,"compare numbers of the same type")}if(t==="=="||t==="!="){if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;throw h("E0307",`\`${t}\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${s}\``,e.pos,t.length,"to compare structs or enums, compare their fields with `match` or field access")}return}case"neg":{let n=k(e.operand);if(n.kind==="Param")throw h("E0307",`unary \`-\` is not available for the type parameter \`${n.name}\``,e.pos,1,"a generic function body cannot use operators on a type parameter");if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Var"||n.kind==="Error")return;throw h("E0307",`unary \`-\` is not defined for \`${x(n)}\``,e.pos,1,"unary `-` works on Int and Float")}case"print":{let n=k(e.arg);if(n.kind==="Var"||n.kind==="Error"||n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String")return;let s=n.kind==="Param"?`the type parameter \`${n.name}\``:`\`${x(n)}\``;throw h("E0301",`\`print\` cannot print a value of type ${s}`,e.pos,void 0,"`print` accepts Int, Float, Bool and String")}case"len":{let n=k(e.arg);if(n.kind==="String"||n.kind==="List"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?h("E0324",`\`len\` needs a \`String\` or a \`List\`, found the type parameter \`${n.name}\``,e.pos,3,"a generic function body can use `len` on `String` and on `List<T>`"):h("E0324",`\`len\` needs a \`String\` or a \`List\`, found \`${x(n)}\``,e.pos,3)}case"str":{let n=k(e.arg);if(n.kind==="Int"||n.kind==="Float"||n.kind==="IntLit"||n.kind==="Bool"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?h("E0324",`\`str\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `str` on a type parameter"):h("E0324",`\`str\` works on \`Int\`, \`Float\`, \`Bool\` and \`String\`, found \`${x(n)}\``,e.pos,3)}case"int":{let n=k(e.arg);if(n.kind==="Float"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?h("E0324",`\`int\` cannot convert the type parameter \`${n.name}\``,e.pos,3,"a generic function body cannot use `int` on a type parameter"):h("E0324",`\`int\` takes a \`Float\` or a \`String\`, found \`${x(n)}\``,e.pos,3,"convert an Int with `float(x)` instead")}case"float":{let n=k(e.arg);if(n.kind==="Int"||n.kind==="IntLit"||n.kind==="String"||n.kind==="Var"||n.kind==="Error")return;throw n.kind==="Param"?h("E0324",`\`float\` cannot convert the type parameter \`${n.name}\``,e.pos,5,"a generic function body cannot use `float` on a type parameter"):h("E0324",`\`float\` takes an \`Int\` or a \`String\`, found \`${x(n)}\``,e.pos,5,"convert a Float with `int(x)` instead")}case"push":{let n=k(e.list);if(n.kind==="List"){this.unify(n.elem,e.value,e.pos,`the list contains \`${x(n.elem)}\``);return}if(n.kind==="Var"||n.kind==="Error")return;throw h("E0324",`\`push\` needs a \`List\` as its first argument, found \`${x(n)}\``,e.pos,1)}case"varUnit":{if(k(e.type).kind==="Unit")throw h("E0301",`variable \`${e.name}\` cannot have type \`Unit\``,e.pos,e.name.length,'Unit means "no value"; remove the binding or use the expression directly');return}case"returnPath":{let n=k(e.sig.returnType);if(n.kind!=="Unit"&&n.kind!=="Error"&&!_e(e.sig.decl.body))throw h("E0312",`function \`${e.sig.name}\` can finish without returning a value of type \`${x(e.sig.returnType)}\``,e.sig.decl.name.pos,e.sig.name.length,"add a `return` on every path, or change the return type to `Unit`");return}case"fieldRead":{let n=k(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw h("E0320",`cannot access field \`${e.field}\` on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw h("E0320",`cannot access field \`${e.field}\` on a value of type \`${x(n)}\``,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw h("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos);return}case"fieldAssign":{let n=k(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw h("E0320",`cannot assign to a field on the type parameter \`${n.name}\``,e.pos,e.field.length,"a generic function body cannot use fields of a type parameter");if(n.kind!=="Struct")throw h("E0320",`cannot assign to a field: \`${x(n)}\` is not a struct`,e.pos,e.field.length,"field access works on structs only");let s=this.lookupField(n.name,e.field);if(s===null)throw h("E0320",`struct \`${n.name}\` has no field \`${e.field}\``,e.pos,e.field.length,`fields of \`${n.name}\`: ${this.fieldNames(n.name)}`);this.unify(e.result,s,e.pos),this.unify(s,e.value,e.pos,`field \`${e.field}\` has type \`${x(s)}\``);return}case"indexRead":{let n=k(e.base);if(n.kind==="Error"||n.kind==="Var")return;if(n.kind==="Param")throw h("E0323",`cannot index into a value of the type parameter \`${n.name}\``,e.pos,1,"indexing works on `List` values only");if(n.kind!=="List")throw h("E0323",`only a \`List\` can be indexed, found \`${x(n)}\``,e.pos,1,"indexing works on `List` values only");this.unify(e.result,n.elem,e.pos);return}case"callReturn":{let n=X(e.sig.returnType,e.map);this.unify(e.result,n,e.pos);return}}}checkMain(){let e=this.signatures.get("main");if(!e){let t=this.program.items[0];throw h("E0317","this program has no `main` function",{file:t?.pos.file??"<input>",line:1,col:1,offset:0},1,"add `fn main() { ... }` as the entry point")}if(e.typeParams.length>0)throw h("E0317","`main` cannot have type parameters",e.decl.name.pos,4,"write `fn main() { ... }`");if(e.params.length!==0)throw h("E0317","`main` must not take parameters",e.decl.name.pos,4,"write `fn main() { ... }`");let n=k(e.returnType);n.kind==="Var"&&(n.instance=q);let s=k(e.returnType);if(s.kind!=="Unit"&&s.kind!=="Int")throw h("E0317",`\`main\` must return \`Unit\` or \`Int\`, found \`${x(e.returnType)}\``,e.decl.name.pos,4,"remove the return type, or use `-> Int` for an exit code")}};function _e(a){for(let e of a.stmts)if(ct(e))return!0;return!1}function ct(a){return a.kind==="return"?!0:a.kind==="if"&&a.else?"stmts"in a.else?_e(a.then)&&_e(a.else):_e(a.then)&&ct(a.else):!1}function lt(a){let e=k(a);return e.kind==="Struct"&&Qe(e.name)}function pt(a,e){if(a.length!==e.length)return!1;for(let n=0;n<a.length;n++)if(a[n]!==e[n])return!1;return!0}function R(a){return"["+a.join(", ")+"]"}function Re(a){let e=1;for(let n of a)e*=n;return e}function dt(a){return a.startsWith("List<")}function J(a){return!a.startsWith("List<")||!a.endsWith(">")?null:a.slice(5,-1)}function _(a){switch(a.kind){case"int":return"Int";case"float":return"Float";case"bool":return"Bool";case"string":return"String";case"var":return a.type;case"call":return a.type;case"print":return"Unit";case"unary":case"binary":case"struct_lit":case"field":case"variant":case"match":case"list":case"index":case"if_expr":case"builtin":case"web":return a.type;case"push":return"Unit"}}var f=127,F=126,ye=124,H=16,G=8,jt={Int:{name:"print_i64",params:[F],results:[]},Float:{name:"print_f64",params:[ye],results:[]},Bool:{name:"print_bool",params:[f],results:[]},String:{name:"print_str",params:[f],results:[]}},P=class{constructor(){b(this,"bytes",[])}byte(e){this.bytes.push(e&255)}raw(e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let t=Number(s&0x7fn);s>>=7n;let r=(t&64)!==0,i=s===0n&&!r||s===-1n&&r;if(this.byte(i?t:t|128),i)break}}f64(e){let n=new ArrayBuffer(8);new DataView(n).setFloat64(0,e,!0);let s=new Uint8Array(n);for(let t of s)this.byte(t)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}loadF64(e=0){this.byte(43),this.uleb(3),this.uleb(e)}storeF64(e=0){this.byte(57),this.uleb(3),this.uleb(e)}str(e){let n=new TextEncoder().encode(e);this.uleb(n.length);for(let s of n)this.byte(s)}vec(e){this.uleb(e.length);for(let n of e)this.raw(n)}},B=class{constructor(){b(this,"b",[])}byte(e){this.b.push(e&255)}op(...e){for(let n of e)this.byte(n)}uleb(e){let n=e;do{let s=n%128;n=Math.floor(n/128),n>0&&(s|=128),this.byte(s)}while(n>0)}sleb(e,n){let s=BigInt.asIntN(n,e);for(;;){let t=Number(s&0x7fn);s>>=7n;let r=(t&64)!==0,i=s===0n&&!r||s===-1n&&r;if(this.byte(i?t:t|128),i)break}}i32(e){this.byte(65),this.sleb(BigInt(e),32)}i64(e){this.byte(66),this.sleb(e,64)}lget(e){this.byte(32),this.uleb(e)}lset(e){this.byte(33),this.uleb(e)}gget(e){this.byte(35),this.uleb(e)}gset(e){this.byte(36),this.uleb(e)}call(e){this.byte(16),this.uleb(e)}br(e){this.byte(12),this.uleb(e)}brIf(e){this.byte(13),this.uleb(e)}load32(e=0){this.byte(40),this.uleb(2),this.uleb(e)}load64(e=0){this.byte(41),this.uleb(3),this.uleb(e)}store32(e=0){this.byte(54),this.uleb(2),this.uleb(e)}store64(e=0){this.byte(55),this.uleb(3),this.uleb(e)}load8u(e=0){this.byte(45),this.uleb(0),this.uleb(e)}store8(e=0){this.byte(58),this.uleb(0),this.uleb(e)}blockVoid(){this.op(2,64)}loopVoid(){this.op(3,64)}ifVoid(){this.op(4,64)}ifResult(e){this.op(4,e)}elseOp(){this.byte(5)}end(){this.byte(11)}},Se=["alloc","free_raw","retain","drop_string","memcpy","concat","eq","from_i64","from_bool","list_new","list_push","list_len","list_at"];function C(a,e){let n=[],s=0;for(;s<a.length;){let i=a[s],o=1;for(;s+o<a.length&&a[s+o]===i;)o++;let c=new P;c.uleb(o),c.byte(i),n.push(c.bytes),s+=o}let t=new P;t.vec(n),t.raw(e.b),t.byte(11);let r=new P;return r.uleb(t.bytes.length),r.raw(t.bytes),r.bytes}function Dt(a,e,n){let s=[];{let t=new B;t.lget(0),t.i32(H+7),t.op(106),t.i32(-8),t.op(113),t.lset(1),t.i32(0),t.lset(7),t.i32(0),t.lset(8),t.i32(0),t.lset(3),t.gget(1),t.lset(2),t.blockVoid(),t.loopVoid(),t.lget(2),t.op(69),t.brIf(1),t.lget(2),t.load32(4),t.lget(1),t.op(79),t.ifVoid(),t.lget(7),t.op(69),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.elseOp(),t.lget(2),t.load32(4),t.lget(7),t.load32(4),t.op(73),t.ifVoid(),t.lget(2),t.lset(7),t.lget(3),t.lset(8),t.end(),t.end(),t.end(),t.lget(2),t.lset(3),t.lget(2),t.load32(12),t.lset(2),t.br(0),t.end(),t.end(),t.lget(7),t.op(69),t.ifVoid(),t.gget(0),t.lset(4),t.lget(4),t.lget(1),t.op(106),t.gset(0),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(75),t.ifVoid(),t.gget(0),t.op(63,0),t.i32(16),t.op(116),t.op(107),t.i32(65535),t.op(106),t.i32(16),t.op(118),t.op(64,0),t.op(26),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.lget(1),t.store32(4),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(H),t.op(106),t.op(15),t.end(),t.lget(7),t.lset(4),t.lget(7),t.lset(2),t.lget(8),t.lset(3),t.lget(3),t.op(69),t.ifVoid(),t.lget(2),t.load32(12),t.gset(1),t.elseOp(),t.lget(3),t.lget(2),t.load32(12),t.store32(12),t.end(),t.lget(2),t.load32(4),t.lget(1),t.op(107),t.lset(5),t.lget(5),t.i32(32),t.op(79),t.ifVoid(),t.lget(2),t.lget(1),t.store32(4),t.lget(2),t.lget(1),t.op(106),t.lset(6),t.lget(6),t.lget(5),t.store32(4),t.lget(6),t.gget(1),t.store32(12),t.lget(6),t.gset(1),t.end(),t.lget(4),t.i32(1),t.store32(0),t.lget(4),t.i32(0),t.store32(8),t.lget(4),t.i32(H),t.op(106),s.push(C([f,f,f,f,f,f,f,f],t))}{let t=new B;t.lget(0),t.i32(H),t.op(107),t.lset(1),t.lget(1),t.gget(1),t.store32(12),t.lget(1),t.gset(1),s.push(C([f],t))}{let t=new B;t.lget(0),t.op(69),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(0),t.i32(H),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.lget(0),t.op(15),t.end(),t.lget(0),t.i32(H),t.op(107),t.lget(1),t.i32(1),t.op(106),t.store32(0),t.lget(0),s.push(C([f],t))}{let t=new B;t.lget(0),t.op(69),t.ifVoid(),t.op(15),t.end(),t.lget(0),t.i32(H),t.op(107),t.load32(0),t.lset(1),t.lget(1),t.i32(0),t.op(72),t.ifVoid(),t.op(15),t.end(),t.lget(1),t.i32(1),t.op(107),t.lset(1),t.lget(0),t.i32(H),t.op(107),t.lget(1),t.store32(0),t.lget(1),t.op(69),t.ifVoid(),t.lget(0),t.call(a.free_raw),t.end(),s.push(C([f,f],t))}{let t=new B;t.i32(0),t.lset(3),t.blockVoid(),t.loopVoid(),t.lget(3),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(3),t.op(106),t.lget(1),t.lget(3),t.op(106),t.load8u(0),t.store8(0),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),s.push(C([f],t))}{let t=new B;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(a.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(4),t.i32(4),t.op(106),t.lget(0),t.i32(4),t.op(106),t.lget(2),t.call(a.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(2),t.op(106),t.lget(1),t.i32(4),t.op(106),t.lget(3),t.call(a.memcpy),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),s.push(C([f,f,f,f],t))}{let t=new B;t.lget(0),t.load32(0),t.lset(2),t.lget(1),t.load32(0),t.lset(3),t.lget(2),t.lget(3),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.i32(0),t.lset(4),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(2),t.op(79),t.brIf(1),t.lget(0),t.lget(4),t.op(106),t.load8u(4),t.lget(1),t.lget(4),t.op(106),t.load8u(4),t.op(71),t.ifVoid(),t.i32(0),t.op(15),t.end(),t.lget(4),t.i32(1),t.op(106),t.lset(4),t.br(0),t.end(),t.end(),t.i32(1),s.push(C([f,f,f],t))}{let t=new B;t.lget(0),t.i64(0n),t.op(83),t.lset(1),t.lget(1),t.ifResult(F),t.i64(0n),t.lget(0),t.op(125),t.op(5),t.lget(0),t.end(),t.lset(2),t.i32(1),t.lset(3),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(7),t.i64(10n),t.op(90),t.op(69),t.brIf(1),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(3),t.i32(1),t.op(106),t.lset(3),t.br(0),t.end(),t.end(),t.lget(3),t.lget(1),t.op(106),t.lset(5),t.lget(5),t.i32(5),t.op(106),t.call(a.alloc),t.lset(4),t.lget(4),t.lget(5),t.store32(0),t.lget(5),t.i32(3),t.op(106),t.lset(6),t.lget(2),t.lset(7),t.blockVoid(),t.loopVoid(),t.lget(4),t.lget(6),t.op(106),t.lget(7),t.i64(10n),t.op(130),t.op(167),t.i32(48),t.op(106),t.store8(0),t.lget(7),t.i64(10n),t.op(128),t.lset(7),t.lget(6),t.i32(1),t.op(107),t.lset(6),t.lget(7),t.op(80),t.op(69),t.brIf(0),t.end(),t.end(),t.lget(1),t.ifVoid(),t.lget(4),t.i32(4),t.op(106),t.i32(45),t.store8(0),t.end(),t.lget(4),t.i32(4),t.op(106),t.lget(5),t.op(106),t.i32(0),t.store8(0),t.lget(4),s.push(C([f,F,f,f,f,f,F],t))}{let t=new B;t.lget(0),t.ifResult(f),t.i32(e),t.op(5),t.i32(n),t.end(),s.push(C([],t))}{let t=new B;t.i32(24),t.call(a.alloc),t.lset(0),t.lget(0),t.i64(0n),t.store64(0),t.lget(0),t.i64(0n),t.store64(8),t.lget(0),t.i32(0),t.store32(16),t.lget(0),s.push(C([f],t))}{let t=new B;t.lget(0),t.load64(0),t.lset(2),t.lget(0),t.load64(8),t.lset(3),t.lget(2),t.lget(3),t.op(81),t.ifVoid(),t.lget(3),t.i64(0n),t.op(81),t.ifResult(F),t.i64(4n),t.elseOp(),t.lget(3),t.i64(2n),t.op(126),t.end(),t.lset(4),t.lget(4),t.i64(8n),t.op(126),t.op(167),t.call(a.alloc),t.lset(5),t.lget(2),t.i64(0n),t.op(85),t.ifVoid(),t.lget(5),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.call(a.memcpy),t.end(),t.lget(0),t.load32(16),t.op(69),t.op(69),t.ifVoid(),t.lget(0),t.load32(16),t.call(a.free_raw),t.end(),t.lget(0),t.lget(5),t.store32(16),t.lget(0),t.lget(4),t.store64(8),t.end(),t.lget(0),t.load32(16),t.lget(2),t.i64(8n),t.op(126),t.op(167),t.op(106),t.lget(1),t.store64(0),t.lget(0),t.lget(2),t.i64(1n),t.op(124),t.store64(0),s.push(C([F,F,F,f],t))}{let t=new B;t.lget(0),t.load64(0),s.push(C([],t))}{let t=new B;t.lget(1),t.i64(0n),t.op(83),t.ifVoid(),t.op(0),t.end(),t.lget(1),t.lget(0),t.load64(0),t.op(89),t.ifVoid(),t.op(0),t.end(),t.lget(0),t.load32(16),t.lget(1),t.i64(8n),t.op(126),t.op(167),t.op(106),s.push(C([],t))}return s}function se(a,e){return e.structs.some(n=>n.name===a)}function re(a,e){return e.enums.some(n=>n.name===a)}function pe(a,e){return a==="String"||a.startsWith("List<")||se(a,e)||re(a,e)}function Le(a,e){switch(a){case"Int":return F;case"Float":return ye;case"Bool":return f;case"String":return f;case"Unit":return null;default:return pe(a,e)?f:null}}function he(a,e){return a.structs.find(n=>n.name===e)??null}function $e(a,e){return a.enums.find(n=>n.name===e)??null}function ft(a,e){let n=he(a,e);if(!n)throw new Error(`internal error: unknown struct ${e}`);return Math.max(G,n.fields.length*G)}function xe(a,e,n){let s=he(a,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let t=s.fields.findIndex(r=>r.name===n);if(t<0)throw new Error(`internal error: unknown field ${e}.${n}`);return t*G}function At(a,e,n){let s=he(a,e);if(!s)throw new Error(`internal error: unknown struct ${e}`);let t=s.fields.find(r=>r.name===n);if(!t)throw new Error(`internal error: unknown field ${e}.${n}`);return t.type}function mt(a,e){let n=$e(a,e);if(!n)throw new Error(`internal error: unknown enum ${e}`);let s=Math.max(0,...n.variants.map(t=>t.fields.length));return G*(1+s)}function gt(a,e){if(a==="Int"||a==="Float"||a==="Bool"||a==="Unit"||a==="String")return null;if(a.startsWith("List<")){let n=J(a);return n===null?`the Wasm back end does not support the type \`${a}\``:gt(n,e)}return se(a,e)||re(a,e)?null:`the Wasm back end does not support \`${a}\``}function Wt(a){let e=(r,i)=>{throw h("E0401",i,r,1,"use only defined types; this is a compiler bug if it happens for checked code")},n=(r,i)=>{let o=gt(r,a);o&&e(i,o)},s=r=>{switch(r.kind){case"string":case"int":case"float":case"bool":return;case"var":n(r.type,r.pos);return;case"call":n(r.type,r.pos);for(let i of r.args)s(i);return;case"print":n(r.argType,r.pos),s(r.arg);return;case"unary":n(r.type,r.pos),n(r.operandType,r.pos),s(r.operand);return;case"binary":n(r.type,r.pos),n(r.operandType,r.pos),s(r.left),s(r.right);return;case"builtin":n(r.type,r.pos);for(let i of r.argTypes)n(i,r.pos);for(let i of r.args)s(i);return;case"struct_lit":n(r.type,r.pos);for(let i of r.fields)n(i.type,r.pos),s(i.value);return;case"field":n(r.type,r.pos),s(r.base);return;case"variant":n(r.type,r.pos);for(let i of r.args)s(i);return;case"match":n(r.scrutineeType,r.pos),n(r.type,r.pos),s(r.scrutinee);for(let i of r.arms){for(let o of i.bindings)n(o.type,r.pos);s(i.body)}return;case"list":n(r.type,r.pos),n(r.elemType,r.pos);for(let i of r.elems)s(i);return;case"index":n(r.baseType,r.pos),n(r.elemType,r.pos),n(r.type,r.pos),s(r.base),s(r.index);return;case"if_expr":n(r.type,r.pos),s(r.cond),s(r.thenExpr),s(r.elseExpr);return;case"push":n(_(r.list),r.pos),n(r.elemType,r.pos),s(r.list),s(r.value);return;case"web":n(r.type,r.pos);for(let i of r.args)s(i);return}},t=r=>{for(let i of r.stmts)switch(i.kind){case"let":n(i.type,i.pos),s(i.init);break;case"assign":n(i.type,i.pos),s(i.value);break;case"field_assign":n(i.fieldType,i.pos),s(i.target),s(i.value);break;case"if":s(i.cond),t(i.then),i.else&&t(i.else);break;case"while":s(i.cond),t(i.body);break;case"for":n(_(i.iterable),i.pos),s(i.iterable),t(i.body);break;case"return":n(i.valueType,i.pos),i.value&&s(i.value);break;case"expr":s(i.expr);break;default:break}};for(let r of a.functions){n(r.returnType,r.pos);for(let i of r.params)n(i.type,r.pos);t(r.body)}}var je=class{constructor(e,n){b(this,"fn");b(this,"w",new P);b(this,"locals",[]);b(this,"paramCount");b(this,"scopes",[]);b(this,"scopeVars",[]);b(this,"labels",[]);b(this,"ctx");b(this,"mod");this.fn=e,this.paramCount=e.params.length,this.ctx=n,this.mod=n.mod,this.scopes.push(new Map),this.scopeVars.push([]);for(let s=0;s<e.params.length;s++)this.scopes[0].set(e.params[s].name,s)}op(...e){this.w.raw(e)}ifVoid(){this.op(4,64)}end(){this.op(11)}pushScope(){this.scopes.push(new Map),this.scopeVars.push([])}popScope(){this.scopes.pop(),this.scopeVars.pop()}declareTemp(e){let n=Le(e,this.mod);if(n===null)throw new Error(`internal error: cannot make a Wasm temp of type ${e}`);let s=this.paramCount+this.locals.length;return this.locals.push(n),s}bind(e,n){let s=Le(n,this.mod);if(s===null)throw new Error(`internal error: cannot declare a Wasm local of type ${n}`);let t=this.paramCount+this.locals.length;return this.locals.push(s),this.scopes[this.scopes.length-1].set(e,t),t}bindVar(e,n){let s=this.bind(e,n);return this.scopeVars[this.scopeVars.length-1].push({idx:s,type:n}),s}lookup(e){for(let n=this.scopes.length-1;n>=0;n--){let s=this.scopes[n].get(e);if(s!==void 0)return s}throw new Error(`internal error: variable ${e} not found in Wasm back end`)}labelDepth(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels.length-1-n;throw new Error("internal error: no loop label for break or continue")}loopBoundary(e){for(let n=this.labels.length-1;n>=0;n--)if(this.labels[n].kind===e)return this.labels[n].boundary;throw new Error("internal error: no loop label for break or continue")}setLocal(e){this.op(33),this.w.uleb(e)}getLocal(e){this.op(32),this.w.uleb(e)}isHeap(e){return pe(e,this.mod)}callHelper(e){this.op(16),this.w.uleb(this.ctx.helperIndex(e))}dropTop(e){this.isHeap(e)&&(this.op(16),this.w.uleb(this.ctx.dropIndex(e)))}cloneTop(e){this.isHeap(e)&&(se(e,this.mod)||re(e,this.mod)?(this.op(16),this.w.uleb(this.ctx.cloneIndex(e))):this.callHelper("retain"))}releaseVars(e){for(let n=e.length-1;n>=0;n--){let s=e[n];this.isHeap(s.type)&&(this.getLocal(s.idx),this.dropTop(s.type))}}releaseScope(){let e=this.scopeVars[this.scopeVars.length-1];e&&this.releaseVars(e)}releaseScopesAbove(e){for(let n=this.scopeVars.length-1;n>=e;n--)this.releaseVars(this.scopeVars[n])}releaseAllScopes(){for(let e=this.scopeVars.length-1;e>=0;e--)this.releaseVars(this.scopeVars[e])}block(e){this.pushScope();for(let n of e.stmts)this.stmt(n);this.releaseScope(),this.popScope()}emitLoadAt(e){e==="Int"?this.w.load64(0):e==="Float"?this.w.loadF64(0):this.w.load32(0)}emitStoreAt(e){e==="Int"?this.w.store64(0):e==="Float"?this.w.storeF64(0):this.w.store32(0)}emitBaseStructPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=_(e.base);this.w.load32(xe(this.mod,n,e.field));return}throw new Error(`internal error: expression of kind ${e.kind} is not a struct lvalue`)}emitFieldAddress(e){this.emitBaseStructPtr(e.base);let n=_(e.base),s=xe(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106))}isBorrowableBase(e){return e.kind==="var"?!0:e.kind==="field"?this.isBorrowableBase(e.base):!1}emitBorrowedHeapPtr(e){if(e.kind==="var"){this.getLocal(this.lookup(e.name));return}if(e.kind==="field"){this.emitBaseStructPtr(e.base);let n=_(e.base),s=xe(this.mod,n,e.field);s!==0&&(this.op(65),this.w.sleb(BigInt(s),32),this.op(106)),this.w.load32(0);return}throw new Error(`internal error: expression of kind ${e.kind} is not a borrowed heap pointer`)}emitIndexAddress(e,n){this.getLocal(n),this.op(66),this.w.sleb(0n,64),this.op(83),this.ifVoid(),this.op(0),this.end(),this.getLocal(n),this.getLocal(e),this.w.load64(0),this.op(89),this.ifVoid(),this.op(0),this.end(),this.getLocal(e),this.w.load32(16),this.getLocal(n),this.op(66),this.w.sleb(8n,64),this.op(126),this.op(167),this.op(106)}stmt(e){switch(e.kind){case"let":{this.expr(e.init);let n=this.bindVar(e.name,e.type);this.setLocal(n);return}case"assign":{let n=this.lookup(e.name);if(this.isHeap(e.type)){this.expr(e.value);let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(n),this.dropTop(e.type),this.getLocal(s),this.setLocal(n)}else this.expr(e.value),this.setLocal(n);return}case"field_assign":{if(e.target.kind!=="field")throw new Error("internal error: field_assign target is not a field");this.expr(e.value);let n=this.declareTemp(e.fieldType);this.setLocal(n),this.emitFieldAddress(e.target);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=f,this.setLocal(s),this.isHeap(e.fieldType)&&(this.getLocal(s),this.w.load32(0),this.dropTop(e.fieldType)),this.getLocal(s),this.getLocal(n),this.emitStoreAt(e.fieldType);return}case"if":{this.expr(e.cond),this.op(4,64),this.labels.push({kind:"if",boundary:this.scopeVars.length}),this.block(e.then),e.else&&(this.op(5),this.block(e.else)),this.labels.pop(),this.op(11);return}case"while":{this.op(2,64);let n=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:n}),this.op(3,64),this.labels.push({kind:"loop",boundary:n}),this.expr(e.cond),this.op(69),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.block(e.body),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11);return}case"for":{this.pushScope(),this.expr(e.iterable);let n=this.bindVar(`$for_list${this.locals.length}`,_(e.iterable));this.setLocal(n);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=F,this.op(66),this.w.sleb(0n,64),this.setLocal(s),this.op(2,64);let t=this.scopeVars.length;this.labels.push({kind:"while_block",boundary:t}),this.op(3,64),this.labels.push({kind:"loop",boundary:t}),this.getLocal(s),this.getLocal(n),this.callHelper("list_len"),this.op(89),this.op(13),this.w.uleb(this.labelDepth("while_block")),this.labels.push({kind:"for_body",boundary:t}),this.op(2,64),this.pushScope(),this.getLocal(n),this.getLocal(s),this.callHelper("list_at");let r=e.varType;this.isHeap(r)?(this.w.load32(0),this.cloneTop(r)):this.emitLoadAt(r);let i=this.bindVar(e.varName,e.varType);this.setLocal(i);for(let o of e.body.stmts)this.stmt(o);this.releaseScope(),this.popScope(),this.op(11),this.labels.pop(),this.getLocal(s),this.op(66),this.w.sleb(1n,64),this.op(124),this.setLocal(s),this.op(12),this.w.uleb(this.labelDepth("loop")),this.labels.pop(),this.op(11),this.labels.pop(),this.op(11),this.releaseScope(),this.popScope();return}case"return":{if(e.value===null)this.releaseAllScopes(),this.op(15);else if(e.valueType==="Unit")this.expr(e.value),this.releaseAllScopes(),this.op(15);else{this.expr(e.value);let n=this.declareTemp(e.valueType);this.setLocal(n),this.releaseAllScopes(),this.getLocal(n),this.op(15)}return}case"break":{this.releaseScopesAbove(this.loopBoundary("while_block")),this.op(12),this.w.uleb(this.labelDepth("while_block"));return}case"continue":{let n=-1;for(let s=this.labels.length-1;s>=0;s--){let t=this.labels[s].kind;if(t==="loop"||t==="for_body"){n=s;break}}if(n<0)throw new Error("internal error: no loop label for continue");this.releaseScopesAbove(this.labels[n].boundary),this.op(12),this.w.uleb(this.labels.length-1-n);return}case"expr":{this.expr(e.expr),_(e.expr)!=="Unit"&&(this.isHeap(_(e.expr))?this.dropTop(_(e.expr)):this.op(26));return}}}callImport(e){this.op(16),this.w.uleb(this.ctx.importIndex(e))}binary(e){let n=e.op;if(n==="&&"){this.expr(e.left),this.op(4,f),this.expr(e.right),this.op(5,65),this.w.sleb(0n,32),this.op(11);return}if(n==="||"){this.expr(e.left),this.op(4,f,65),this.w.sleb(1n,32),this.op(5),this.expr(e.right),this.op(11);return}let s=e.operandType;if(s==="String"){this.expr(e.left);let t=this.declareTemp("String");this.setLocal(t),this.expr(e.right);let r=this.declareTemp("String");if(this.setLocal(r),this.getLocal(t),this.getLocal(r),n==="+"){this.callHelper("concat");let i=this.declareTemp("String");this.setLocal(i),this.getLocal(t),this.dropTop("String"),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}if(n==="=="||n==="!="){this.callHelper("eq"),n==="!="&&this.op(69);let i=this.declareTemp("Bool");this.setLocal(i),this.getLocal(t),this.dropTop("String"),this.getLocal(r),this.dropTop("String"),this.getLocal(i);return}throw new Error(`internal error: Wasm binary operator ${n} on String`)}if(this.expr(e.left),this.expr(e.right),s==="Int"){let t={"+":124,"-":125,"*":126,"/":127,"%":129,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89};this.op(t[n]);return}if(s==="Float"){let t={"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102};this.op(t[n]);return}if(s==="Bool"){let t={"==":70,"!=":71};this.op(t[n]);return}throw new Error(`internal error: Wasm binary operator ${n} on ${s}`)}match(e){this.expr(e.scrutinee);let n=this.declareTemp(e.scrutineeType);this.setLocal(n);let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type)),this.op(2,64);for(let t of e.arms){this.getLocal(n),this.w.load32(0),this.op(65),this.w.sleb(BigInt(t.variantIndex),32),this.op(70),this.ifVoid(),this.pushScope();for(let i=0;i<t.bindings.length;i++){let o=t.bindings[i];this.getLocal(n);let c=G*(1+i);this.isHeap(o.type)?(this.w.load32(c),this.cloneTop(o.type)):(c!==0&&(this.op(65),this.w.sleb(BigInt(c),32),this.op(106)),this.emitLoadAt(o.type));let d=this.bindVar(o.name,o.type);this.setLocal(d)}let r=_(t.body);this.expr(t.body),s===null?(r!=="Unit"&&(this.isHeap(r)?this.dropTop(r):this.op(26)),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)):(this.setLocal(s),this.releaseScope(),this.popScope(),this.op(12),this.w.uleb(1)),this.end()}this.end(),this.getLocal(n),this.dropTop(e.scrutineeType),s!==null&&this.getLocal(s)}builtin(e){let n=e.argTypes[0];if(e.name==="assert"){this.expr(e.args[0]),this.op(69),this.op(4,64),e.args[1]?this.expr(e.args[1]):(this.op(65),this.w.sleb(0n,32)),this.op(66),this.w.sleb(BigInt(e.pos.line),64),this.op(16),this.w.uleb(this.ctx.importIndex("assert_fail")),this.op(11);return}if(e.name==="len"){this.expr(e.args[0]);let s=this.declareTemp(n);this.setLocal(s),this.getLocal(s),n==="String"?(this.op(40),this.w.uleb(2),this.w.uleb(0),this.op(173)):this.callHelper("list_len");let t=this.declareTemp("Int");this.setLocal(t),this.getLocal(s),this.dropTop(n),this.getLocal(t);return}if(e.name==="str"){if(n==="String"){this.expr(e.args[0]);return}if(n==="Int"){this.expr(e.args[0]),this.callHelper("from_i64");return}if(n==="Bool"){this.expr(e.args[0]),this.callHelper("from_bool");return}if(n==="Float"){this.expr(e.args[0]),this.callImport("str_f64");return}throw new Error(`internal error: Wasm str on ${n}`)}if(e.name==="float"){if(n==="String"){this.expr(e.args[0]);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.callImport("parse_f64");let t=this.declareTemp("Float");this.setLocal(t),this.getLocal(s),this.dropTop("String"),this.getLocal(t);return}this.expr(e.args[0]),this.op(185);return}if(e.name==="int"){if(n==="String"){this.expr(e.args[0]);let t=this.declareTemp("String");this.setLocal(t),this.getLocal(t),this.callImport("parse_i64");let r=this.declareTemp("Int");this.setLocal(r),this.getLocal(t),this.dropTop("String"),this.getLocal(r);return}let s=this.declareTemp("Float");this.expr(e.args[0]),this.setLocal(s),this.getLocal(s),this.getLocal(s),this.op(98,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(9223372036854776e3),this.op(102,4,64,0,11),this.getLocal(s),this.op(68),this.w.f64(-9223372036854776e3),this.op(99,4,64,0,11),this.getLocal(s),this.op(176);return}throw new Error(`internal error: builtin ${e.name} reached the Wasm back end`)}expr(e){switch(e.kind){case"int":this.op(66),this.w.sleb(e.value,64);return;case"float":this.op(68),this.w.f64(e.value);return;case"bool":this.op(65),this.w.sleb(e.value?1n:0n,32);return;case"string":{let n=this.ctx.literalPtr(e.value);this.op(65),this.w.sleb(BigInt(n),32);return}case"var":{let n=this.lookup(e.name);this.getLocal(n),this.isHeap(e.type)&&this.cloneTop(e.type);return}case"call":{let n=[];for(let t of e.args){let r=_(t);this.expr(t);let i=this.declareTemp(r);this.setLocal(i),n.push({idx:i,type:r})}for(let t of n)this.getLocal(t.idx);this.op(16),this.w.uleb(this.ctx.fnIndex(e.name));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let t=n.length-1;t>=0;t--){let r=n[t];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}s!==null&&this.getLocal(s);return}case"print":{if(e.argType==="String"){this.expr(e.arg);let s=this.declareTemp("String");this.setLocal(s),this.getLocal(s),this.op(16),this.w.uleb(this.ctx.importIndex("print_str")),this.getLocal(s),this.dropTop("String");return}let n=this.ctx.importNames.get(e.argType);if(!n)throw new Error(`internal error: no print import for ${e.argType}`);this.expr(e.arg),this.op(16),this.w.uleb(this.ctx.importIndex(n));return}case"unary":{if(e.op==="-"){e.operandType==="Int"?(this.op(66),this.w.sleb(0n,64),this.expr(e.operand),this.op(125)):(this.expr(e.operand),this.op(154));return}this.expr(e.operand),this.op(69);return}case"binary":this.binary(e);return;case"builtin":this.builtin(e);return;case"struct_lit":{let n=ft(this.mod,e.name);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s);for(let t of e.fields){let r=t.type;this.expr(t.value);let i=this.declareTemp(r);this.setLocal(i),this.getLocal(s);let o=xe(this.mod,e.name,t.name);o!==0&&(this.op(65),this.w.sleb(BigInt(o),32),this.op(106)),this.getLocal(i),this.emitStoreAt(r)}this.getLocal(s);return}case"field":{let n=_(e.base),s=At(this.mod,n,e.field),t=xe(this.mod,n,e.field);if(this.isBorrowableBase(e.base)){e.base.kind==="var"?this.getLocal(this.lookup(e.base.name)):this.emitBaseStructPtr(e.base),t!==0&&(this.op(65),this.w.sleb(BigInt(t),32),this.op(106)),this.isHeap(s)?(this.w.load32(0),this.cloneTop(s)):s==="Int"?this.w.load64(0):s==="Float"?this.w.loadF64(0):this.w.load32(0);return}this.expr(e.base);let r=this.declareTemp(n);this.setLocal(r),this.isHeap(s)?(this.getLocal(r),this.w.load32(t),this.cloneTop(s)):(this.getLocal(r),s==="Int"?this.w.load64(t):s==="Float"?this.w.loadF64(t):this.w.load32(t));let i=this.declareTemp(s);this.setLocal(i),this.getLocal(r),this.dropTop(n),this.getLocal(i);return}case"variant":{let n=mt(this.mod,e.enumName);this.op(65),this.w.sleb(BigInt(n),32),this.callHelper("alloc");let s=this.declareTemp(e.type);this.setLocal(s),this.getLocal(s),this.op(65),this.w.sleb(BigInt(e.variantIndex),32),this.w.store32(0);for(let t=0;t<e.args.length;t++){let r=e.args[t],i=_(r);this.expr(r);let o=this.declareTemp(i);this.setLocal(o),this.getLocal(s);let c=G*(1+t);this.op(65),this.w.sleb(BigInt(c),32),this.op(106),this.getLocal(o),this.emitStoreAt(i)}this.getLocal(s);return}case"match":this.match(e);return;case"if_expr":{this.expr(e.cond);let n=e.type==="Int"?F:e.type==="Float"?ye:e.type==="Unit"?64:f;this.op(4,n),this.expr(e.thenExpr),this.op(5),this.expr(e.elseExpr),this.op(11);return}case"list":{this.callHelper("list_new");let n=this.declareTemp(e.type);this.setLocal(n);for(let s of e.elems){let t=e.elemType;this.expr(s);let r=this.declareTemp(t);this.setLocal(r),this.getLocal(n),this.getLocal(r),t==="Int"||(t==="Float"?this.op(189):t==="Bool"?this.op(173):this.op(173)),this.callHelper("list_push")}this.getLocal(n);return}case"index":{let n=this.isBorrowableBase(e.base);n?this.emitBorrowedHeapPtr(e.base):this.expr(e.base);let s=this.declareTemp("Int");this.locals[this.locals.length-1]=f,this.setLocal(s),this.expr(e.index);let t=this.declareTemp("Int");this.locals[this.locals.length-1]=F,this.setLocal(t),this.emitIndexAddress(s,t);let r=this.declareTemp("Int");if(this.locals[this.locals.length-1]=f,this.setLocal(r),this.isHeap(e.elemType)){this.getLocal(r),this.w.load32(0),this.cloneTop(e.elemType);let i=this.declareTemp(e.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(i)}else{this.getLocal(r),this.emitLoadAt(e.elemType);let i=this.declareTemp(e.elemType);this.setLocal(i),n||(this.getLocal(s),this.dropTop(e.baseType)),this.getLocal(i)}return}case"web":{let n=[];for(let t of e.args){let r=_(t);this.expr(t);let i=this.declareTemp(r);this.setLocal(i),n.push({idx:i,type:r})}for(let t of n)this.getLocal(t.idx);this.op(16),this.w.uleb(this.ctx.importIndex(Ce(e.op)));let s=null;e.type!=="Unit"&&(s=this.declareTemp(e.type),this.setLocal(s));for(let t=n.length-1;t>=0;t--){let r=n[t];this.isHeap(r.type)&&(this.getLocal(r.idx),this.dropTop(r.type))}s!==null&&this.getLocal(s);return}case"push":{let n=_(e.list);this.expr(e.list);let s=this.declareTemp(n);this.setLocal(s),this.expr(e.value);let t=this.declareTemp(e.elemType);this.setLocal(t),this.getLocal(s),this.getLocal(t),e.elemType==="Float"?this.op(189):e.elemType==="Bool"?this.op(173):this.isHeap(e.elemType)&&this.op(173),this.callHelper("list_push"),this.getLocal(s),this.dropTop(n);return}}}finish(){let e=[],n=0;for(;n<this.locals.length;){let r=this.locals[n],i=1;for(;n+i<this.locals.length&&this.locals[n+i]===r;)i++;let o=new P;o.uleb(i),o.byte(r),e.push(o.bytes),n+=i}let s=new P;s.vec(e),s.raw(this.w.bytes),s.byte(11);let t=new P;return t.uleb(s.bytes.length),t.raw(s.bytes),t.bytes}};function qt(a){a.lget(0),a.op(69),a.ifVoid(),a.op(15),a.end(),a.lget(0),a.i32(H),a.op(107),a.load32(0),a.lset(1),a.lget(1),a.i32(0),a.op(72),a.ifVoid(),a.op(15),a.end(),a.lget(1),a.i32(1),a.op(107),a.lset(1),a.lget(0),a.i32(H),a.op(107),a.lget(1),a.store32(0),a.lget(1),a.ifVoid(),a.op(15),a.end()}function ut(a,e,n,s,t,r,i,o){n==="Int"||n==="Float"?(a.lget(t),a.lget(s),a.load64(r),a.store64(r)):n==="Bool"?(a.lget(t),a.lget(s),a.load32(r),a.store32(r)):se(n,e)||re(n,e)?(a.lget(t),a.lget(s),a.load32(r),a.call(i(n)),a.store32(r)):(n==="String"||n.startsWith("List<"))&&(a.lget(t),a.lget(s),a.load32(r),a.call(o),a.store32(r))}function xt(a){Wt(a);let e=new Set,n=!1,s=!1,t=!1,r=!1,i=new Set,o=new Map,c=[],d=16,m=p=>{let l=o.get(p);if(l!==void 0)return l;let T=new TextEncoder().encode(p),w=4+T.length+1,I=d,V=I+H,M=[];M.push(255,255,255,255),M.push(w&255,w>>>8&255,w>>>16&255,w>>>24&255),M.push(0,0,0,0,0,0,0,0);let Y=T.length;M.push(Y&255,Y>>>8&255,Y>>>16&255,Y>>>24&255);for(let Ee of T)M.push(Ee);return M.push(0),o.set(p,V),c.push({ptr:I,bytes:M}),d=I+M.length+7&-8,V},S=m("true"),N=m("false"),y=new Set,v=new Set,u=p=>{if(v.has(p))return;v.add(p),pe(p,a)&&y.add(p);let l=J(p);l!==null&&u(l);let T=he(a,p);if(T)for(let I of T.fields)u(I.type);let w=$e(a,p);if(w)for(let I of w.variants)for(let V of I.fields)u(V)},g=p=>{switch(p.kind){case"string":m(p.value),u("String");return;case"int":u("Int");return;case"float":u("Float");return;case"bool":u("Bool");return;case"var":u(p.type);return;case"print":e.add(p.argType),u(p.argType),g(p.arg);return;case"call":u(p.type),p.args.forEach(g);return;case"unary":u(p.type),u(p.operandType),g(p.operand);return;case"binary":u(p.type),u(p.operandType),g(p.left),g(p.right);return;case"builtin":p.name==="str"&&p.argTypes[0]==="Float"&&(n=!0),p.name==="int"&&p.argTypes[0]==="String"&&(s=!0),p.name==="float"&&p.argTypes[0]==="String"&&(t=!0),p.name==="assert"&&(r=!0),u(p.type);for(let l of p.argTypes)u(l);p.args.forEach(g);return;case"web":i.add(p.op),u(p.type);for(let l of p.args)g(l);return;case"struct_lit":u(p.type);for(let l of p.fields)u(l.type),g(l.value);return;case"field":u(p.type),g(p.base);return;case"variant":u(p.type);for(let l of p.args)g(l);return;case"match":u(p.scrutineeType),u(p.type),g(p.scrutinee);for(let l of p.arms){for(let T of l.bindings)u(T.type);g(l.body)}return;case"list":u(p.type),u(p.elemType);for(let l of p.elems)g(l);return;case"index":u(p.baseType),u(p.elemType),u(p.type),g(p.base),g(p.index);return;case"if_expr":u(p.type),g(p.cond),g(p.thenExpr),g(p.elseExpr);return;case"push":u(_(p.list)),u(p.elemType),g(p.list),g(p.value);return}},E=p=>{for(let l of p.stmts)switch(l.kind){case"let":u(l.type),g(l.init);break;case"assign":u(l.type),g(l.value);break;case"field_assign":u(l.fieldType),g(l.target),g(l.value);break;case"if":g(l.cond),E(l.then),l.else&&E(l.else);break;case"while":g(l.cond),E(l.body);break;case"for":u(_(l.iterable)),u(l.varType),g(l.iterable),E(l.body);break;case"return":u(l.valueType),l.value&&g(l.value);break;case"expr":g(l.expr);break;default:break}};for(let p of a.structs)for(let l of p.fields)u(l.type);for(let p of a.enums)for(let l of p.variants)for(let T of l.fields)u(T);for(let p of a.functions){u(p.returnType);for(let l of p.params)u(l.type);E(p.body)}let L=[],U=new Map,$=(p,l)=>{let T=`${p.join(",")}=>${l.join(",")}`,w=U.get(T);if(w!==void 0)return w;let I=L.length;return L.push({params:p,results:l}),U.set(T,I),I},A=[],we=new Map,de=new Map,ie=(p,l,T)=>{let w=$(l,T);de.set(p,A.length),A.push({mod:"env",name:p,typeIdx:w})};for(let p of["Int","Float","Bool","String"]){if(!e.has(p))continue;let l=jt[p];ie(l.name,l.params,l.results),we.set(p,l.name)}n&&ie("str_f64",[ye],[f]),s&&ie("parse_i64",[f],[F]),t&&ie("parse_f64",[f],[ye]),r&&ie("assert_fail",[f,F],[]);for(let p of it){if(!i.has(p))continue;let l=te[p],T=V=>V==="String"?f:V==="Node"?F:0,w=l.params.map(T),I=l.ret==="Unit"?[]:[T(l.ret)];ie(Ce(p),w,I)}let Ke=A.length,St={alloc:$([f],[f]),free_raw:$([f],[]),retain:$([f],[f]),drop_string:$([f],[]),memcpy:$([f,f,f],[]),concat:$([f,f],[f]),eq:$([f,f],[f]),from_i64:$([F],[f]),from_bool:$([f],[f]),list_new:$([],[f]),list_push:$([f,F],[]),list_len:$([f],[F]),list_at:$([f,F],[f])},j={};Se.forEach((p,l)=>{j[p]=Ke+l});let ue=[...y].filter(p=>p!=="String").sort(),Ge=Ke+Se.length,Ne=new Map;Ne.set("String",j.drop_string),ue.forEach((p,l)=>Ne.set(p,Ge+l));let ve=p=>{let l=Ne.get(p);if(l===void 0)throw new Error(`internal error: no drop function for ${p}`);return l},fe=[...a.structs.map(p=>p.name),...a.enums.map(p=>p.name)],ze=Ge+ue.length,Xe=new Map;fe.forEach((p,l)=>Xe.set(p,ze+l));let Pe=p=>{let l=Xe.get(p);if(l===void 0)throw new Error(`internal error: no clone function for ${p}`);return l},$t=ue.length+fe.length,Lt=ze+fe.length,Ze=new Map,Be=new Map;for(let p=0;p<a.functions.length;p++){let l=a.functions[p],T=l.params.map(I=>Le(I.type,a));if(T.some(I=>I===null))throw new Error(`internal error: bad parameter type in ${l.name}`);let w=Le(l.returnType,a);Ze.set(l.name,$(T,w===null?[]:[w])),Be.set(l.name,Lt+p)}let Je=d+7&-8,Ft=Math.max(1,Math.ceil((Je+4096)/65536)),z=[];{let p=new P;p.uleb(L.length);for(let l of L){p.byte(96),p.uleb(l.params.length);for(let T of l.params)p.byte(T);p.uleb(l.results.length);for(let T of l.results)p.byte(T)}z.push({id:1,data:p.bytes})}if(A.length>0){let p=new P;p.uleb(A.length);for(let l of A)p.str(l.mod),p.str(l.name),p.byte(0),p.uleb(l.typeIdx);z.push({id:2,data:p.bytes})}{let p=new P;p.uleb(Se.length+$t+a.functions.length);for(let w of Se)p.uleb(St[w]);let l=$([f],[]);for(let w=0;w<ue.length;w++)p.uleb(l);let T=$([f],[f]);for(let w=0;w<fe.length;w++)p.uleb(T);for(let w of a.functions)p.uleb(Ze.get(w.name));z.push({id:3,data:p.bytes})}{let p=new P;p.uleb(1),p.byte(0),p.uleb(Ft),z.push({id:5,data:p.bytes})}{let p=new P;p.uleb(2),p.byte(f),p.byte(1),p.byte(65),p.sleb(BigInt(Je),32),p.byte(11),p.byte(f),p.byte(1),p.byte(65),p.sleb(0n,32),p.byte(11),z.push({id:6,data:p.bytes})}{let p=a.functions.filter(T=>!T.name.includes("$")&&!T.name.startsWith("__mod")),l=new P;l.uleb(p.length+2);for(let T of p)l.str(T.name),l.byte(0),l.uleb(Be.get(T.name));l.str("memory"),l.byte(2),l.uleb(0),l.str("__vel_alloc"),l.byte(0),l.uleb(j.alloc),z.push({id:7,data:l.bytes})}let Te=[];for(let p of ue){let l=new B;if(qt(l),se(p,a))he(a,p).fields.forEach((M,Y)=>{pe(M.type,a)&&(l.lget(0),l.load32(Y*G),l.call(ve(M.type)))}),l.lget(0),l.call(j.free_raw);else if(re(p,a)){let V=$e(a,p);l.lget(0),l.load32(0),l.lset(2),V.variants.forEach((M,Y)=>{M.fields.length!==0&&(l.lget(2),l.i32(Y),l.op(70),l.ifVoid(),M.fields.forEach((Ee,Nt)=>{pe(Ee,a)&&(l.lget(0),l.load32(G*(1+Nt)),l.call(ve(Ee)))}),l.end())}),l.lget(0),l.call(j.free_raw)}else{let V=J(p);l.lget(0),l.load64(0),l.lset(2),l.lget(0),l.load32(16),l.lset(3),pe(V,a)&&(l.i64(0n),l.lset(4),l.blockVoid(),l.loopVoid(),l.lget(4),l.lget(2),l.op(89),l.brIf(1),l.lget(3),l.lget(4),l.i64(8n),l.op(126),l.op(167),l.op(106),l.load32(0),l.call(ve(V)),l.lget(4),l.i64(1n),l.op(124),l.lset(4),l.br(0),l.end(),l.end()),l.lget(3),l.ifVoid(),l.lget(3),l.call(j.free_raw),l.end(),l.lget(0),l.call(j.free_raw)}let T=re(p,a),w=!se(p,a)&&!re(p,a),I=[f];T&&I.push(f),w&&I.push(F,f,F),Te.push(C(I,l))}for(let p of fe){let l=new B;if(se(p,a)){let T=he(a,p);l.i32(ft(a,p)),l.call(j.alloc),l.lset(1),T.fields.forEach((w,I)=>{ut(l,a,w.type,0,1,I*G,Pe,j.retain)}),l.lget(1),Te.push(C([f],l))}else{let T=$e(a,p);l.i32(mt(a,p)),l.call(j.alloc),l.lset(1),l.lget(1),l.lget(0),l.load32(0),l.store32(0),l.lget(0),l.load32(0),l.lset(2),T.variants.forEach((w,I)=>{w.fields.length!==0&&(l.lget(2),l.i32(I),l.op(70),l.ifVoid(),w.fields.forEach((V,M)=>{ut(l,a,V,0,1,G*(1+M),Pe,j.retain)}),l.end())}),l.lget(1),Te.push(C([f,f],l))}}{let p=new P,l=[];l.push(...Dt(j,S,N)),l.push(...Te);let T={mod:a,fnIndex:w=>{let I=Be.get(w);if(I===void 0)throw new Error(`internal error: unknown function ${w}`);return I},importIndex:w=>{let I=de.get(w);if(I===void 0)throw new Error(`internal error: missing import ${w}`);return I},helperIndex:w=>j[w],dropIndex:ve,cloneIndex:Pe,literalPtr:w=>{let I=o.get(w);if(I===void 0)throw new Error("internal error: missing string literal");return I},importNames:we};for(let w of a.functions){let I=new je(w,T);I.block(w.body),l.push(I.finish())}p.vec(l),z.push({id:10,data:p.bytes})}{let p=new P;p.uleb(c.length);for(let l of c)p.byte(0),p.byte(65),p.sleb(BigInt(l.ptr),32),p.byte(11),p.vec(l.bytes.map(T=>[T]));z.push({id:11,data:p.bytes})}let ae=new P;ae.raw([0,97,115,109]),ae.raw([1,0,0,0]);for(let p of z)ae.byte(p.id),ae.uleb(p.data.length),ae.raw(p.data);return new Uint8Array(ae.bytes)}var De=class{constructor(e){b(this,"res");b(this,"functions",[]);b(this,"instances",new Set);this.res=e}irTypeFrom(e){let n=K(e);switch(n.kind){case"Int":case"IntLit":return"Int";case"Float":return"Float";case"Bool":return"Bool";case"String":return"String";case"Unit":return"Unit";case"Node":return"Int";case"Struct":case"Enum":return n.name;case"List":return`List<${this.irTypeFrom(n.elem)}>`;case"Var":return"Int";default:throw new Error(`internal error: cannot lower type ${x(n)} to IR`)}}irType(e,n){if(!e)throw new Error("internal error: missing type for expression");return this.irTypeFrom(X(e,n))}typeKey(e){return x(K(e))}matchPattern(e,n,s){let t=k(e),r=K(n);if(t.kind==="Param"){s.set(t.name,r);return}t.kind==="List"&&r.kind==="List"&&this.matchPattern(t.elem,r.elem,s)}build(){let e=[];for(let s of this.res.structs.values())e.push({name:s.name,fields:s.fields.map(t=>({name:t.name,type:this.irTypeFrom(t.type)}))});let n=[];for(let s of this.res.enums.values())n.push({name:s.name,variants:s.variants.map(t=>({name:t.name,fields:t.fields.map(r=>this.irTypeFrom(r))}))});for(let s of this.res.signatures.values())s.typeParams.length>0||this.functions.push(this.buildFunction(s,s.name,new Map));return{functions:this.functions,structs:e,enums:n}}buildFunction(e,n,s){let t=e.params.map((o,c)=>({name:e.paramNames[c],type:this.irType(o,s)})),r=this.irType(e.returnType,s),i=this.block(e.decl.body,s);return{name:n,params:t,returnType:r,body:i,pos:e.decl.name.pos}}instantiate(e,n,s){let t=`${e.name}$${n.map(o=>this.typeKey(o)).join("$")}`;if(this.instances.has(t))return t;this.instances.add(t);let r=new Map;e.typeParams.forEach((o,c)=>r.set(o,K(n[c])));let i={name:t,params:[],returnType:"Unit",body:{stmts:[]},pos:e.decl.name.pos};return this.functions.push(i),Object.assign(i,this.buildFunction(e,t,r)),t}block(e,n){return{stmts:e.stmts.filter(s=>s.kind!=="nested_fn").map(s=>this.stmt(s,n))}}ifStmt(e,n){let s=null;return e.else&&("stmts"in e.else?s=this.block(e.else,n):s={stmts:[this.ifStmt(e.else,n)]}),{kind:"if",cond:this.expr(e.cond,n),then:this.block(e.then,n),else:s,pos:e.pos}}stmt(e,n){switch(e.kind){case"let":case"var":{let s=this.expr(e.init,n);return{kind:"let",name:e.name.name,mutable:e.kind==="var",type:_(s),init:s,pos:e.name.pos}}case"assign":{let s=this.expr(e.value,n),t=e.target;if(t.kind==="field"){let r=this.expr(t,n);return{kind:"field_assign",target:r,field:t.field.name,fieldType:_(r),value:s,pos:e.pos}}if(t.kind!=="ident")throw new Error("internal error: bad assignment target");return{kind:"assign",name:t.name,type:_(s),value:s,pos:e.pos}}case"if":return this.ifStmt(e,n);case"while":return{kind:"while",cond:this.expr(e.cond,n),body:this.block(e.body,n),pos:e.pos};case"for":{let s=this.expr(e.iterable,n),t=J(_(s));if(t===null)throw new Error("internal error: for loop over a non-list");return{kind:"for",varName:e.name.name,varType:t,iterable:s,body:this.block(e.body,n),pos:e.pos}}case"return":{if(!e.value)return{kind:"return",value:null,valueType:"Unit",pos:e.pos};let s=this.expr(e.value,n);return{kind:"return",value:s,valueType:_(s),pos:e.pos}}case"break":return{kind:"break",pos:e.pos};case"continue":return{kind:"continue",pos:e.pos};case"expr_stmt":return{kind:"expr",expr:this.expr(e.expr,n),pos:e.pos};case"nested_fn":throw new Error("internal error: nested function statement was not removed")}}exprType(e,n){return this.irType(this.res.exprTypes.get(e),n)}instantiateCall(e,n,s){let t=this.res.callTargets.get(e),r=new Map;for(let o=0;o<t.params.length;o++){let c=X(this.res.exprTypes.get(e.args[o]),s);this.matchPattern(t.params[o],c,r)}let i=t.typeParams.map(o=>{let c=r.get(o);if(!c)throw new Error(`internal error: cannot infer type parameter ${o} of ${t.name}`);return K(c)});return this.instantiate(t,i,e.pos)}expr(e,n){switch(e.kind){case"int":return this.res.floatLits.has(e)?{kind:"float",value:Number(e.value),pos:e.pos}:{kind:"int",value:e.value,pos:e.pos};case"float":return{kind:"float",value:e.value,pos:e.pos};case"bool":return{kind:"bool",value:e.value,pos:e.pos};case"string":return{kind:"string",value:e.value,pos:e.pos};case"ident":return{kind:"var",name:e.name,type:this.exprType(e,n),pos:e.pos};case"call":{if(e.callee==="print"){let o=this.expr(e.args[0],n);return{kind:"print",arg:o,argType:_(o),pos:e.pos}}if(e.callee==="push"){let o=this.expr(e.args[0],n),c=this.expr(e.args[1],n),d=J(_(o));if(d===null)throw new Error("internal error: push on a non-list");return{kind:"push",list:o,value:c,elemType:d,pos:e.pos}}if(e.callee==="len"||e.callee==="str"||e.callee==="to_string"||e.callee==="int"||e.callee==="float"||e.callee==="assert"){let o=e.args.map(c=>this.expr(c,n));return{kind:"builtin",name:e.callee==="to_string"?"str":e.callee,args:o,argTypes:o.map(c=>_(c)),type:this.exprType(e,n),pos:e.pos}}let s=e.args.map(o=>this.expr(o,n)),t=this.res.webCalls.get(e);if(t!==void 0)return{kind:"web",op:t,args:s,type:this.exprType(e,n),pos:e.pos};let r=this.res.callTargets.get(e);return{kind:"call",name:r.typeParams.length>0?this.instantiateCall(e,s,n):r.name,args:s,type:this.exprType(e,n),pos:e.pos}}case"unary":{let s=this.expr(e.operand,n);return{kind:"unary",op:e.op,operand:s,type:this.exprType(e,n),operandType:_(s),pos:e.pos}}case"binary":{let s=this.expr(e.left,n),t=this.expr(e.right,n),r=this.res.tensorBinary.get(e);if(r!==void 0){let i=r==="scale_rev";return{kind:"call",name:le+(i?"scale":r),args:i?[t,s]:[s,t],type:this.exprType(e,n),pos:e.pos}}return{kind:"binary",op:e.op,left:s,right:t,type:this.exprType(e,n),operandType:_(s),pos:e.pos}}case"struct_lit":{let s=this.res.structs.get(e.structName),t=e.fields.map(r=>{let i=s.fields.find(o=>o.name===r.name.name);return{name:r.name.name,type:this.irType(i.type,n),value:this.expr(r.value,n)}});return{kind:"struct_lit",name:e.structName,fields:t,type:e.structName,pos:e.pos}}case"field":return{kind:"field",base:this.expr(e.base,n),field:e.field.name,type:this.exprType(e,n),pos:e.pos};case"variant":{let t=this.res.enums.get(e.enumName).variants.findIndex(i=>i.name===e.variant.name),r=e.args.map(i=>this.expr(i,n));return{kind:"variant",enumName:e.enumName,variant:e.variant.name,variantIndex:t,args:r,type:e.enumName,pos:e.pos}}case"match":{let s=this.expr(e.scrutinee,n),t=_(s),r=this.res.enums.get(t),i=e.arms.map(o=>{let c=r.variants.findIndex(S=>S.name===o.pattern.variant.name),d=r.variants[c],m=o.pattern.bindings.map((S,N)=>({name:S.name,type:this.irType(d.fields[N],n)}));return{variant:d.name,variantIndex:c,bindings:m,body:this.expr(o.body,n)}});return{kind:"match",scrutinee:s,scrutineeType:t,arms:i,type:this.exprType(e,n),pos:e.pos}}case"list":{let s=this.exprType(e,n),t=J(s);if(t===null)throw new Error("internal error: list literal without a list type");return{kind:"list",elems:e.elems.map(r=>this.expr(r,n)),elemType:t,type:s,pos:e.pos}}case"index":{let s=this.expr(e.base,n),t=this.expr(e.index,n),r=_(s),i=J(r);if(i===null)throw new Error("internal error: index on a non-list");return{kind:"index",base:s,index:t,baseType:r,elemType:i,type:this.exprType(e,n),pos:e.pos}}case"if_expr":{let s=this.expr(e.cond,n),t=this.expr(e.thenExpr,n),r=this.expr(e.elseExpr,n);return{kind:"if_expr",cond:s,thenExpr:t,elseExpr:r,type:this.exprType(e,n),pos:e.pos}}case"interp":{let s=[];for(let r of e.parts)if(typeof r=="string")s.push({kind:"string",value:r,pos:e.pos});else{let i=this.expr(r,n);_(i)==="String"?s.push(i):s.push({kind:"builtin",name:"str",args:[i],argTypes:[_(i)],type:"String",pos:r.pos})}if(s.length===0)return{kind:"string",value:"",pos:e.pos};let t=s[0];for(let r=1;r<s.length;r++){let i=s[r];t={kind:"binary",op:"+",left:t,right:i,type:"String",operandType:"String",pos:e.pos}}return t}}}};function yt(a){return new De(a).build()}function Ae(a){return!1}function bt(a){throw new Error("file imports are not available in the browser playground")}function be(...a){let e="";for(let s of a)s&&(s.startsWith("/")?e=s:e=e===""?s:`${e.replace(/\/+$/,"")}/${s}`);let n=[];for(let s of e.split("/"))s==="."||s===""||(s===".."?n.pop():n.push(s));return(e.startsWith("/")?"/":"")+n.join("/")}function ce(a){let e=a.lastIndexOf("/");return e<0?".":e===0?"/":a.slice(0,e)}function ke(a){let e=a.lastIndexOf("/");return e<0?a:a.slice(e+1)}function kt(a){return String(a).replace(/^file:\/\//,"")}var Ht={fn:"fn",let:"let",var:"var",if:"if",else:"else",while:"while",for:"for",in:"in",return:"return",break:"break",continue:"continue",true:"true",false:"false",struct:"struct",enum:"enum",import:"import",as:"as",pub:"pub",match:"match"};function Kt(a){return Ht[a]}function wt(a,e){let n=[],s=e.length,t=0,r=1,i=1,o=()=>({file:a,line:r,col:i,offset:t}),c=()=>{let m=e[t];return t+=1,m===`
`?(r+=1,i=1):i+=1,m},d=(m,S,N,y,v)=>{let u={kind:m,text:e.slice(y,t),line:S,col:N,offset:y,endOffset:t,endCol:i};v!==void 0&&(u.str=v),n.push(u)};for(;t<s;){let m=e[t];if(m===" "||m==="	"||m==="\r"){c();continue}if(m===`
`){let v=r,u=i,g=t;c(),d("newline",v,u,g);continue}if(m==="/"&&e[t+1]==="/"){for(;t<s&&e[t]!==`
`;)c();continue}if(m==="/"&&e[t+1]==="*"){let v=o();c(),c();let u=!1;for(;t<s;){if(e[t]==="*"&&e[t+1]==="/"){c(),c(),u=!0;break}c()}if(!u)throw h("E0104","unterminated block comment",v,2,"add `*/` to close the comment");continue}if(/[A-Za-z_]/.test(m)){let v=r,u=i,g=t;for(;t<s&&/[A-Za-z0-9_]/.test(e[t]);)c();let E=e.slice(g,t),L=Kt(E);d(L??"ident",v,u,g);continue}if(/[0-9]/.test(m)){let v=r,u=i,g=t,E=!1,L=()=>{for(;t<s&&/[0-9_]/.test(e[t]);)c()};if(L(),e[t]==="."&&/[0-9]/.test(e[t+1]??"")&&(E=!0,c(),L()),e[t]==="e"||e[t]==="E"){let $=e[t+1]??"",A=e[t+2]??"";(/[0-9]/.test($)||($==="+"||$==="-")&&/[0-9]/.test(A))&&(E=!0,c(),(e[t]==="+"||e[t]==="-")&&c(),L())}if(t<s&&/[A-Za-z_]/.test(e[t]))throw h("E0105","invalid number literal",{file:a,line:v,col:u,offset:g},t-g,"numbers cannot contain letters; use `_` to separate digits");let U=e.slice(g,t);if(/__|^_|_$|_\.|\._/.test(U))throw h("E0105","invalid number literal",{file:a,line:v,col:u,offset:g},U.length,"`_` can only separate digits");d(E?"float":"int",v,u,g);continue}if(m==='"'){let v=r,u=i,g=t;c();let E="",L=!1;for(;t<s;){let U=e[t];if(U==='"'){c(),L=!0;break}if(U===`
`)break;if(U==="\\"){let $=r,A=i,we=t;if(c(),t>=s)break;let de=c();switch(de){case"{":E+="\uE001";break;case"}":E+="\uE002";break;case"n":E+=`
`;break;case"t":E+="	";break;case"r":E+="\r";break;case"\\":E+="\\";break;case'"':E+='"';break;case"0":E+="\0";break;default:throw h("E0103",`invalid escape sequence \`\\${de}\``,{file:a,line:$,col:A,offset:we},2,'valid escapes are \\n \\t \\r \\\\ \\" \\0 \\{ \\}')}continue}E+=c()}if(!L)throw h("E0102","unterminated string literal",{file:a,line:v,col:u,offset:g},1,'add a closing `"` on the same line');d("string",v,u,g,E);continue}let S=e.slice(t,t+2);if(["->","=>","==","!=","<=",">=","&&","||","::"].includes(S)){let v=r,u=i,g=t;c(),c(),d(S,v,u,g);continue}if(["+","-","*","/","%","=","<",">","!","(",")","{","}",",",":",";",".","[","]","#"].includes(m)){let v=r,u=i,g=t;c(),d(m,v,u,g);continue}throw h("E0101",`unexpected character \`${m}\``,o(),1,"remove the character or check for a typo")}return n.push({kind:"eof",text:"",line:r,col:i,offset:t,endOffset:t,endCol:i}),n}var vt=["pub"];function W(a,e){return a==="eof"?"end of file":a==="newline"?"end of line":a==="string"?"a string":a==="ident"?`\`${e}\``:`\`${e}\``}var Fe=class{constructor(e,n){b(this,"tokens");b(this,"i",0);b(this,"file");b(this,"noStructLit",!1);this.file=e,this.tokens=wt(e,n)}peek(e=0){return this.tokens[Math.min(this.i+e,this.tokens.length-1)]}advance(){let e=this.peek();return e.kind!=="eof"&&(this.i+=1),e}check(e){return this.peek().kind===e}match(e){return this.check(e)?this.advance():null}posOf(e){return{file:this.file,line:e.line,col:e.col,offset:e.offset}}skipNewlines(){for(;this.check("newline");)this.advance()}skipSeparators(){for(;this.check("newline")||this.check(";");)this.advance()}expect(e,n,s){let t=this.peek();if(t.kind===e)return this.advance();throw h("E0201",`expected ${n}, found ${W(t.kind,t.text)}`,this.posOf(t),Math.max(1,t.text.length),s)}expectIdent(e){let n=this.peek();if(n.kind==="ident")return this.advance(),{name:n.text,pos:this.posOf(n),endCol:n.endCol};throw vt.includes(n.kind)||n.kind==="match"?h("E0202",`\`${n.text}\` is reserved for a planned feature and cannot be used here`,this.posOf(n),n.text.length,"rename it or see docs/spec/02-syntax.md"):h("E0201",`expected ${e}, found ${W(n.kind,n.text)}`,this.posOf(n),Math.max(1,n.text.length))}parseProgram(){let e=[],n=[];for(this.skipSeparators();this.check("import");){if(e.push(this.parseImport()),!this.check("eof")&&!this.check("newline")&&!this.check(";")){let s=this.peek();throw h("E0202",`expected a newline after the import, found ${W(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length))}this.skipSeparators()}for(;!this.check("eof");){let s=!1,t=null;for(;this.check("#");){let i=this.advance();t=this.posOf(i),this.expect("[","`[` after `#`");let o=this.peek();if(o.kind!=="ident"||o.text!=="test")throw h("E0202",`unknown attribute \`${o.text}\``,this.posOf(o),Math.max(1,o.text.length),"the only attribute is `#[test]`");this.advance(),this.expect("]","`]` to close the attribute"),s=!0,this.skipNewlines()}let r=this.peek();if(r.kind==="fn"){let i=this.parseFn();s&&(i.test=!0),n.push(i)}else if(r.kind==="struct"){if(s)throw h("E0202","`#[test]` can only mark a function",t??this.posOf(r),4,"put `#[test]` above a top-level `fn`");n.push(this.parseStruct())}else if(r.kind==="enum"){if(s)throw h("E0202","`#[test]` can only mark a function",t??this.posOf(r),4,"put `#[test]` above a top-level `fn`");n.push(this.parseEnum())}else throw s?h("E0202","`#[test]` can only mark a function",t??this.posOf(r),4,"put `#[test]` above a top-level `fn`"):r.kind==="import"?h("E0203","imports must come before other items",this.posOf(r),r.text.length,"move all `import` lines to the top of the file"):r.kind==="as"?h("E0203","`as` is only used in `import name as alias`",this.posOf(r),r.text.length):vt.includes(r.kind)?h("E0203",`\`${r.text}\` declarations are planned and not supported yet`,this.posOf(r),r.text.length,"in v0.6 a file contains only `fn`, `struct` and `enum` declarations"):h("E0203","only `fn`, `struct` and `enum` declarations are allowed at the top level",this.posOf(r),Math.max(1,r.text.length),"move statements into `fn main() { ... }`");if(!this.check("eof")&&!this.check("newline")&&!this.check(";")){let i=this.peek();throw h("E0202",`expected a newline after the declaration, found ${W(i.kind,i.text)}`,this.posOf(i),Math.max(1,i.text.length))}this.skipSeparators()}return{imports:e,items:n}}parseImport(){let e=this.expect("import","`import`"),n=this.expectIdent("a module name after `import`"),s=null;return this.check("as")&&(this.advance(),s=this.expectIdent("a module alias after `as`")),{kind:"import",module:n,alias:s,pos:this.posOf(e)}}parseStruct(){let e=this.expect("struct","`struct`"),n=this.expectIdent("a struct name");this.skipNewlines(),this.expect("{","`{` to start the struct fields");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw h("E0202","unexpected end of file: the struct field list is not closed",n.pos,n.name.length,"add a `}` after the last field");let r=this.expectIdent("a field name");this.expect(":","`:` after the field name","write fields as `name: Type`"),this.skipNewlines();let i=this.parseType();if(s.push({name:r,type:i,pos:r.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let o=this.peek();throw h("E0202",`expected \`,\` or a newline after the field, found ${W(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let t=this.expect("}","`}` to close the struct fields");return{kind:"struct",name:n,fields:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:t.offset}}parseEnum(){let e=this.expect("enum","`enum`"),n=this.expectIdent("an enum name");this.skipNewlines(),this.expect("{","`{` to start the enum variants");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw h("E0202","unexpected end of file: the enum variant list is not closed",n.pos,n.name.length,"add a `}` after the last variant");let r=this.expectIdent("a variant name"),i=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),i.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the variant payload")}if(s.push({name:r,fields:i,pos:r.pos}),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let o=this.peek();throw h("E0202",`expected \`,\` or a newline after the variant, found ${W(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let t=this.expect("}","`}` to close the enum variants");return{kind:"enum",name:n,variants:s,pos:this.posOf(e),endCol:n.endCol,closeOffset:t.offset}}parseFn(){let e=this.expect("fn","`fn`"),n=this.expectIdent("a function name"),s=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),s.push(this.expectIdent("a type parameter name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type parameters")}this.expect("(","`(` after the function name");let t=[];if(this.skipNewlines(),!this.check(")"))for(;;){this.skipNewlines();let o=this.expectIdent("a parameter name");this.expect(":","`:` after the parameter name","write parameters as `name: Type`"),this.skipNewlines();let c=this.parseType();if(t.push({name:o,type:c,pos:o.pos}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the parameter list");let r=null;this.match("->")&&(this.skipNewlines(),r=this.parseType()),this.skipNewlines();let i=this.parseBlock();return{kind:"fn",name:n,typeParams:s,params:t,returnType:r,body:i,pos:this.posOf(e),endCol:i.endCol}}parseType(){let e=this.peek();if(e.kind!=="ident")throw h("E0201",`expected a type, found ${W(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length),"types are `Int`, `Float`, `Bool`, `String`, `Unit`, a struct name, or `List<T>`");this.advance();let n=[e.text];for(;this.check("::");)this.advance(),n.push(this.expectIdent("a type name after `::`").name);let s=n.join("::"),t=[];if(this.check("<")){if(this.advance(),this.skipNewlines(),!this.check(">"))for(;;){if(this.skipNewlines(),t.push(this.parseType()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(">"))break;continue}break}this.expect(">","`>` to close the type arguments")}return{name:s,args:t,pos:this.posOf(e),endCol:e.endCol}}parseBlock(){let e=this.expect("{","`{` to start a block"),n=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw h("E0202","unexpected end of file: this block is not closed",this.posOf(e),1,"add a `}` to close the block");let t=this.parseStmt();if(n.push(t),this.check("}"))break;if(this.check("newline")||this.check(";")){this.skipSeparators();continue}let r=this.peek();throw h("E0202",`expected a newline or \`;\` after the statement, found ${W(r.kind,r.text)}`,this.posOf(r),Math.max(1,r.text.length))}let s=this.expect("}","`}` to close the block");return{stmts:n,pos:this.posOf(e),endCol:e.endCol,endOffset:s.offset}}parseStmt(){let e=this.peek();switch(e.kind){case"let":case"var":return this.parseLet();case"if":return this.parseIf();case"while":return this.parseWhile();case"for":return this.parseFor();case"return":{this.advance();let s=null;return!this.check("newline")&&!this.check(";")&&!this.check("}")&&!this.check("eof")&&(s=this.parseExpr()),{kind:"return",value:s,pos:this.posOf(e),endCol:e.endCol}}case"break":return this.advance(),{kind:"break",pos:this.posOf(e)};case"continue":return this.advance(),{kind:"continue",pos:this.posOf(e)};case"fn":{let s=this.parseFn();return{kind:"nested_fn",decl:s,pos:s.pos}}case"struct":case"enum":case"pub":case"as":throw h("E0203",`\`${e.text}\` is reserved for a planned feature and not supported yet`,this.posOf(e),e.text.length,"see docs/spec/02-syntax.md");case"import":throw h("E0203","`import` is only allowed at the top of a file",this.posOf(e),e.text.length,"move the import to the top of the file");default:break}if(e.kind==="ident"&&this.peek(1).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let t=this.parseExpr();return{kind:"assign",target:s,value:t,pos:this.posOf(e)}}if(e.kind==="ident"&&this.peek(1).kind==="."&&this.peek(2).kind==="ident"&&this.peek(3).kind==="="){let s={kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol};this.advance(),this.advance();let t=this.advance(),r={name:t.text,pos:this.posOf(t),endCol:t.endCol};this.advance();let i={kind:"field",base:s,field:r,pos:this.posOf(e)},o=this.parseExpr();return{kind:"assign",target:i,value:o,pos:this.posOf(e)}}let n=this.parseExpr();return{kind:"expr_stmt",expr:n,pos:n.pos}}parseFor(){let e=this.expect("for","`for`"),n=this.expectIdent("a loop variable name");this.expect("in","`in` after the loop variable","write `for x in xs { ... }`"),this.skipNewlines();let s=this.noStructLit;this.noStructLit=!0;let t;try{t=this.parseExpr()}finally{this.noStructLit=s}this.skipNewlines();let r=this.parseBlock();return{kind:"for",name:n,iterable:t,body:r,pos:this.posOf(e),endCol:e.endCol}}parseLet(){let e=this.advance(),n=this.expectIdent("a variable name"),s=null;this.match(":")&&(this.skipNewlines(),s=this.parseType()),this.expect("=",`\`=\` and a value after \`${e.text} ${n.name}\``,`write \`${e.text} ${n.name} = <value>\``);let t=this.parseExpr();return{kind:e.kind==="var"?"var":"let",name:n,type:s,init:t,pos:this.posOf(e)}}parseCond(){let e=this.noStructLit;this.noStructLit=!0;try{return this.parseExpr()}finally{this.noStructLit=e}}parseIf(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock(),t=null,r=this.i;return this.skipNewlines(),this.check("else")?(this.advance(),this.skipNewlines(),this.check("if")?t=this.parseIf():t=this.parseBlock()):this.i=r,{kind:"if",cond:n,then:s,else:t,pos:this.posOf(e),endCol:s.endCol}}parseWhile(){let e=this.expect("while","`while`"),n=this.parseCond();this.skipNewlines();let s=this.parseBlock();return{kind:"while",cond:n,body:s,pos:this.posOf(e),endCol:s.endCol}}parseExpr(){return this.parseOr()}parseOr(){let e=this.parseAnd();for(;this.check("||");){let n=this.advance();this.skipNewlines();let s=this.parseAnd();e=this.binary("||",e,s,n)}return e}parseAnd(){let e=this.parseEquality();for(;this.check("&&");){let n=this.advance();this.skipNewlines();let s=this.parseEquality();e=this.binary("&&",e,s,n)}return e}parseEquality(){let e=this.parseComparison();for(;this.check("==")||this.check("!=");){let n=this.advance();this.skipNewlines();let s=this.parseComparison();e=this.binary(n.text,e,s,n)}return e}parseComparison(){let e=this.parseAdditive();for(;this.check("<")||this.check("<=")||this.check(">")||this.check(">=");){let n=this.advance();this.skipNewlines();let s=this.parseAdditive();e=this.binary(n.text,e,s,n)}return e}parseAdditive(){let e=this.parseMultiplicative();for(;this.check("+")||this.check("-");){let n=this.advance();this.skipNewlines();let s=this.parseMultiplicative();e=this.binary(n.text,e,s,n)}return e}parseMultiplicative(){let e=this.parseUnary();for(;this.check("*")||this.check("/")||this.check("%");){let n=this.advance();this.skipNewlines();let s=this.parseUnary();e=this.binary(n.text,e,s,n)}return e}binary(e,n,s,t){return{kind:"binary",op:e,left:n,right:s,pos:n.pos,opPos:this.posOf(t)}}parseUnary(){let e=this.peek();if(e.kind==="-"||e.kind==="!"){this.advance(),this.skipNewlines();let n=this.parseUnary();return{kind:"unary",op:e.kind,operand:n,pos:this.posOf(e)}}return this.parsePostfix()}parsePostfix(){let e=this.parsePrimary();for(;;){if(this.check("(")){if(this.advance(),e.kind!=="ident")throw h("E0202","only named functions can be called in v0.1",e.pos,1,"call a function by its name, for example `f(x)`");let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=s}this.expect(")","`)` to close the argument list"),e={kind:"call",callee:e.name,args:n,pos:e.pos,calleePos:e.pos,calleeEndCol:e.endCol};continue}if(this.check(".")){this.advance();let n=this.expectIdent("a field name");e={kind:"field",base:e,field:n,pos:e.pos};continue}if(this.check("[")){this.advance();let n=this.noStructLit;this.noStructLit=!1;let s;try{this.skipNewlines(),s=this.parseExpr(),this.skipNewlines()}finally{this.noStructLit=n}this.expect("]","`]` to close the index"),e={kind:"index",base:e,index:s,pos:e.pos};continue}break}return e}parsePattern(){let e=this.expectIdent("an enum name"),n=[this.tokens[this.i-1]];this.expect("::","`::` after the enum name","write a pattern as `Enum::Variant` or `Enum::Variant(x, y)`");let s=this.expectIdent("a variant name"),t=[e.name,s.name];for(;this.check("::");)this.advance(),s=this.expectIdent("a variant name"),t.push(s.name);let r=s,i={name:t.slice(0,-1).join("::"),pos:e.pos,endCol:e.endCol},o=[];if(this.check("(")){if(this.advance(),this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),o.push(this.expectIdent("a binding name")),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}this.expect(")","`)` to close the pattern bindings")}return{enumName:i,variant:r,bindings:o,pos:i.pos}}parseMatch(){let e=this.expect("match","`match`"),n=this.parseCond();this.skipNewlines(),this.expect("{","`{` to start the match arms","write `match value { Pattern => result, ... }`");let s=[];for(this.skipSeparators();!this.check("}");){if(this.check("eof"))throw h("E0202","unexpected end of file: the match is not closed",this.posOf(e),5,"add a `}` after the last arm");let r=this.parsePattern();this.skipNewlines(),this.expect("=>","`=>` after the pattern","write an arm as `Enum::Variant => result`"),this.skipNewlines();let i=this.parseExpr();if(s.push({pattern:r,body:i,pos:r.pos}),this.skipNewlines(),this.check("}"))break;if(this.check(",")){this.advance(),this.skipSeparators();continue}if(this.check(";")||this.check("newline")){this.skipSeparators();continue}let o=this.peek();throw h("E0202",`expected \`,\` or a newline after the match arm, found ${W(o.kind,o.text)}`,this.posOf(o),Math.max(1,o.text.length))}let t=this.expect("}","`}` to close the match");return{kind:"match",scrutinee:n,arms:s,pos:this.posOf(e),closeOffset:t.offset}}parseStructLit(e){return this.parseStructLitName(e.text,this.posOf(e),e.endCol)}parseStructLitName(e,n,s){this.expect("{","`{` to start the struct literal");let t=[],r=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("}"))for(;;){this.skipNewlines();let i=this.expectIdent("a field name");this.expect(":","`:` after the field name","write field values as `name: value`"),this.skipNewlines();let o=this.parseExpr();if(t.push({name:i,value:o}),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("}"))break;continue}break}}finally{this.noStructLit=r}return this.expect("}","`}` to close the struct literal"),{kind:"struct_lit",structName:e,namePos:n,fields:t,pos:n}}parseArgList(){this.expect("(","`(` to start the arguments");let e=[],n=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check(")"))for(;;){if(this.skipNewlines(),e.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check(")"))break;continue}break}}finally{this.noStructLit=n}return this.expect(")","`)` to close the argument list"),e}parseIfExpr(){let e=this.expect("if","`if`"),n=this.parseCond();this.skipNewlines();let s=this.parseIfExprBranch(),t=this.i;if(this.skipNewlines(),!this.check("else"))throw this.i=t,h("E0202","an `if` expression needs an `else` branch",this.posOf(e),2,"write `if cond { value } else { other }`, or use `if` as a statement");this.advance(),this.skipNewlines();let r;return this.check("if")?r=this.parseIfExpr():r=this.parseIfExprBranch(),{kind:"if_expr",cond:n,thenExpr:s,elseExpr:r,pos:this.posOf(e)}}parseIfExprBranch(){let e=this.expect("{","`{` to start an `if` expression branch");if(this.skipSeparators(),this.check("}"))throw h("E0202","an `if` expression branch needs one expression",this.posOf(e),1,"write `{ value }`");let n=this.parseExpr();if(this.skipSeparators(),!this.check("}")){let s=this.peek();throw h("E0202",`an \`if\` expression branch holds one expression, found ${W(s.kind,s.text)}`,this.posOf(s),Math.max(1,s.text.length),"use an `if` statement for a block with several statements")}return this.expect("}","`}` to close the `if` expression branch"),n}parseInterpolatedString(e){let n=e.str??"",s=this.posOf(e),t=/[^\uE001]\{(?![\uE001])/.test(n)||n.includes("{");if(!n.includes("{"))return{kind:"string",value:n.replace(/\uE001/g,"{").replace(/\uE002/g,"}"),pos:s,endCol:e.endCol};let r=[],i="",o=0,c=()=>{i.length>0&&(r.push(i),i="")};for(;o<n.length;){let d=n[o];if(d==="\uE001"){i+="{",o+=1;continue}if(d==="\uE002"){i+="}",o+=1;continue}if(d==="{"){c();let m=o;o+=1;let S=1,N=null,y=!1;for(;o<n.length&&S>0;){let g=n[o];if(N!==null)y?y=!1:g==="\\"?y=!0:g===N&&(N=null);else if(g==='"'||g==="'")N=g;else if(g==="{")S+=1;else if(g==="}"&&(S-=1,S===0))break;o+=1}if(S!==0)throw h("E0202","unterminated `{` in a string",s,1,"close the interpolated expression with `}`, or write `\\{` for a literal brace");let v=n.slice(m+1,o);if(v.trim().length===0)throw h("E0203","empty `{}` in a string",s,1,"write an expression inside the braces, or `\\{` for a literal brace");let u=Gt(e.line,e.col,v);r.push(u),o+=1;continue}if(d==="}"){i+="}",o+=1;continue}i+=d,o+=1}return c(),r.length===1&&typeof r[0]=="string"?{kind:"string",value:r[0],pos:s,endCol:e.endCol}:{kind:"interp",parts:r,pos:s,endCol:e.endCol}}parsePrimary(){let e=this.peek();switch(e.kind){case"int":{this.advance();let n=e.text.replace(/_/g,""),s;try{s=BigInt(n)}catch{throw h("E0105",`invalid integer literal \`${e.text}\``,this.posOf(e),e.text.length)}if(s>9223372036854775807n)throw h("E0105",`integer literal \`${e.text}\` is too large for Int (64-bit)`,this.posOf(e),e.text.length,"the largest Int is 9223372036854775807");return{kind:"int",value:s,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"float":{this.advance();let n=Number(e.text.replace(/_/g,""));if(!Number.isFinite(n))throw h("E0105",`float literal \`${e.text}\` is not a finite number`,this.posOf(e),e.text.length);return{kind:"float",value:n,text:e.text,pos:this.posOf(e),endCol:e.endCol}}case"true":case"false":return this.advance(),{kind:"bool",value:e.kind==="true",pos:this.posOf(e),endCol:e.endCol};case"string":return this.advance(),this.parseInterpolatedString(e);case"ident":{this.advance();let n=[e];for(;this.check("::");){this.advance();let s=this.peek();if(s.kind!=="ident")throw h("E0201","expected a name after `::`",this.posOf(s),Math.max(1,s.text.length));this.advance(),n.push(s)}if(n.length>1){let s=n.map(c=>c.text),t=this.posOf(n[0]);if(s.length===2&&this.check("{")&&!this.noStructLit)return this.parseStructLitName(s.join("::"),t,n[n.length-1].endCol);let i=this.check("(")?this.parseArgList():[];if(s.length===2)return{kind:"variant",enumName:s[0],enumPos:t,variant:{name:s[1],pos:this.posOf(n[1]),endCol:n[1].endCol},args:i,pos:t};let o=n[n.length-1];return{kind:"variant",enumName:s.slice(0,-1).join("::"),enumPos:t,variant:{name:o.text,pos:this.posOf(o),endCol:o.endCol},args:i,pos:t}}return this.check("{")&&!this.noStructLit?this.parseStructLit(e):{kind:"ident",name:e.text,pos:this.posOf(e),endCol:e.endCol}}case"if":return this.parseIfExpr();case"match":return this.parseMatch();case"[":{this.advance();let n=[],s=this.noStructLit;this.noStructLit=!1;try{if(this.skipNewlines(),!this.check("]"))for(;;){if(this.skipNewlines(),n.push(this.parseExpr()),this.skipNewlines(),this.match(",")){if(this.skipNewlines(),this.check("]"))break;continue}break}}finally{this.noStructLit=s}return this.expect("]","`]` to close the list literal"),{kind:"list",elems:n,pos:this.posOf(e)}}case"(":{this.advance();let n=this.noStructLit;this.noStructLit=!1;try{this.skipNewlines();let s=this.parseExpr();return this.skipNewlines(),this.expect(")","`)` to close the expression"),s}finally{this.noStructLit=n}}default:throw h("E0202",`expected an expression, found ${W(e.kind,e.text)}`,this.posOf(e),Math.max(1,e.text.length))}}};function We(a,e){return new Fe(a,e).parseProgram()}function Gt(a,e,n){let s=new Fe("<interpolation>",n);s.skipNewlines();let t=s.parseExpr();if(s.skipNewlines(),s.peek().kind!=="eof"){let r=s.peek();throw h("E0202",`unexpected ${W(r.kind,r.text)} in an interpolated expression`,{file:"<interpolation>",line:a,col:e,offset:0},Math.max(1,r.text.length))}return t}var Tt=be(ce(kt("file:///velith/compiler/src/modules.ts")),"../../stdlib"),zt=new Set(["tensor","nn"]);function Xt(a,e){return a==="."||a===""||a==="/"?e:`${a.replace(/\/+$/,"")}/${e}`}var qe=class{constructor(e={}){b(this,"cache",new Map);b(this,"loading",new Map);b(this,"stack",[]);b(this,"completed",[]);b(this,"counter",0);b(this,"rootPath","");b(this,"builtinWeb",null);b(this,"options");this.options=e}get virtual(){return this.options.files!==void 0}virtualSource(e){let n=this.options.files;if(n){let s=n.get(e);if(s!==void 0)return s;if(e.startsWith("stdlib/")&&e.endsWith(".vel"))return this.options.stdlib?.get(e.slice(7,-4))}}fileExists(e){return this.virtual?this.virtualSource(e)!==void 0:Ae(e)}stdlibNameForPath(e){let n=ke(e);if(!n.endsWith(".vel"))return null;let s=n.slice(0,-4);return this.virtual?ce(e)!=="stdlib"&&!e.startsWith("stdlib/")?null:this.options.stdlib?.has(s)?s:null:ce(e)!==Tt?null:zt.has(s)?s:null}loadRoot(e,n){let s=this.virtual?e:be(e);this.rootPath=s;let t=We(e,n);this.loadModule(t,s,e,!0);let r=[];for(let i of this.completed)r.push(...i.items);return{imports:[],items:r}}loadModule(e,n,s,t){let r=this.cache.get(n);if(r)return r;this.loading.has(n)&&this.cycleError(e,n);let i=this.stdlibNameForPath(n),o=t?"":i!==null?`__std_${i}__`:`__mod${++this.counter}__`;this.loading.set(n,this.stack.length),this.stack.push(n);let c=new Map;for(let y of e.imports){let v=y.alias?y.alias.name:y.module.name;if(c.has(v))throw h("E0406",`module alias \`${v}\` is imported more than once`,y.alias?y.alias.pos:y.module.pos,v.length,"give each import a different alias");if(y.module.name==="web"){c.set(v,{alias:v,pos:y.pos,module:this.webModule()});continue}let u=this.virtual?Xt(ce(n),`${y.module.name}.vel`):be(ce(n),`${y.module.name}.vel`);if(!this.fileExists(u))if(this.virtual)this.options.stdlib?.has(y.module.name)&&(u=`stdlib/${y.module.name}.vel`);else{let $=be(Tt,`${y.module.name}.vel`);Ae($)&&(u=$)}let g=this.loading.get(u);if(g!==void 0){let $=[...this.stack.slice(g),u].map(A=>ke(A)).join(" -> ");throw h("E0406",`circular import: ${$}`,y.module.pos,y.module.name.length,"remove one import from the cycle")}if(!this.fileExists(u))throw h("E0406",`cannot find module file \`${y.module.name}.vel\``,y.module.pos,y.module.name.length,`looked next to \`${ke(s)}\` and in stdlib/; create the file or fix the import name`);let E;try{E=this.virtual?this.virtualSource(u)??"":bt(u,"utf8")}catch{throw h("E0406",`cannot read module file \`${u}\``,y.module.pos,y.module.name.length)}let L=We(u,E),U=this.loadModule(L,u,u,!1);c.set(v,{alias:v,pos:y.pos,module:U})}let d=new Map;for(let y of e.items){let v=y.name.name;if(d.has(v))continue;let u=o+v;d.set(v,{canonical:u,kind:y.kind})}let m={path:n,prefix:o,isRoot:t,own:d,imports:c,localFns:new Set},S=[];for(let y of e.items)if(y.kind==="fn")y.name.name=m.own.get(y.name.name)?.canonical??y.name.name,this.rewriteFn(y,m),S.push(y);else if(y.kind==="struct"){y.name.name=m.own.get(y.name.name)?.canonical??y.name.name;for(let v of y.fields)v.type=this.rewriteType(v.type,m);S.push(y)}else{y.name.name=m.own.get(y.name.name)?.canonical??y.name.name;for(let v of y.variants)v.fields=v.fields.map(u=>this.rewriteType(u,m));S.push(y)}let N={path:n,prefix:o,exports:d,items:S};return this.cache.set(n,N),this.loading.delete(n),this.stack.pop(),this.completed.push(N),N}webModule(){if(this.builtinWeb)return this.builtinWeb;let e=new Map;e.set("Node",{canonical:"__web__Node",kind:"type"});for(let n of Object.keys(te))e.set(n,{canonical:at(n),kind:"fn"});return this.builtinWeb={path:"<builtin:web>",prefix:"__web__",exports:e,items:[]},this.builtinWeb}cycleError(e,n){let s=this.loading.get(n)??0,t=[...this.stack.slice(s),n].map(i=>ke(i)).join(" -> "),r=e.items[0]?.pos??e.imports[0]?.pos??{file:this.rootPath,line:1,col:1,offset:0};throw h("E0406",`circular import: ${t}`,r,1,"remove one import from the cycle")}resolveModuleExport(e,n,s,t){let r=e.imports.get(n);if(!r)throw h("E0406",`unknown module alias \`${n}\``,t,n.length,"add `import name` at the top of the file");let i=r.module.exports.get(s);if(!i)throw h("E0406",`module \`${n}\` has no export \`${s}\``,t,n.length,"all top-level functions, structs and enums in that file are exported");return i}resolveEnumName(e,n,s){if(e.includes("::")){let t=e.split("::"),r=t[0],i=t.slice(1).join("::"),o=this.resolveModuleExport(s,r,i,n);if(o.kind!=="enum")throw h("E0406",`module \`${r}\` export \`${i}\` is not an enum`,n,r.length);return o.canonical}return s.own.get(e)?.canonical??e}rewriteType(e,n){let s=e.name;if(s.includes("::")){let t=s.split("::"),r=t[0],i=t.slice(1).join("::"),o=this.resolveModuleExport(n,r,i,e.pos);if(o.kind==="fn")throw h("E0406",`module \`${r}\` export \`${i}\` is a function, not a type`,e.pos,r.length);s=o.canonical}else if(n.own.has(s)){let t=n.own.get(s);t.kind!=="fn"&&(s=t.canonical)}else if(s==="Node"){for(let t of n.imports.values())if(t.module.path==="<builtin:web>"){s="__web__Node";break}}return{...e,name:s,args:e.args.map(t=>this.rewriteType(t,n))}}collectLocalFns(e){let n=new Set,s=r=>{for(let i of r.stmts)i.kind==="nested_fn"?(n.add(i.decl.name.name),s(i.decl.body)):t(i)},t=r=>{r.kind==="if"?(s(r.then),r.else&&("stmts"in r.else?s(r.else):t(r.else))):(r.kind==="while"||r.kind==="for")&&s(r.body)};return s(e.body),n}rewriteFn(e,n){let s=this.collectLocalFns(e),t=n.localFns;n.localFns=s;for(let r of e.params)r.type=this.rewriteType(r.type,n);e.returnType&&(e.returnType=this.rewriteType(e.returnType,n)),this.rewriteBlock(e.body,n),n.localFns=t}rewriteBlock(e,n){for(let s of e.stmts)this.rewriteStmt(s,n)}rewriteStmt(e,n){switch(e.kind){case"let":case"var":e.type&&(e.type=this.rewriteType(e.type,n)),e.init=this.rewriteExpr(e.init,n);return;case"assign":e.target=this.rewriteExpr(e.target,n),e.value=this.rewriteExpr(e.value,n);return;case"if":this.rewriteIf(e,n);return;case"while":e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.body,n);return;case"for":e.iterable=this.rewriteExpr(e.iterable,n),this.rewriteBlock(e.body,n);return;case"nested_fn":for(let s of e.decl.params)s.type=this.rewriteType(s.type,n);e.decl.returnType&&(e.decl.returnType=this.rewriteType(e.decl.returnType,n)),this.rewriteBlock(e.decl.body,n);return;case"return":e.value&&(e.value=this.rewriteExpr(e.value,n));return;case"break":case"continue":return;case"expr_stmt":e.expr=this.rewriteExpr(e.expr,n);return}}rewriteIf(e,n){e.cond=this.rewriteExpr(e.cond,n),this.rewriteBlock(e.then,n),e.else&&("stmts"in e.else?this.rewriteBlock(e.else,n):this.rewriteIf(e.else,n))}rewritePattern(e,n){e.enumName.name=this.resolveEnumName(e.enumName.name,e.enumName.pos,n)}rewriteExpr(e,n){switch(e.kind){case"int":case"float":case"bool":case"string":case"ident":return e;case"call":{if(!n.localFns.has(e.callee)){let s=n.own.get(e.callee);s&&s.kind==="fn"&&(e.callee=s.canonical)}return e.args=e.args.map(s=>this.rewriteExpr(s,n)),e}case"unary":return e.operand=this.rewriteExpr(e.operand,n),e;case"binary":return e.left=this.rewriteExpr(e.left,n),e.right=this.rewriteExpr(e.right,n),e;case"struct_lit":{let s=e.structName;if(s.includes("::")){let t=s.split("::"),r=t[0],i=t.slice(1).join("::"),o=this.resolveModuleExport(n,r,i,e.namePos);if(o.kind!=="struct")throw h("E0406",`module \`${r}\` export \`${i}\` is not a struct`,e.namePos,r.length);s=o.canonical}else{let t=n.own.get(s);t&&t.kind==="struct"&&(s=t.canonical)}return e.structName=s,e.fields=e.fields.map(t=>({...t,value:this.rewriteExpr(t.value,n)})),e}case"field":return e.base=this.rewriteExpr(e.base,n),e;case"variant":{let s=e.enumName;if(!s.includes("::")&&n.imports.has(s)){let t=this.resolveModuleExport(n,s,e.variant.name,e.enumPos);if(t.kind!=="fn")throw h("E0406",`module \`${s}\` export \`${e.variant.name}\` is not a function`,e.variant.pos,e.variant.name.length);return{kind:"call",callee:t.canonical,args:e.args.map(i=>this.rewriteExpr(i,n)),calleePos:e.enumPos,calleeEndCol:e.variant.endCol,pos:e.pos}}return e.enumName=this.resolveEnumName(s,e.enumPos,n),e.args=e.args.map(t=>this.rewriteExpr(t,n)),e}case"match":e.scrutinee=this.rewriteExpr(e.scrutinee,n);for(let s of e.arms)this.rewritePattern(s.pattern,n),s.body=this.rewriteExpr(s.body,n);return e;case"list":return e.elems=e.elems.map(s=>this.rewriteExpr(s,n)),e;case"index":return e.base=this.rewriteExpr(e.base,n),e.index=this.rewriteExpr(e.index,n),e;case"if_expr":return e.cond=this.rewriteExpr(e.cond,n),e.thenExpr=this.rewriteExpr(e.thenExpr,n),e.elseExpr=this.rewriteExpr(e.elseExpr,n),e;case"interp":return e.parts=e.parts.map(s=>typeof s=="string"?s:this.rewriteExpr(s,n)),e}}};function Et(a,e,n={}){return new qe(n).loadRoot(a,e)}var It=[{id:"xor",name:"XOR training",description:"A 2-4-1 network learns XOR with tensor autodiff and nn. Loss falls as it trains.",entry:"main.vel",files:[{name:"main.vel",source:`// Train a tiny 2-4-1 network to learn XOR with tensor autodiff and nn.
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
`}]}];var He={nn:`// Velith standard library: a small linear layer, MSE loss and SGD update (v0.9).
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
`};var Zt=It,Jt=new Map(Object.entries(He));function Yt(a,e){return a.startsWith("stdlib/")&&a.endsWith(".vel")?He[a.slice(7,-4)]??"":e.get(a)??""}function Qt(a,e,n){if(a instanceof oe){let r=a.diag,i=Ye(r,Yt(r.pos.file,n));return{ok:!1,diagnostics:[{code:r.code,file:r.pos.file,line:r.pos.line,col:r.pos.col,message:r.message,help:r.help,text:i}],code:r.code,file:r.pos.file,line:r.pos.line,col:r.pos.col,message:r.message,help:r.help,error:i}}let s=a instanceof Error?a.message:String(a),t=`Internal compiler error: ${s}`;return{ok:!1,diagnostics:[{code:"E0400",file:e,line:1,col:1,message:s,text:t}],code:"E0400",file:e,line:1,col:1,message:s,error:t}}function _t(a,e){let n=new Map;for(let t of a)n.set(t.name,t.source);let s=n.get(e);if(s===void 0){let t=`entry file \`${e}\` is not in this project`;return{ok:!1,diagnostics:[{code:"E0406",file:e,line:1,col:1,message:t,text:`error[E0406]: ${t}`}],code:"E0406",file:e,line:1,col:1,message:t,error:`error[E0406]: ${t}`}}try{let t=Et(e,s,{files:n,stdlib:Jt}),r=ht(t),i=yt(r);return{ok:!0,wasm:xt(i)}}catch(t){return Qt(t,e,n)}}function en(a){return _t([{name:"playground.vel",source:a}],"playground.vel")}return Rt(tn);})();
