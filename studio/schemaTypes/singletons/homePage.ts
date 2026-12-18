import {defineArrayMember, defineField, defineType} from 'sanity'

export const homePage = defineType({
  name: 'homePage',
  title: '2. Home Page: Hero, Vision & Lab Teaser',
  type: 'document',
  groups: [
    {name: 'hero', title: 'Hero & 3D Ribbon', default: true},
    {name: 'vision', title: 'Vision & Warp Statement'},
    {name: 'homeLab', title: 'Home Lab Teaser'},
  ],
  fields: [
    /* Hero */
    defineField({
      name: 'heroHeadlineLines',
      title: 'Hero Headline Lines (max 3 short lines)',
      description: 'Each item renders on a stacked display line (e.g. "Where" / "ideas take" / "shape").',
      type: 'localeTagArray',
      group: 'hero',
    }),
    defineField({
      name: 'heroLead',
      title: 'Hero Lead Paragraph',
      type: 'localeText',
      group: 'hero',
    }),
    defineField({
      name: 'heroCtaLabel',
      title: 'Hero Button Label',
      type: 'localeString',
      group: 'hero',
    }),
    defineField({
      name: 'cornerTags',
      title: 'Hero Corner Discipline Tags',
      type: 'object',
      group: 'hero',
      fields: [
        defineField({name: 'row1', title: 'Row 1', type: 'localeString'}),
        defineField({name: 'row2', title: 'Row 2', type: 'localeString'}),
        defineField({name: 'row3Left', title: 'Row 3 Left', type: 'localeString'}),
        defineField({name: 'row3Right', title: 'Row 3 Right', type: 'localeString'}),
      ],
    }),
    defineField({
      name: 'heroSlides',
      title: 'Hero 3D Curved Ribbon Slides (6 to 20 items)',
      description: 'Use high-contrast landscape images. Focal points use the Sanity Hotspot crop circle.',
      type: 'array',
      group: 'hero',
      validation: (Rule) => Rule.min(6).max(20),
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'slideId',
              title: 'Slide ID (optional)',
              type: 'string',
            }),
            defineField({
              name: 'title',
              title: 'Slide Title',
              type: 'localeString',
            }),
            defineField({
              name: 'discipline',
              title: 'Discipline Label',
              type: 'localeString',
            }),
            defineField({
              name: 'caseStudy',
              title: 'Linked Case Study (opens on click)',
              type: 'reference',
              to: [{type: 'caseStudy'}],
            }),
            defineField({
              name: 'image',
              title: 'Cover Image (Required for 3D WebGL Ribbon)',
              type: 'image',
              options: {hotspot: true},
              validation: (Rule) =>
                Rule.custom((val: any, ctx: any) =>
                  val?.asset || ctx?.parent?.caseStudy?._ref
                    ? true
                    : 'Upload a cover image or link a Case Study.',
                ),
            }),
            defineField({
              name: 'videoFile',
              title: 'Optional Short Video Loop (.mp4 / .webm)',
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
              subtitle: 'discipline.en',
              media: 'image',
            },
          },
        }),
      ],
    }),

    /* Vision */
    defineField({
      name: 'visionQuote',
      title: 'Founder Quote',
      type: 'localeText',
      group: 'vision',
    }),
    defineField({
      name: 'visionAuthor',
      title: 'Quote Author Name',
      type: 'string',
      group: 'vision',
      initialValue: 'Titik Gugat',
    }),
    defineField({
      name: 'visionRole',
      title: 'Quote Author Role',
      type: 'localeString',
      group: 'vision',
    }),
    defineField({
      name: 'visionAvatar',
      title: 'Author Portrait',
      type: 'image',
      group: 'vision',
      options: {hotspot: true},
    }),
    defineField({
      name: 'visionWarpStatement',
      title: 'WebGL2 Interactive Warp Statement',
      type: 'localeText',
      group: 'vision',
    }),

    /* Home Lab Teaser */
    defineField({
      name: 'homeLabLabel',
      title: 'Section Kicker Label',
      type: 'localeString',
      group: 'homeLab',
    }),
    defineField({
      name: 'homeLabHeadingLines',
      title: 'Heading Lines (2 short lines recommended)',
      type: 'localeTagArray',
      group: 'homeLab',
    }),
    defineField({
      name: 'homeLabBody',
      title: 'Teaser Copy',
      type: 'localeText',
      group: 'homeLab',
    }),
    defineField({
      name: 'homeLabCtaLabel',
      title: 'CTA Link Label',
      type: 'localeString',
      group: 'homeLab',
    }),
    defineField({
      name: 'homeLabRingImages',
      title: '3D Corridor Ring Images',
      type: 'array',
      group: 'homeLab',
      validation: (Rule) => Rule.min(4).max(20),
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
        }),
      ],
    }),
  ],
  preview: {
    select: {title: 'heroLead.en'},
    prepare({title}) {
      return {
        title: 'Home Page (Hero, Vision & Lab)',
        subtitle: title ? String(title).slice(0, 72) : 'Home singleton',
      }
    },
  },
})
