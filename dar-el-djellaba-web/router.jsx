import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const RouterContext = createContext({
  pathname: '/',
  search: '',
  state: null,
  params: {},
  navigate: () => {},
})

export function BrowserRouter({ children }) {
  const [loc, setLoc] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    state: window.history.state?.usr ?? null,
  }))

  useEffect(() => {
    const onPop = () => {
      setLoc({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
        state: window.history.state?.usr ?? null,
      })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to, options = {}) => {
    const target = typeof to === 'string' ? to : '/'
    const usr = options?.state ?? null
    if (options?.replace) {
      window.history.replaceState({ usr }, '', target)
    } else {
      window.history.pushState({ usr }, '', target)
    }
    const qIdx = target.indexOf('?')
    const nextPath = qIdx >= 0 ? target.slice(0, qIdx) || '/' : target || '/'
    const nextSearch = qIdx >= 0 ? target.slice(qIdx) : ''
    setLoc({ pathname: nextPath, search: nextSearch, state: usr })
  }, [])

  return (
    <RouterContext.Provider value={{ ...loc, params: {}, navigate }}>
      {children}
    </RouterContext.Provider>
  )
}

function matchPath(pattern, pathname) {
  if (pattern === pathname) return {}
  const pParts = pattern.split('/').filter(Boolean)
  const aParts = pathname.split('/').filter(Boolean)
  if (pParts.length !== aParts.length) return null
  const params = {}
  for (let i = 0; i < pParts.length; i++) {
    if (pParts[i].startsWith(':')) {
      params[pParts[i].slice(1)] = aParts[i]
    } else if (pParts[i] !== aParts[i]) {
      return null
    }
  }
  return params
}

export function Routes({ children }) {
  const ctx = useContext(RouterContext)
  const list = Array.isArray(children) ? children : [children]
  for (const child of list) {
    if (!child || !child.props) continue
    const params = matchPath(child.props.path, ctx.pathname)
    if (params) {
      return (
        <RouterContext.Provider value={{ ...ctx, params }}>
          {child.props.element}
        </RouterContext.Provider>
      )
    }
  }
  return null
}

export function Route() {
  return null
}

export function Link({ to, children, className = '', onClick, ...rest }) {
  const { navigate } = useContext(RouterContext)
  const handleClick = (e) => {
    if (onClick) onClick(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  )
}

export function useNavigate() {
  return useContext(RouterContext).navigate
}

export function useLocation() {
  const { pathname, search, state } = useContext(RouterContext)
  return { pathname, search, state }
}

export function useParams() {
  return useContext(RouterContext).params
}
