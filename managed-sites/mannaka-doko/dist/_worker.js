// Pages' request URL supplies the absolute preview-image URL required by X.
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request)
    if (request.method !== 'GET' || !response.ok
      || !response.headers.get('content-type')?.includes('text/html')) return response
    const image = new URL('./share-card.jpg', request.url).href
    const setImage = {element: tag => tag.setAttribute('content', image)}
    return new HTMLRewriter()
      .on('meta[property="og:image"]', setImage)
      .on('meta[name="twitter:image"]', setImage)
      .transform(response)
  },
}
