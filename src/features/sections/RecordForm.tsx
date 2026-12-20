import { useState, type FormEvent } from 'react'
import type { CategoryDefinition, JsonSchema } from './categoryConfig.ts'

type RecordValue = Record<string, unknown>
type FieldErrors = Record<string, string>
interface RecordFormProps {
  category: CategoryDefinition
  initialValue?: RecordValue
  errors: FieldErrors
  saving: boolean
  onCancel: () => void
  onSubmit: (value: RecordValue) => void
}

function labelFor(name: string): string {
  return name.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function hasType(schema: JsonSchema, type: string): boolean {
  return schema.type === type || (Array.isArray(schema.type) && schema.type.includes(type))
}

function blankFor(schema: JsonSchema): unknown {
  if (schema.type === 'object') return {}
  if (schema.type === 'array') return []
  if (hasType(schema, 'boolean')) return false
  if (hasType(schema, 'number') || hasType(schema, 'integer')) return ''
  return ''
}

function setAtPath(value: RecordValue, path: string[], next: unknown): RecordValue {
  const result = structuredClone(value)
  const update = (current: unknown, segments: string[]): unknown => {
    if (segments.length === 0) return next
    const [segment, ...rest] = segments
    if (Array.isArray(current)) {
      const index = Number(segment)
      const copy = [...current]
      copy[index] = update(copy[index], rest)
      return copy
    }
    const object = current && typeof current === 'object' ? current as Record<string, unknown> : {}
    return { ...object, [segment!]: update(object[segment!], rest) }
  }
  return update(result, path) as RecordValue
}

function readAtPath(value: unknown, path: string[]): unknown {
  let cursor: unknown = value
  for (const segment of path) {
    if (!cursor || typeof cursor !== 'object') return undefined
    cursor = (cursor as Record<string, unknown>)[segment]
  }
  return cursor
}

interface FieldEditorProps {
  schema: JsonSchema
  name: string
  path: string[]
  value: unknown
  required: boolean
  error?: string
  errors: FieldErrors
  onChange: (path: string[], value: unknown) => void
}

function OpenObjectFields({ value, knownKeys, path, onChange }: { value: RecordValue; knownKeys: string[]; path: string[]; onChange: (path: string[], value: unknown) => void }) {
  const [newKey, setNewKey] = useState('')
  const entries = Object.entries(value).filter(([key]) => !knownKeys.includes(key))
  return <div className="open-object-fields"><div className="open-object-rows">{entries.map(([key, entry]) => <label className="record-field" key={key}><span>{labelFor(key)}<button type="button" className="inline-action danger-action" onClick={() => { const next = { ...value }; delete next[key]; onChange(path, next) }}>Remove</button></span><input value={entry === null || entry === undefined ? '' : String(entry)} type={typeof entry === 'number' ? 'number' : 'text'} onChange={(event) => onChange([...path, key], typeof entry === 'number' ? Number(event.target.value) : event.target.value)} /></label>)}</div><div className="open-object-add"><input aria-label="New field name" placeholder="Add a field" value={newKey} onChange={(event) => setNewKey(event.target.value)} /><button type="button" className="inline-action" disabled={!newKey.trim() || Object.hasOwn(value, newKey.trim())} onClick={() => { const key = newKey.trim(); if (!key || Object.hasOwn(value, key)) return; onChange([...path, key], ''); setNewKey('') }}>+ Add field</button></div></div>
}

function FieldEditor({ schema, name, path, value, required, error, errors, onChange }: FieldEditorProps) {
  const id = `field-${path.join('-')}`
  const type = hasType(schema, 'number') || hasType(schema, 'integer') ? 'number' : hasType(schema, 'boolean') ? 'boolean' : 'string'
  const isArray = schema.type === 'array'
  const isObject = schema.type === 'object'
  const isEnum = Boolean(schema.enum?.length)
  const arrayValues = Array.isArray(value) ? value : []

  return <div className={`record-field${error ? ' record-field--error' : ''}`}>
    <label className="field-label" htmlFor={id}>{labelFor(name)}{required && <span className="required-mark">Required</span>}</label>
    {isObject ? <fieldset className="nested-fields"><legend>{labelFor(name)}</legend><FieldSet schema={schema} value={value && typeof value === 'object' ? value as RecordValue : {}} path={path} onChange={onChange} errors={errors} />{schema.additionalProperties !== false && <OpenObjectFields value={value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {}} knownKeys={Object.keys(schema.properties ?? {})} path={path} onChange={onChange} />}</fieldset>
      : isArray && schema.items ? schema.items.type === 'object' ? <div className="array-editor">
        {arrayValues.map((item, index) => <fieldset className="nested-fields array-item" key={`${id}-${index}`}><legend>{labelFor(name)} {index + 1}</legend><FieldSet schema={schema.items!} value={item && typeof item === 'object' ? item as RecordValue : {}} path={[...path, String(index)]} onChange={onChange} errors={errors} /><button type="button" className="inline-action danger-action" onClick={() => onChange(path, arrayValues.filter((_, itemIndex) => itemIndex !== index))}>Remove item</button></fieldset>)}
        <button type="button" className="inline-action" onClick={() => onChange(path, [...arrayValues, {}])}>+ Add {name.replace(/s$/, '')}</button>
      </div> : isEnum ? <div className="choice-chips" role="group" aria-label={labelFor(name)}>{schema.items.enum?.map((option) => {
        const checked = arrayValues.includes(option)
        return <label className={`choice-chip${checked ? ' choice-chip--selected' : ''}`} key={String(option)}><input type="checkbox" checked={checked} onChange={() => onChange(path, checked ? arrayValues.filter((item) => item !== option) : [...arrayValues, option])} />{String(option).replaceAll('_', ' ')}</label>
      })}</div> : <div className="array-editor">
        {arrayValues.map((item, index) => <div className="array-row" key={`${id}-${index}`}><input aria-label={`${labelFor(name)} ${index + 1}`} type={hasType(schema.items!, 'number') ? 'number' : 'text'} value={String(item ?? '')} onChange={(event) => onChange([...path, String(index)], hasType(schema.items!, 'number') ? Number(event.target.value) : event.target.value)} /><button className="icon-action danger-action" type="button" aria-label={`Remove ${labelFor(name)} ${index + 1}`} onClick={() => onChange(path, arrayValues.filter((_, itemIndex) => itemIndex !== index))}>×</button></div>)}
        <button type="button" className="inline-action" onClick={() => onChange(path, [...arrayValues, blankFor(schema.items!)])}>+ Add value</button>
      </div>
      : isEnum ? <select id={id} value={String(value ?? '')} onChange={(event) => onChange(path, event.target.value)}><option value="">Choose…</option>{schema.enum?.map((option) => <option key={String(option)} value={String(option)}>{String(option).replaceAll('_', ' ')}</option>)}</select>
      : type === 'boolean' ? <select id={id} value={value === undefined ? '' : String(value)} onChange={(event) => onChange(path, event.target.value === 'true')}><option value="">Choose…</option><option value="true">Yes</option><option value="false">No</option></select>
      : <input id={id} type={schema.format === 'email' ? 'email' : schema.format === 'uri' ? 'url' : schema.format === 'date' || /(^|_)(date|start_date|end_date)$/.test(name) ? 'date' : schema.format === 'date-time' ? 'text' : type === 'number' ? 'number' : 'text'} value={value === null || value === undefined ? '' : String(value)} onChange={(event) => onChange(path, type === 'number' && event.target.value !== '' ? Number(event.target.value) : event.target.value)} />}
    {error && <small className="field-error">{error}</small>}
  </div>
}

interface FieldSetProps {
  schema: JsonSchema
  value: RecordValue
  path: string[]
  onChange: (path: string[], value: unknown) => void
  errors: FieldErrors
}

function FieldSet({ schema, value, path, onChange, errors }: FieldSetProps) {
  const required = new Set(schema.required ?? [])
  return <div className="record-form-grid">{Object.entries(schema.properties ?? {}).filter(([name]) => name !== 'updated_at' && name !== 'created_at' && name !== 'id').map(([name, fieldSchema]) => {
    const fieldPath = [...path, name]
    const current = readAtPath(value, [name])
    return <FieldEditor key={fieldPath.join('.')} schema={fieldSchema} name={name} path={fieldPath} value={current} required={required.has(name)} error={errors[fieldPath.join('.')]} errors={errors} onChange={onChange} />
  })}</div>
}

export function RecordForm({ category, initialValue, errors, saving, onCancel, onSubmit }: RecordFormProps) {
  const [values, setValues] = useState<RecordValue>(initialValue ?? {})
  const [parseErrors, setParseErrors] = useState<FieldErrors>({})
  const schema = category.recordSchema
  const required = new Set(schema.required ?? [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FieldErrors = {}
    for (const name of required) {
      if (name !== 'updated_at' && name !== 'created_at' && name !== 'id' && (values[name] === undefined || values[name] === '')) nextErrors[name] = 'This field is required.'
    }
    if (Object.keys(nextErrors).length) {
      setParseErrors(nextErrors)
      return
    }
    setParseErrors({})
    onSubmit(values)
  }

  function update(path: string[], value: unknown) {
    setValues((current) => setAtPath(current, path, value))
  }

  return <form className="record-form" onSubmit={submit}>
    {category.key === 'profile' ? <div className="form-section-heading"><h3>Personal and professional details</h3><p>Keep your contact, location, and professional summary together.</p></div> : category.key === 'preferences' ? <div className="form-section-heading"><h3>Career preferences</h3><p>Choose the roles, work modes, and locations that fit you.</p></div> : null}
    <FieldSet schema={schema} value={values} path={[]} onChange={update} errors={{ ...parseErrors, ...errors }} />
    <p className="required-hint"><span>*</span> Required fields are marked above. Fields without a marker are optional.</p>
    <div className="record-form-actions"><button className="button button-secondary" type="button" onClick={onCancel} disabled={saving}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
  </form>
}
