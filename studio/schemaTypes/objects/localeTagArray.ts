import {defineArrayMember, defineField, defineType} from 'sanity'

export const localeTagArray = defineType({
  name: 'localeTagArray',
  title: 'Bilingual Short Items / Lines',
  type: 'object',
  fields: [
    defineField({
      name: 'en',
      title: 'English items / lines',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'id',
      title: 'Bahasa Indonesia (Asli) items / lines',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
    }),
  ],
})
