import {orderableDocumentListDeskItem} from '@sanity/orderable-document-list'
import type {StructureResolver} from 'sanity/structure'

export const singletonTypes = new Set(['siteSettings', 'homePage'])

export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('Titik Gugat Studio CMS')
    .items([
      S.listItem()
        .title('1. Brand, Contact & 3D Room')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.listItem()
        .title('2. Home Page (Hero, Vision & Lab)')
        .id('homePage')
        .child(S.document().schemaType('homePage').documentId('homePage')),
      S.divider(),
      orderableDocumentListDeskItem({
        type: 'caseStudy',
        title: '3. Work / Case Studies',
        S,
        context,
      }),
      orderableDocumentListDeskItem({
        type: 'expertiseItem',
        title: '4. Expertise Rows',
        S,
        context,
      }),
      orderableDocumentListDeskItem({
        type: 'labItem',
        title: '5. Lab / R&D Archive',
        S,
        context,
      }),
    ])
