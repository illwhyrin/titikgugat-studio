import {orderRankField, orderRankOrdering} from '@sanity/orderable-document-list'
import {defineField, defineType} from 'sanity'

export const expertiseItem = defineType({
  name: 'expertiseItem',
  title: 'Expertise Row',
  type: 'document',
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({type: 'expertiseItem'}),
    defineField({
      name: 'number',
      title: 'Index Label (e.g. "(01)")',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Discipline Title',
      type: 'localeString',
    }),
    defineField({
      name: 'description',
      title: 'Discipline Description',
      type: 'localeText',
    }),
    defineField({
      name: 'preview',
      title: 'Preview Plate Image (5:4 aspect recommended)',
      type: 'image',
      options: {hotspot: true},
      validation: (Rule) =>
        Rule.custom((val: any, ctx: any) =>
          Boolean(
            val?.asset ||
              ctx?.document?.previewVideoFile?.asset ||
              ctx?.document?.previewVideoUrl,
          )
            ? true
            : 'Upload a Preview Plate Image or provide a Preview Video.',
        ),
    }),
    defineField({
      name: 'previewVideoFile',
      title: 'Optional Preview Video Loop (.mp4 / .webm / .mov)',
      type: 'file',
      options: {accept: 'video/mp4,video/webm,video/quicktime'},
    }),
    defineField({
      name: 'previewVideoUrl',
      title: 'Or External Preview Video URL (.mp4 / .webm)',
      type: 'url',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
  ],
  preview: {
    select: {
      number: 'number',
      title: 'title.en',
      subtitle: 'title.id',
      media: 'preview',
    },
    prepare({number, title, subtitle, media}) {
      return {
        title: `${number || '(00)'} ${title || 'Untitled Discipline'}`,
        subtitle: subtitle || '',
        media,
      }
    },
  },
})
