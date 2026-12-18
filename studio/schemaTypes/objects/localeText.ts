import {defineField, defineType} from 'sanity'

export const localeText = defineType({
  name: 'localeText',
  title: 'Bilingual Text (Multi-line)',
  type: 'object',
  options: {
    columns: 2,
  },
  fields: [
    defineField({
      name: 'en',
      title: 'English',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'id',
      title: 'Bahasa Indonesia (Asli)',
      type: 'text',
      rows: 3,
      description: 'Tulis dengan bahasa Indonesia yang natural, bukan terjemahan kaku.',
    }),
  ],
})
