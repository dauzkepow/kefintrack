/** Status "isi aplikasi sedang tertutup kunci", agar dialog tidak muncul di atas kunci. */
import { createContext } from 'react'

/** `true` selama isi ditutupi. Diisi gerbang kunci; di luar gerbang selalu `false`. */
export const CoveredContext = createContext(false)
