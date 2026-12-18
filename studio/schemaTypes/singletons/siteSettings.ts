import {defineArrayMember, defineField, defineType} from 'sanity'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: '1. Brand, Contact & 3D Room',
  type: 'document',
  groups: [
    {name: 'brand', title: 'Brand & Socials', default: true},
    {name: 'preloader', title: 'Preloader'},
    {name: 'contact', title: 'Contact Page'},
    {name: 'loft', title: '3D Loft Room & Payphone'},
  ],
  fields: [
    /* Brand & Socials */
    defineField({
      name: 'name',
      title: 'Studio Name',
      type: 'string',
      group: 'brand',
      validation: (Rule) => Rule.required(),
      initialValue: 'Titik Gugat',
    }),
    defineField({
      name: 'domain',
      title: 'Public Domain',
      type: 'string',
      group: 'brand',
      initialValue: 'titikgugat.my.id',
    }),
    defineField({
      name: 'email',
      title: 'Contact Email Address',
      type: 'string',
      group: 'brand',
      validation: (Rule) => Rule.required().email(),
      initialValue: 'hello@titikgugat.my.id',
    }),
    defineField({
      name: 'foundedYear',
      title: 'Year Label',
      type: 'string',
      group: 'brand',
      initialValue: '2026',
    }),
    defineField({
      name: 'creditText',
      title: 'Footer Copyright Line',
      type: 'localeString',
      group: 'brand',
    }),
    defineField({
      name: 'socials',
      title: 'Social Channels',
      type: 'array',
      group: 'brand',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Channel Name',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'href',
              title: 'URL (https://...)',
              type: 'url',
              validation: (Rule) =>
                Rule.required().uri({scheme: ['http', 'https']}),
            }),
          ],
          preview: {
            select: {title: 'label', subtitle: 'href'},
          },
        }),
      ],
    }),
    defineField({
      name: 'wordmarkImage',
      title: 'Optional Custom White Wordmark Image',
      description: 'Leave empty to keep the default glossy 3D white Titik Gugat wordmark.',
      type: 'image',
      group: 'brand',
      options: {hotspot: false},
    }),
    defineField({
      name: 'markImage',
      title: 'Optional Custom White TG Monogram Image',
      description: 'Leave empty to keep the default glossy 3D white TG mark.',
      type: 'image',
      group: 'brand',
      options: {hotspot: false},
    }),

    /* Preloader */
    defineField({
      name: 'preloaderWords',
      title: 'Preloader Scramble Words',
      description: 'Short uppercase discipline words cycled while the portfolio curtain lifts.',
      type: 'localeTagArray',
      group: 'preloader',
    }),
    defineField({
      name: 'preloaderDurationMs',
      title: 'Preloader Duration (ms)',
      type: 'number',
      group: 'preloader',
      initialValue: 1050,
      validation: (Rule) => Rule.min(450).max(3000),
    }),

    /* Contact Page */
    defineField({
      name: 'contactHeading',
      title: 'Contact Page Heading (Use Enter for line break)',
      type: 'localeText',
      group: 'contact',
    }),
    defineField({
      name: 'contactLead',
      title: 'Contact Lead Copy',
      type: 'localeText',
      group: 'contact',
    }),
    defineField({
      name: 'emailLabel',
      title: 'Email Section Label',
      type: 'localeString',
      group: 'contact',
    }),
    defineField({
      name: 'availabilityLabel',
      title: 'Availability Label',
      type: 'localeString',
      group: 'contact',
    }),
    defineField({
      name: 'availability',
      title: 'Availability Statement',
      type: 'localeText',
      group: 'contact',
    }),
    defineField({
      name: 'locationLabel',
      title: 'Studio Base Label',
      type: 'localeString',
      group: 'contact',
    }),
    defineField({
      name: 'location',
      title: 'Studio Base Location',
      type: 'localeString',
      group: 'contact',
    }),
    defineField({
      name: 'responseNote',
      title: 'Response Time Note',
      type: 'localeString',
      group: 'contact',
    }),
    defineField({
      name: 'disciplines',
      title: 'Contact Disciplines Tags',
      type: 'localeTagArray',
      group: 'contact',
    }),

    /* 3D Loft Room & Payphone */
    defineField({
      name: 'loftCity',
      title: '3D Menu City Badge',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftMenuHeadline',
      title: '3D Menu Headline (above buttons)',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftMenuBody',
      title: '3D Menu Intro Copy',
      type: 'localeText',
      group: 'loft',
    }),
    defineField({
      name: 'loftWalkRoom',
      title: 'Primary Button ("Walk the Room")',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftResumeRoom',
      title: 'Resume Button ("Resume Room")',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftOpenPortfolio',
      title: 'Secondary Button ("Open Portfolio")',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftPhoneBadge',
      title: 'Payphone Modal Badge',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftPhoneTitle',
      title: 'Payphone Modal Title',
      type: 'localeString',
      group: 'loft',
    }),
    defineField({
      name: 'loftPhoneSub',
      title: 'Payphone Modal Description',
      type: 'localeText',
      group: 'loft',
    }),
    defineField({
      name: 'loftPhoneClose',
      title: 'Payphone Hang Up Button',
      type: 'localeString',
      group: 'loft',
    }),
  ],
  preview: {
    select: {title: 'name', subtitle: 'email'},
    prepare({title, subtitle}) {
      return {
        title: title || 'Brand, Contact & 3D Room',
        subtitle: subtitle || 'Global settings singleton',
      }
    },
  },
})
