import {orderRankField, orderRankOrdering} from '@sanity/orderable-document-list'
import {defineField, defineType} from 'sanity'

export const labItem = defineType({
  name: 'labItem',
  title: 'Lab Plate',
  type: 'document',
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({type: 'labItem'}),
    defineField({
      name: 'slotId',
      title: 'Plate ID (e.g. "image-1")',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'size',
      title: 'Grid Size Hint',
      type: 'string',
      initialValue: 'cell',
      options: {
        list: [
          {title: 'Big Feature Plate', value: 'big'},
          {title: 'Standard Cell', value: 'cell'},
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'string',
      initialValue: '2026',
    }),
    defineField({
      name: 'title',
      title: 'Experiment Title',
      type: 'localeString',
    }),
    defineField({
      name: 'tag',
      title: 'Category Tag',
      type: 'localeString',
    }),
    defineField({
      name: 'caption',
      title: 'Technical Caption',
      type: 'localeText',
    }),
    defineField({
      name: 'image',
      title: 'Plate Image / Poster',
      type: 'image',
      options: {hotspot: true},
      validation: (Rule) =>
        Rule.custom((val: any, ctx: any) =>
          Boolean(
            val?.asset ||
              ctx?.document?.videoFile?.asset ||
              ctx?.document?.videoUrl,
          )
            ? true
            : 'Upload a Plate Image / Poster or provide a Video.',
        ),
    }),
    defineField({
      name: 'videoFile',
      title: 'Optional Video Loop (.mp4 / .webm)',
      type: 'file',
      options: {accept: 'video/mp4,video/webm,video/quicktime'},
    }),
    defineField({
      name: 'videoUrl',
      title: 'Or External Video URL (.mp4 / .webm)',
      type: 'url',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
  ],
  preview: {
    select: {
      title: 'title.en',
      tag: 'tag.en',
      year: 'year',
      media: 'image',
    },
    prepare({title, tag, year, media}) {
      return {
        title: title || 'Untitled Lab Plate',
        subtitle: [tag, year].filter(Boolean).join(' · '),
        media,
      }
    },
  },
})
