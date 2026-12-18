import {orderRankField, orderRankOrdering} from '@sanity/orderable-document-list'
import {defineArrayMember, defineField, defineType} from 'sanity'

export const caseStudy = defineType({
  name: 'caseStudy',
  title: 'Case Study',
  type: 'document',
  orderings: [orderRankOrdering],
  groups: [
    {name: 'meta', title: 'Metadata & Categorization', default: true},
    {name: 'media', title: 'Images & Videos'},
    {name: 'story', title: 'Editorial Story'},
    {name: 'review', title: 'Director / Partner Note'},
  ],
  fields: [
    orderRankField({type: 'caseStudy'}),

    /* Meta */
    defineField({
      name: 'title',
      title: 'Project Title (UPPERCASE recommended)',
      type: 'string',
      group: 'meta',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL Slug (titikgugat.my.id/work/...)',
      type: 'slug',
      group: 'meta',
      options: {
        source: 'title',
        slugify: (input) =>
          input
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, ''),
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'year',
      title: 'Production Year',
      type: 'string',
      group: 'meta',
      initialValue: '2026',
    }),
    defineField({
      name: 'featured',
      title: 'Show in Home "Selected Work"?',
      type: 'boolean',
      group: 'meta',
      initialValue: true,
    }),
    defineField({
      name: 'category',
      title: 'Primary Category',
      type: 'localeString',
      group: 'meta',
    }),
    defineField({
      name: 'tags',
      title: 'Tags List',
      type: 'localeTagArray',
      group: 'meta',
    }),
    defineField({
      name: 'industry',
      title: 'Industry List',
      type: 'localeTagArray',
      group: 'meta',
    }),

    /* Media */
    defineField({
      name: 'cardImage',
      title: 'Stage Card Image / Poster',
      description: 'Upload a cover/poster image (recommended for all projects; required if no Card Video is uploaded).',
      type: 'image',
      group: 'media',
      options: {hotspot: true},
      validation: (Rule) =>
        Rule.custom((val: any, ctx: any) =>
          Boolean(
            val?.asset ||
              ctx?.document?.cardVideoFile?.asset ||
              ctx?.document?.cardVideoUrl,
          )
            ? true
            : 'Upload a Stage Card Image / Poster or provide a Card Video.',
        ),
    }),
    defineField({
      name: 'cardVideoFile',
      title: 'Optional Card Video Loop (.mp4 / .webm / .mov)',
      type: 'file',
      group: 'media',
      options: {accept: 'video/mp4,video/webm,video/quicktime'},
    }),
    defineField({
      name: 'cardVideoUrl',
      title: 'Or External Card Video URL (.mp4 / .webm)',
      type: 'url',
      group: 'media',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'heroImage',
      title: 'Case Detail Hero Image (falls back to Card Image if empty)',
      type: 'image',
      group: 'media',
      options: {hotspot: true},
    }),
    defineField({
      name: 'heroVideoFile',
      title: 'Optional Hero Video Loop (.mp4 / .webm / .mov)',
      type: 'file',
      group: 'media',
      options: {accept: 'video/mp4,video/webm,video/quicktime'},
    }),
    defineField({
      name: 'heroVideoUrl',
      title: 'Or External Hero Video URL (.mp4 / .webm)',
      type: 'url',
      group: 'media',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'images1',
      title: 'Overview Two-Up Gallery (up to 2 images or videos)',
      type: 'array',
      group: 'media',
      validation: (Rule) => Rule.max(2),
      of: [
        defineArrayMember({type: 'image', title: 'Image', options: {hotspot: true}}),
        defineArrayMember({type: 'videoPlate', title: 'Video (.mp4 / .webm / .mov)'}),
      ],
    }),
    defineField({
      name: 'wideImage',
      title: 'Full-Width Break Frame (16:9 / 2.39:1)',
      type: 'image',
      group: 'media',
      options: {hotspot: true},
    }),
    defineField({
      name: 'wideVideoFile',
      title: 'Optional Full-Width Video Loop (.mp4 / .webm / .mov)',
      type: 'file',
      group: 'media',
      options: {accept: 'video/mp4,video/webm,video/quicktime'},
    }),
    defineField({
      name: 'wideVideoUrl',
      title: 'Or External Full-Width Video URL (.mp4 / .webm)',
      type: 'url',
      group: 'media',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'images2',
      title: 'Concept Two-Up Gallery (up to 2 images or videos)',
      type: 'array',
      group: 'media',
      validation: (Rule) => Rule.max(2),
      of: [
        defineArrayMember({type: 'image', title: 'Image', options: {hotspot: true}}),
        defineArrayMember({type: 'videoPlate', title: 'Video (.mp4 / .webm / .mov)'}),
      ],
    }),

    /* Story */
    defineField({
      name: 'headline',
      title: 'Editorial Headline',
      type: 'localeText',
      group: 'story',
    }),
    defineField({
      name: 'overview',
      title: 'Overview Paragraphs',
      type: 'localeStringArray',
      group: 'story',
    }),
    defineField({
      name: 'challenge',
      title: 'The Challenge Paragraphs',
      type: 'localeStringArray',
      group: 'story',
    }),
    defineField({
      name: 'conceptHeading',
      title: 'Concept Section Heading',
      type: 'localeString',
      group: 'story',
    }),
    defineField({
      name: 'concept',
      title: 'The Concept Paragraphs',
      type: 'localeStringArray',
      group: 'story',
    }),
    defineField({
      name: 'conceptCaption',
      title: 'Concept Technical Caption',
      type: 'localeText',
      group: 'story',
    }),

    /* Review */
    defineField({
      name: 'review',
      title: 'Production / Director Note',
      type: 'object',
      group: 'review',
      fields: [
        defineField({name: 'label', title: 'Box Header Label', type: 'localeString'}),
        defineField({name: 'quote', title: 'Quote / Note', type: 'localeText'}),
        defineField({name: 'author', title: 'Author Name', type: 'string'}),
        defineField({name: 'role', title: 'Author Role', type: 'localeString'}),
        defineField({
          name: 'avatar',
          title: 'Author Avatar',
          type: 'image',
          options: {hotspot: true},
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      category: 'category.en',
      year: 'year',
      featured: 'featured',
      media: 'cardImage',
      hasCardVid: 'cardVideoFile.asset._ref',
      hasHeroVid: 'heroVideoFile.asset._ref',
      cardVidUrl: 'cardVideoUrl',
      heroVidUrl: 'heroVideoUrl',
    },
    prepare({title, category, year, featured, media, hasCardVid, hasHeroVid, cardVidUrl, heroVidUrl}) {
      const parts = [category || 'Case', year || '2026']
      if (featured) parts.push('Featured')
      if (hasCardVid || hasHeroVid || cardVidUrl || heroVidUrl) parts.push('Video')
      return {
        title: title || 'Untitled Case Study',
        subtitle: parts.join(' · '),
        media,
      }
    },
  },
})
