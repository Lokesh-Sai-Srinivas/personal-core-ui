import { useState, type FormEvent } from 'react'
import type { DataRecord } from './RecordList.tsx'

export interface SkillBatchValue {
  categoryId?: string
  newCategoryName?: string
  skills: DataRecord[]
}

interface SkillBatchFormProps {
  categories: DataRecord[]
  initialCategory?: DataRecord
  initialSkills?: DataRecord[]
  onCancel: () => void
  onSubmit: (value: SkillBatchValue) => void
  saving: boolean
}

const proficiencyOptions = ['beginner', 'intermediate', 'advanced', 'expert']

export function SkillBatchForm({ categories, initialCategory, initialSkills, onCancel, onSubmit, saving }: SkillBatchFormProps) {
  const [categoryId, setCategoryId] = useState(typeof initialCategory?.id === 'string' ? initialCategory.id : '')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategory, setNewCategory] = useState(categories.length === 0 && !initialCategory)
  const [skills, setSkills] = useState<DataRecord[]>(initialSkills?.length ? initialSkills : [{ name: '', proficiency: '', tags: [] }])
  const [error, setError] = useState('')

  function updateSkill(index: number, field: string, value: unknown) {
    setSkills((current) => current.map((skill, skillIndex) => skillIndex === index ? { ...skill, [field]: value } : skill))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (newCategory && !newCategoryName.trim()) {
      setError('Enter a category name.')
      return
    }
    if (!newCategory && !categoryId) {
      setError('Choose a category.')
      return
    }
    if (skills.some((skill) => !String(skill.name ?? '').trim())) {
      setError('Each skill needs a name.')
      return
    }
    setError('')
    onSubmit({ ...(newCategory ? { newCategoryName: newCategoryName.trim() } : { categoryId }), skills: skills.map((skill) => ({ name: String(skill.name).trim(), ...(String(skill.proficiency ?? '').trim() ? { proficiency: String(skill.proficiency).trim() } : {}), ...(Array.isArray(skill.tags) && skill.tags.length ? { tags: skill.tags } : {}) })) })
  }

  return <form className="record-form skill-batch-form" onSubmit={submit}>
    <div className="form-section-heading"><h3>{initialSkills?.length === 1 ? 'Edit skill' : 'Add skills'}</h3><p>Add one or more skills to a category, or create a category as you go.</p></div>
    {initialSkills?.length !== 1 && <div className="skill-target-row"><label className="record-field"><span>Category</span><select value={newCategory ? '__new__' : categoryId} onChange={(event) => { const isNew = event.target.value === '__new__'; setNewCategory(isNew); if (!isNew) setCategoryId(event.target.value) }}><option value="">Choose a category…</option>{categories.map((category) => <option key={String(category.id)} value={String(category.id)}>{String(category.name ?? 'Category')}</option>)}<option value="__new__">Create a new category</option></select></label>{newCategory && <label className="record-field"><span>New category name <b className="required-mark">Required</b></span><input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} autoFocus /></label>}</div>}
    <div className="skill-entry-list">{skills.map((skill, index) => <fieldset className="skill-entry" key={`skill-${index}`}><legend>Skill {index + 1}</legend><label className="record-field"><span>Skill name <b className="required-mark">Required</b></span><input value={String(skill.name ?? '')} onChange={(event) => updateSkill(index, 'name', event.target.value)} /></label><label className="record-field"><span>Proficiency</span><select value={String(skill.proficiency ?? '')} onChange={(event) => updateSkill(index, 'proficiency', event.target.value)}><option value="">Not specified</option>{proficiencyOptions.map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}</select></label><label className="record-field"><span>Tags <small>Optional, separated by commas</small></span><input value={Array.isArray(skill.tags) ? skill.tags.join(', ') : ''} onChange={(event) => updateSkill(index, 'tags', event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean))} /></label>{skills.length > 1 && <button type="button" className="inline-action danger-action" onClick={() => setSkills((current) => current.filter((_, skillIndex) => skillIndex !== index))}>Remove skill</button>}</fieldset>)}</div>
    {initialSkills?.length !== 1 && <button type="button" className="inline-action skill-add-more" onClick={() => setSkills((current) => [...current, { name: '', proficiency: '', tags: [] }])}>+ Add another skill</button>}
    {error && <div className="form-error inline-form-error" role="alert">{error}</div>}
    <div className="record-form-actions"><button className="button button-secondary" type="button" onClick={onCancel} disabled={saving}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save skills'}</button></div>
  </form>
}
