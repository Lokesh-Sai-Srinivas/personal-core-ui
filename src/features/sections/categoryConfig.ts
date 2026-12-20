import achievementsSchemaJson from '../../schemas/achievements.schema.json'
import certificationsSchemaJson from '../../schemas/certifications.schema.json'
import documentsSchemaJson from '../../schemas/documents.schema.json'
import educationSchemaJson from '../../schemas/education.schema.json'
import experienceSchemaJson from '../../schemas/experience.schema.json'
import languagesSchemaJson from '../../schemas/languages.schema.json'
import preferencesSchemaJson from '../../schemas/preferences.schema.json'
import profileSchemaJson from '../../schemas/profile.schema.json'
import projectsSchemaJson from '../../schemas/projects.schema.json'
import skillsSchemaJson from '../../schemas/skills.schema.json'
import socialProfilesSchemaJson from '../../schemas/social_profiles.schema.json'

export interface JsonSchema {
  title?: string
  description?: string
  type?: string | string[]
  format?: string
  enum?: Array<string | number | boolean | null>
  required?: string[]
  properties?: Record<string, JsonSchema>
  items?: JsonSchema
  additionalProperties?: boolean | JsonSchema
}

export type CategoryKey =
  | 'profile'
  | 'social_profiles'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'experience'
  | 'achievements'
  | 'languages'
  | 'preferences'
  | 'documents'

export interface CategoryDefinition {
  key: CategoryKey
  route: string
  title: string
  description: string
  kind: 'singleton' | 'collection'
  schema: JsonSchema
  recordSchema: JsonSchema
  collectionKey?: string
  idField?: string
}

const schemaByKey: Record<CategoryKey, JsonSchema> = {
  profile: profileSchemaJson as JsonSchema,
  social_profiles: socialProfilesSchemaJson as JsonSchema,
  education: educationSchemaJson as JsonSchema,
  skills: skillsSchemaJson as JsonSchema,
  projects: projectsSchemaJson as JsonSchema,
  certifications: certificationsSchemaJson as JsonSchema,
  experience: experienceSchemaJson as JsonSchema,
  achievements: achievementsSchemaJson as JsonSchema,
  languages: languagesSchemaJson as JsonSchema,
  preferences: preferencesSchemaJson as JsonSchema,
  documents: documentsSchemaJson as JsonSchema,
}

function collection(
  key: CategoryKey,
  route: string,
  title: string,
  description: string,
  collectionKey: string,
  idField: string,
): CategoryDefinition {
  const schema = schemaByKey[key]
  const recordSchema = schema.properties?.[collectionKey]?.items
  if (!recordSchema) throw new Error(`Collection schema is missing items for ${key}.`)
  return { key, route, title, description, kind: 'collection', schema, recordSchema, collectionKey, idField }
}

function singleton(key: CategoryKey, title: string, description: string): CategoryDefinition {
  const schema = schemaByKey[key]
  return { key, route: key, title, description, kind: 'singleton', schema, recordSchema: schema, idField: key === 'profile' ? 'id' : undefined }
}

export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  singleton('profile', 'Profile', 'Manage the personal details that form the foundation of your data hub.'),
  collection('social_profiles', 'social-profiles', 'Social Profiles', 'Keep your professional and social profile references together.', 'profiles', 'id'),
  collection('education', 'education', 'Education', 'View and manage your education history.', 'items', 'id'),
  collection('skills', 'skills', 'Skills', 'Organize the skills and capabilities you want to keep on record.', 'categories', 'id'),
  collection('projects', 'projects', 'Projects', 'Keep a clear record of your projects and contributions.', 'items', 'id'),
  collection('certifications', 'certifications', 'Certifications', 'Manage your certifications and related references.', 'items', 'id'),
  collection('experience', 'experience', 'Experience', 'Review and manage your professional experience.', 'items', 'id'),
  collection('achievements', 'achievements', 'Achievements', 'Keep track of the achievements you choose to record.', 'items', 'id'),
  collection('languages', 'languages', 'Languages', 'Manage the languages you want included in your personal data.', 'items', 'language'),
  singleton('preferences', 'Preferences', 'Review your Personal Core preferences.'),
  collection('documents', 'documents', 'Documents', 'Organize references to your supporting documents.', 'items', 'id'),
]

export function getCategoryDefinition(key: CategoryKey): CategoryDefinition {
  const definition = CATEGORY_DEFINITIONS.find((category) => category.key === key)
  if (!definition) throw new Error(`Unknown category: ${key}`)
  return definition
}
