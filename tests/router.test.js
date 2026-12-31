import test from "node:test";
import assert from "node:assert/strict";
import { parseRoute, routeTo } from "../js/router.js";

const route = (name, params = {}) => ({ name, params });

test("every screen has an address that reads back", () => {
  for (const name of ["session", "practice", "song", "sketch", "course", "reference", "progress", "settings", "start"]) {
    assert.equal(routeTo(name), `#/${name}`);
    assert.deepEqual(parseRoute(routeTo(name)), route(name));
  }
});

test("Today is the default", () => {
  assert.equal(routeTo("today"), "#/");
  for (const hash of ["", "#", "#/", "#/today", undefined]) assert.deepEqual(parseRoute(hash), route("today"), String(hash));
});

test("lessons and drills carry their id", () => {
  assert.equal(routeTo("lesson", { id: "w01-1" }), "#/lesson/w01-1");
  assert.deepEqual(parseRoute("#/lesson/w01-1"), route("lesson", { id: "w01-1" }));
  assert.equal(routeTo("practice", { drillId: "home-note" }), "#/practice/home-note");
  assert.deepEqual(parseRoute("#/practice/home-note"), route("practice", { drillId: "home-note" }));
  assert.deepEqual(parseRoute("#/practice/"), route("practice"));
  const odd = { id: "a b/c#d" };
  assert.deepEqual(parseRoute(routeTo("lesson", odd)).params, odd);
});

test("anything unknown is Today", () => {
  for (const hash of ["#/nope", "#/lesson", "#/lesson/", "#/course/x", "#/practice/a/b", "#/constructor", "#/constructor/x", "#/__proto__", "#/lesson/%E0%A4%A", "#view"]) {
    assert.deepEqual(parseRoute(hash), route("today"), hash);
  }
  assert.equal(routeTo("nope"), "#/");
  assert.equal(routeTo("lesson"), "#/");
});
