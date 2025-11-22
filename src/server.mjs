// server.mjs
// Реалізація HTTP сервера відповідно до завдання, описаного у файлі ASSIGNMENT.md

import http from 'http'
import url from 'url'
import querystring from 'querystring'

// Допоміжна функція генерації HTML-сторінки
function createHtmlPage(title, description) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
</head>
<body>
  <h1>${title}</h1>
  <p>${description}</p>
</body>
</html>`
}

// Допоміжна функція для відправки HTML-відповіді
function sendHtml(res, statusCode, html) {
  const bodyBuffer = Buffer.from(html, 'utf8')

  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': bodyBuffer.length,
    'X-Content-Type-Options': 'nosniff'
  })

  res.end(bodyBuffer)
}

function sendNotFound(res) {
  const html = createHtmlPage('Page Not Found', 'Page Not Found')
  sendHtml(res, 404, html)
}

function sendMethodNotAllowed(res) {
  const html = createHtmlPage('Method Not Allowed', 'Method Not Allowed')
  sendHtml(res, 405, html)
}

function sendBadRequest(res) {
  const html = createHtmlPage('Bad Request', 'Invalid form data')
  sendHtml(res, 400, html)
}

function sendServerError(res) {
  const html = createHtmlPage('Error 500', 'Server Error')
  sendHtml(res, 500, html)
}

// Основний обробник запитів
function requestHandler(req, res) {
  try {
    const parsedUrl = url.parse(req.url, true)
    const pathname = parsedUrl.pathname || '/'
    const method = req.method || 'GET'

    // 1) Підтримуємо тільки GET і POST, решта — 405
    if (method !== 'GET' && method !== 'POST') {
      return sendMethodNotAllowed(res)
    }

    // 2) Обробка GET-запитів
    if (method === 'GET') {
      if (pathname === '/') {
        const html = createHtmlPage('Home', 'Welcome to the Home Page')
        return sendHtml(res, 200, html)
      }

      if (pathname === '/about') {
        const html = createHtmlPage('About', 'Learn more about us')
        return sendHtml(res, 200, html)
      }

      if (pathname === '/contact') {
        const html = createHtmlPage('Contact', 'Get in touch')
        return sendHtml(res, 200, html)
      }

      // Неіснуючий маршрут
      return sendNotFound(res)
    }

    // 3) Обробка POST-запитів
    if (method === 'POST') {
      // Єдиний підтримуваний POST-роут — /submit
      if (pathname !== '/submit') {
        return sendNotFound(res)
      }

      let body = ''

      req.on('data', chunk => {
        body += chunk.toString()

        // Дуже простий захист від надто великих запитів
        if (body.length > 1e6) {
          req.socket.destroy()
        }
      })

      req.on('end', () => {
        try {
          const parsed = querystring.parse(body)
          const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
          const email = typeof parsed.email === 'string' ? parsed.email.trim() : ''

          if (!name || !email) {
            return sendBadRequest(res)
          }

          const responseHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Form Submitted</title>
</head>
<body>
  <h1>Form Submitted</h1>
  <p>Name: ${name}</p>
  <p>Email: ${email}</p>
</body>
</html>`

          return sendHtml(res, 200, responseHtml)
        } catch (err) {
          console.error('Error while processing POST /submit:', err)
          return sendServerError(res)
        }
      })

      return
    }

    // На всяк випадок (сюди не повинні дійти)
    return sendServerError(res)
  } catch (err) {
    console.error('Unexpected server error:', err)
    return sendServerError(res)
  }
}

// Створюємо HTTP сервер
const server = http.createServer(requestHandler)

// Тести очікують, що сервер ВЖЕ запущено на порту 3000 у server.mjs
const PORT = process.env.PORT || 3000

server.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`)
})

// Обов'язково експортуємо сервер для тестів
export { server }
