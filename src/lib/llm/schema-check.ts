/*
 * ENG-LLM-F (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 F), LLM12 and LLM13: a small part of JSON Schema 2020-12. A keyword it does not know
 * is refused (schemaProblems), never passed over. As in the specification, a keyword only speaks of values of its own kind (`minimum` says
 * nothing about a text), a property that is not `required` may be missing, and one that is not named is allowed unless
 * `additionalProperties` is false.
 */
export const JSON_TYPES = ['object', 'array', 'string', 'number', 'integer', 'boolean', 'null'] as const;
export type JsonType = typeof JSON_TYPES[number];
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export interface Schema {
  type?: JsonType; description?: string; properties?: { [name: string]: Schema }; required?: string[]; additionalProperties?: boolean;
  /** Texts, numbers, true, false or null. */ enum?: (string | number | boolean | null)[]; minimum?: number; maximum?: number; items?: Schema;
}
export type Keyword = 'type' | 'enum' | 'minimum' | 'maximum' | 'required' | 'additionalProperties';
/** One thing that is wrong. `path` is where: books[0].year; empty for the whole value. */
export interface Fault { path: string; keyword: Keyword; message: string }

const TYPE_NAMES: Readonly<Record<JsonType, string>> = { object: '物件', array: '陣列', string: '文字', number: '數字', integer: '整數', boolean: 'true 或 false', null: 'null' };
const isObject = (v: Json): v is { [key: string]: Json } => typeof v === 'object' && v !== null && !Array.isArray(v);
export const typeOf = (v: Json): Exclude<JsonType, 'integer'> => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v as 'object' | 'string' | 'number' | 'boolean';
/** 3.0 is an integer: the specification goes by the value, not by how it is written. */
const isType = (v: Json, type: JsonType) => type === 'integer' ? Number.isInteger(v) : typeOf(v) === type;
const within = (path: string, name: string) => path ? `${path}.${name}` : name;

export function checkSchema(schema: Schema, value: Json, path = ''): Fault[] {
  const faults: Fault[] = [], fault = (keyword: Keyword, message: string, at = path) => faults.push({ path: at, keyword, message });
  // Of a value of the wrong kind nothing else is worth saying.
  if (schema.type && !isType(value, schema.type)) return [{ path, keyword: 'type', message: `要是${TYPE_NAMES[schema.type]}，這裡是${schema.type === 'integer' && typeof value === 'number' ? '有小數的數字' : TYPE_NAMES[typeOf(value)]}` }];
  if (schema.enum && !schema.enum.some(e => e === value)) fault('enum', `只能是 ${schema.enum.map(e => JSON.stringify(e)).join('、')}`);
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) fault('minimum', `不能小於 ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) fault('maximum', `不能大於 ${schema.maximum}`);
  }
  if (Array.isArray(value) && schema.items) value.forEach((v, i) => faults.push(...checkSchema(schema.items!, v, `${path}[${i}]`)));
  if (isObject(value)) {
    for (const name of schema.required ?? []) if (!Object.hasOwn(value, name)) fault('required', '缺少這個欄位', within(path, name));
    for (const [name, v] of Object.entries(value)) {
      if (schema.properties && Object.hasOwn(schema.properties, name)) faults.push(...checkSchema(schema.properties[name], v, within(path, name)));
      else if (schema.additionalProperties === false) fault('additionalProperties', '規格沒有這個欄位', within(path, name));
    }
  }
  return faults;
}
/** A text as JSON, or undefined when it is not (`{ value }`, since null is JSON too). */
export function readJson(text: string): { value: Json } | undefined { try { return { value: JSON.parse(text) as Json }; } catch { return undefined; } }

const KNOWN = new Set(['type', 'description', 'properties', 'required', 'additionalProperties', 'enum', 'minimum', 'maximum', 'items']);
/** What is wrong with a schema itself: above all a keyword that would be passed over. */
export function schemaProblems(schema: Schema, at = 'the schema'): string[] {
  const problems: string[] = [];
  for (const key of Object.keys(schema)) if (!KNOWN.has(key)) problems.push(`${at}: the keyword ${key} is not supported`);
  if (schema.type !== undefined && !JSON_TYPES.includes(schema.type)) problems.push(`${at}: no type ${schema.type}`);
  if (schema.additionalProperties !== undefined && typeof schema.additionalProperties !== 'boolean') problems.push(`${at}: additionalProperties is true or false`);
  if (schema.enum && (!schema.enum.length || new Set(schema.enum).size !== schema.enum.length || schema.enum.some(e => typeof e === 'object' && e !== null))) problems.push(`${at}: enum lists different single values`);
  if (schema.enum && schema.type && schema.enum.some(e => !isType(e, schema.type!))) problems.push(`${at}: a value of enum is not of the type ${schema.type}`);
  for (const key of ['minimum', 'maximum'] as const) if (schema[key] !== undefined && !Number.isFinite(schema[key])) problems.push(`${at}: ${key} is not a number`);
  if (schema.minimum !== undefined && schema.maximum !== undefined && schema.minimum > schema.maximum) problems.push(`${at}: minimum is above maximum`);
  // Allowed by the specification, but in a lesson always a slip.
  for (const name of schema.required ?? []) if (!schema.properties || !Object.hasOwn(schema.properties, name)) problems.push(`${at}: ${name} is required and not among the properties`);
  for (const [kind, keys] of [['object', ['properties', 'required', 'additionalProperties']], ['array', ['items']]] as const) for (const key of keys) if (schema[key] !== undefined && schema.type !== kind) problems.push(`${at}: ${key} needs the type ${kind}`);
  if ((schema.minimum !== undefined || schema.maximum !== undefined) && schema.type !== 'number' && schema.type !== 'integer') problems.push(`${at}: minimum and maximum need a type of numbers`);
  for (const [name, s] of Object.entries(schema.properties ?? {})) problems.push(...schemaProblems(s, `${at}, ${name}`));
  if (schema.items) problems.push(...schemaProblems(schema.items, `${at}, items`));
  return problems;
}
