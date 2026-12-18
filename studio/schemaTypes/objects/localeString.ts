import {defineField, defineType} from 'sanity'

export const localeString = defineType({
  name: 'localeString',
  title: 'Bilingual Text (Short)',
  type: 'object',
  options: {
    columns: 2,
  },
  fields: [
    defineField({
      name: 'en',
      title: 'English',
      type: 'string',
    }),
    defineField({
      name: 'id',
      title: 'Bahasa Indonesia (Asli)',
      type: 'string',
      description: 'Tulis dengan bahasa Indonesia yang natural, bukan terjemahan kaku.',
    }),
  ],
})
