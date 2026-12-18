import {defineField, defineType} from 'sanity'

export const videoPlate = defineType({
  name: 'videoPlate',
  title: 'Video (.mp4 / .webm / .mov)',
  type: 'object',
  fields: [
    defineField({
      name: 'videoFile',
      title: 'Upload Video File (.mp4 / .webm / .mov)',
      type: 'file',
      options: {
        accept: 'video/mp4,video/webm,video/quicktime',
      },
    }),
    defineField({
      name: 'videoUrl',
      title: 'Or External Video URL (.mp4 / .webm)',
      type: 'url',
      validation: (Rule) => Rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'poster',
      title: 'Poster / Cover Image (optional, recommended)',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'caption',
      title: 'Optional Plate Caption',
      type: 'localeString',
    }),
  ],
  validation: (Rule) =>
    Rule.custom((val: any) =>
      val && (val.videoFile?.asset || val.videoUrl)
        ? true
        : 'Upload a video file or provide an external video URL.',
    ),
  preview: {
    select: {
      captionEn: 'caption.en',
      fileName: 'videoFile.asset.originalFilename',
      url: 'videoUrl',
      media: 'poster',
    },
    prepare({captionEn, fileName, url, media}) {
      return {
        title: captionEn || 'Video Plate',
        subtitle: fileName || url || 'Video clip',
        media,
      }
    },
  },
})
