import {defineArrayMember, defineField, defineType} from 'sanity'

export const localeStringArray = defineType({
  name: 'localeStringArray',
  title: 'Bilingual Paragraphs',
  type: 'object',
  fields: [
    defineField({
      name: 'en',
      title: 'English paragraphs',
      type: 'array',
      of: [defineArrayMember({type: 'text', rows: 3})],
    }),
    defineField({
      name: 'id',
      title: 'Bahasa Indonesia (Asli) paragraphs',
      type: 'array',
      of: [defineArrayMember({type: 'text', rows: 3})],
      description: 'Tulis tiap paragraf secara alami dalam bahasa Indonesia.',
    }),
  ],
})
