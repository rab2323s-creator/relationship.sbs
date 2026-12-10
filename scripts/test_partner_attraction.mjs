import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),m=require("../assets/tests/partner-attraction-model.js");
const fill=n=>Array(15).fill(n);
test("15 questions, five observation areas and explicit unknown option",()=>{assert.equal(m.questions.length,15);assert.equal(m.dimensions.length,5);for(const d of m.dimensions)assert.equal(m.questions.filter(q=>q.dimension===d.id).length,3);for(const q of m.questions){assert.equal(q.options.length,5);assert.equal(q.options[4].value,null);}});
test("all six profiles reachable and safety override",()=>{const mixed=fill(1);mixed[6]=mixed[10]=mixed[11]=0;const distance=fill(3);for(const i of [5,12,14])distance[i]=1;const safe=fill(0);safe[5]=3;for(const [k,a] of [["present",fill(0)],["context",fill(1)],["mixed",mixed],["distance",distance],["unclear",fill(4)],["safety",safe]])assert.equal(m.calculate(a).key,k);assert.equal(m.calculate(fill(4)).dims.every(d=>d.mean===null),true);});
test("invalid inputs rejected and safety overrides even a mostly unknown pattern",()=>{assert.throws(()=>m.calculate(fill(5)));assert.throws(()=>m.calculate(fill(null)));assert.throws(()=>m.calculate(Array(14).fill(0)));const a=fill(4);a[14]=3;assert.equal(m.calculate(a).key,"safety");});
