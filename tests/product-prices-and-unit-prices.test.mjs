import test from "node:test";
import assert from "node:assert/strict";
import {purchaseUnitPrices} from "../src/lib/purchases.ts";
import {filterProductPrices,productPriceCategory,isProductPriceRecord} from "../src/lib/product-prices.ts";

const packaging={baseUnit:"tablet",innerUnit:"strip",unitsPerInner:10,outerUnit:"box",innersPerOuter:5};
test("box price converts to strip and tablet price, including multiple boxes",()=>{
 assert.deepEqual(purchaseUnitPrices({price:560,quantity:2,unit:"box"},packaging),[{unit:"box",price:280},{unit:"strip",price:56},{unit:"tablet",price:5.6}]);
});
test("strip price converts to tablet; unknown or missing quantities are safe",()=>{
 assert.deepEqual(purchaseUnitPrices({price:100,quantity:2,unit:"strip"},packaging),[{unit:"strip",price:50},{unit:"tablet",price:5}]);
 assert.deepEqual(purchaseUnitPrices({price:100,quantity:0,unit:"strip"},packaging),[]);
 assert.deepEqual(purchaseUnitPrices({price:100,quantity:2,unit:"bottle"},packaging),[{unit:"bottle",price:50}]);
});
test("price references can be searched and filtered by type without recording an expense",()=>{
 const entries=[{id:"1",kind:"note",category:productPriceCategory,name:"Milk",date:"2026-12-20",actor:"You",productPrice:{price:40,store:"Shop A",unit:"bottle",type:"Food"}},{id:"2",kind:"note",category:productPriceCategory,name:"Soap",date:"2026-12-21",actor:"You",productPrice:{price:20,store:"Shop B",unit:"bar",type:"Home"}}];
 assert.equal(isProductPriceRecord(entries[0]),true);
 assert.equal(isProductPriceRecord({category:"Other"}),false);
 assert.deepEqual(filterProductPrices(entries,"shop a","Food"),[entries[0]]);
 assert.deepEqual(filterProductPrices(entries,"","Home"),[entries[1]]);
 assert.deepEqual(filterProductPrices(entries,"",""),[entries[1],entries[0]]);
 assert.equal("price" in entries[0],false);
});
