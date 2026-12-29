/** Test plugin pratinjau recent apps. */
import { hideRecentsPreview } from '../../plugins/with-hidden-recents-preview'

const ACTIVITY = `import android.os.Build

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }
}
`

it('mematikan pratinjau sesudah onCreate, hanya di Android 13+', () => {
  expect(hideRecentsPreview(ACTIVITY)).toMatch(
    /super\.onCreate\(null\)\n\s+if \(Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.TIRAMISU\) \{\n\s+setRecentsScreenshotEnabled\(false\)/,
  )
})

it('tidak menyisipkan dua kali', () => {
  const once = hideRecentsPreview(ACTIVITY)

  expect(hideRecentsPreview(once)).toBe(once)
})

it.each(['class MainActivity', ACTIVITY.replace('import android.os.Build\n', '')])(
  'menghentikan prebuild bila templat tidak dikenali',
  (source) => {
    expect(() => hideRecentsPreview(source)).toThrow('MainActivity tidak dikenali')
  },
)
