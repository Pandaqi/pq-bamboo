# Hugo

The package ships one shortcode in `dist/hugo/_shortcodes/bamboo.html`. It builds the markup for you and passes the options through.

```html
{{< bamboo caption="Try changing the number" >}}
say "hello"
now x means 5
say x * 2
{{< /bamboo >}}
```

The code between the tags goes into the textarea as-is, including indentation. That matters, because indentation is how Bamboo knows where a block ends.

## Parameters

| Parameter | Default | |
| --- | --- | --- |
| `caption` | | Shown under the figure. |
| `disabled` | | Features to switch off, comma separated. |
| `folded` | `false` | Start folded. |
| `fblog`, `fbresult`, `fbkeyword`, `fbvalue`, `fbparser`, `fbcomment` | `true` | Feedback toggles. |

For example, a folded exercise with only the output visible:

```html
{{< bamboo folded="true" fbkeyword="false" fbvalue="false" fbparser="false" fbcomment="false" >}}
say "your turn"
{{< /bamboo >}}
```

## Installing it

Mount the package's Hugo folder into your layouts, or copy `dist/hugo` into your theme:

```toml
[[module.mounts]]
    source = "node_modules/@pandaqi/pq-bamboo/dist/hugo"
    target = "layouts"
```

## The worker in Hugo

The shortcode does not build the worker. Add it to your asset pipeline and tell the library where it is:

```html
{{ $worker := resources.Get "js/pq-bamboo/worker.ts" | js.Build "js/pq-bamboo.worker.js" | fingerprint }}
<script>window.PQ_BAMBOO_WORKER_URL = "{{ $worker.RelPermalink }}";</script>
```

`window.PQ_BAMBOO_WORKER_URL` wins over `Config.workerURL`, so a fingerprinted filename keeps working.
