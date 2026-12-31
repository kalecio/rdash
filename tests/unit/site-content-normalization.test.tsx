import { describe, expect, it } from 'vitest'
import { normalizeSiteContent } from '../../lib/site-content-normalization'
import { rewritePayloadUploadURLs } from '../../scripts/static-media'

const upload = (filename: string) => ({ id: filename, filename, url: `/api/media/file/${filename}` })

const source = {
  events: [{
    image: '/fallback/event.png', imageUpload: upload('event.png'),
    mobileImage: '/fallback/event-mobile.png', mobileImageUpload: upload('event-mobile.png'),
    detailImage: '/fallback/event-detail.png', detailImageUpload: upload('event-detail.png'),
  }],
  albums: [{
    image: '/fallback/album.png', imageUpload: upload('album.png'),
    mobileImage: '/fallback/album-mobile.png', mobileImageUpload: upload('album-mobile.png'),
    photos: [{
      image: '/fallback/photo.png', imageUpload: upload('photo.png'),
      mobileImage: '/fallback/photo-mobile.png', mobileImageUpload: upload('photo-mobile.png'),
    }],
  }],
  news: [{ image: '/fallback/news.png', imageUpload: upload('news.png') }],
  games: [{ image: '/fallback/game.png', imageUpload: upload('game.png') }],
  players: [{ image: '/fallback/player.png', imageUpload: upload('player.png') }],
}

describe('uploaded collection media normalization', () => {
  it('uses uploads for collection fields and nested album photos in live content', () => {
    const content = normalizeSiteContent(source, 'https://cms.example')

    expect(content.events[0]).toMatchObject({
      image: 'https://cms.example/api/media/file/event.png',
      mobileImage: 'https://cms.example/api/media/file/event-mobile.png',
      detailImage: 'https://cms.example/api/media/file/event-detail.png',
    })
    expect(content.albums[0]).toMatchObject({
      image: 'https://cms.example/api/media/file/album.png',
      mobileImage: 'https://cms.example/api/media/file/album-mobile.png',
      photos: [{
        image: 'https://cms.example/api/media/file/photo.png',
        mobileImage: 'https://cms.example/api/media/file/photo-mobile.png',
      }],
    })
    expect(content.news[0].image).toBe('https://cms.example/api/media/file/news.png')
    expect(content.games[0].image).toBe('https://cms.example/api/media/file/game.png')
    expect(content.players[0].image).toBe('https://cms.example/api/media/file/player.png')
  })

  it('bakes normalized collection uploads to staged media paths', () => {
    const normalized = normalizeSiteContent(source, 'https://cms.example')
    const rewritten = rewritePayloadUploadURLs(normalized, new Map([
      ...['event.png', 'event-mobile.png', 'event-detail.png', 'album.png', 'album-mobile.png', 'photo.png', 'photo-mobile.png', 'news.png', 'game.png', 'player.png']
        .map(filename => [`/api/media/file/${filename}`, `/cms-media/media/${filename}`] as const),
    ]))

    expect(rewritten.events[0]).toMatchObject({ image: '/cms-media/media/event.png', mobileImage: '/cms-media/media/event-mobile.png', detailImage: '/cms-media/media/event-detail.png' })
    expect(rewritten.albums[0]).toMatchObject({ image: '/cms-media/media/album.png', mobileImage: '/cms-media/media/album-mobile.png', photos: [{ image: '/cms-media/media/photo.png', mobileImage: '/cms-media/media/photo-mobile.png' }] })
    expect(rewritten.news[0].image).toBe('/cms-media/media/news.png')
    expect(rewritten.games[0].image).toBe('/cms-media/media/game.png')
    expect(rewritten.players[0].image).toBe('/cms-media/media/player.png')
  })

  it('keeps textual paths when the replacement upload is removed', () => {
    const content = normalizeSiteContent({
      events: [{ image: '/fallback/event.png', imageUpload: null, mobileImage: '/fallback/mobile.png', detailImage: '/fallback/detail.png' }],
      albums: [{ image: '/fallback/album.png', photos: [{ image: '/fallback/photo.png', mobileImage: '/fallback/photo-mobile.png' }] }],
      news: [{ image: '/fallback/news.png' }], games: [{ image: '/fallback/game.png' }], players: [{ image: '/fallback/player.png' }],
    })

    expect(content.events[0]).toMatchObject({ image: '/fallback/event.png', mobileImage: '/fallback/mobile.png', detailImage: '/fallback/detail.png' })
    expect(content.albums[0]).toMatchObject({ image: '/fallback/album.png', photos: [{ image: '/fallback/photo.png', mobileImage: '/fallback/photo-mobile.png' }] })
    expect(content.news[0].image).toBe('/fallback/news.png')
    expect(content.games[0].image).toBe('/fallback/game.png')
    expect(content.players[0].image).toBe('/fallback/player.png')
  })
})
