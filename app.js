(() => {
  const D = window.SITE, S = D.settings, root = document.documentElement;
  const single = root.dataset.single === "1";
  // YouTube refuses to play inside a file opened from disk, so there we open youtube.com instead
  const canEmbed = location.protocol.startsWith("http") && !single;
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const T = {
    sq: { watch: "Shiko episodin", empty: "Asnjë episod nuk përputhet. Provo emrin e të ftuarit.", found: "Rezultate për", alleps: "Të gjitha *episodet*", clips: "Klipe nga ky episod", full: "Episodi i plotë", play: "Luaj", src: "Burimi", whole: "Shiko episodin e plotë", other: "Lajme *të tjera*", more: "Shfaq më shumë", next: "Episodi i ri: e diel,", at: "ora", d: "ditë", h: "orë", m: "min", now: "Episodi i ri del tani", back: "Të gjitha lajmet",
          pause: "Ndalo lëvizjen", run: "Vazhdo lëvizjen", sopen: "Kërko episode", sclose: "Mbyll kërkimin", mon: ["janar","shkurt","mars","prill","maj","qershor","korrik","gusht","shtator","tetor","nëntor","dhjetor"], nt: "hapet në dritare të re" },
    en: { watch: "Watch the episode", empty: "No episode matches. Try the guest’s name.", found: "Results for", alleps: "All *episodes*", clips: "Clips from this episode", full: "Full episode", play: "Play", src: "Source", whole: "Watch the full episode", other: "More *news*", more: "Show more", next: "New episode: Sunday,", at: "at", d: "d", h: "h", m: "min", now: "The new episode is out now", back: "All news",
          pause: "Pause", run: "Play", sopen: "Search episodes", sclose: "Close search", mon: ["January","February","March","April","May","June","July","August","September","October","November","December"], nt: "opens in a new window" }
  };
  const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } };
  let lang = store.get("lang") === "en" ? "en" : "sq", current = null, playing = null;
  const t = k => T[lang][k], L = o => o?.[lang]?.length ? o[lang] : o?.sq ?? "", name = e => { const n = [].concat(L(e.name)); return [n[0] || "", n[1] || ""] };
  const day = s => { const [y, m, d] = s.slice(0, 10).split("-"); return `${+d} ${t("mon")[m - 1]} ${y}` };
  const ytUrl = id => "https://www.youtube.com/watch?v=" + id;
  const mix = x => esc(x).replace(/\*([^*]+)\*/g, '<span class="out">$1</span>');
  const tri = `<svg class="tri" viewBox="0 0 60 68" aria-hidden="true"><path d="M4 4l52 30L4 64z"/></svg>`;
  function cover(e, tag = "span", attr = "", big = false) {
    const n = name(e);
    return `<${tag} class="pic" ${attr}><img src="${esc(e.photo || "foto/pa-foto.jpg")}" alt="" width="1280" height="720"${big ? "" : ' loading="lazy"'}>${e.photo ? "" : `<span class="nm"><span>${esc(n[0])}</span>${n[1] ? `<span class="out">${esc(n[1])}</span>` : ""}</span>`}${big ? tri : ""}</${tag}>`;
  }
  const epLink = e => `episodet.html?v=${e.id}`;
  const newsLink = n => n.link && !n.body ? `href="${esc(n.link)}" target="_blank" rel="noopener"` : `href="lajme.html?a=${esc(n.slug)}"`;
  const epOf = n => D.episodes.find(e => e.id === n.episode), pho = n => n.photo || epOf(n)?.photo || (n.episode ? "foto/pa-foto.jpg" : "");
  const byDate = [...D.news].sort((a, b) => b.date.localeCompare(a.date));
  const newsMeta = n => `<span class="meta"><time datetime="${esc(n.date)}">${day(n.date)}${n.date.length > 10 ? ", " + n.date.slice(11, 16) : ""}</time>${n.episode && epOf(n) ? `<br>${esc(name(epOf(n)).join(" ").trim())}` : n.source ? `<br>${t("src")}: ${esc(n.source)}` : ""}</span>`;
  const epMeta = e => `<span class="meta"><time datetime="${e.date}">${day(e.date)}</time>, ${esc(e.length)} ${t("m")}</span>`;

  function play(box, id, title, focus, start) {
    if (!canEmbed) { window.open(ytUrl(id) + (start ? `&t=${+start}s` : ""), "_blank", "noopener"); return false }
    playing = id;
    box.innerHTML = `<div class="pic"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&hl=${lang}${start ? "&start=" + +start : ""}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    if (focus) $("iframe", box).focus();
    return true;
  }

  function home() {
    const e = D.episodes[0], box = $("#hero-video");
    if (!$("iframe", box)) {
      box.innerHTML = cover(e, "button", `type="button" aria-label="${esc(t("play") + ": " + L(e))}"`, true);
      $("button", box).onclick = () => play(box, e.id, e.sq, true);
    }
    $("#hero-title").innerHTML = mix(e.headline ? L(e.headline) : `${name(e)[0]} *${name(e)[1]}*`);
    $("#hero-date").textContent = `${day(e.date)}, ${e.length} ${t("m")}`;
    $("#hero-go").href = epLink(e);
    $("#home-eps").innerHTML = D.episodes.slice(1, 6).map(e => `<li><a class="row" href="${epLink(e)}">${cover(e)}<div><h3>${esc(name(e).join(" ").trim())}</h3><p>${esc(L(e))}</p>${epMeta(e)}</div></a></li>`).join("");
    ticker();
    tick();
  }

  // home page news: slides by itself, the newest story stays longest
  let slide = null;
  function ticker() {
    clearTimeout(slide?.timer);
    const ul = $("#home-news"), win = ul.parentElement, btn = $("#news-pause");
    const from = Date.now() - S.newsDays * 864e5, fresh = byDate.filter(n => new Date(n.date).getTime() >= from);
    const list = fresh.length > 2 ? fresh : byDate.slice(0, 3);
    ul.innerHTML = list.map((n, i) => `<li data-i="${i}"><a class="item" ${newsLink(n)}><img src="${esc(n.crop || pho(n))}" style="--px:${+(n.focus ?? 50)}%" alt="" width="300" height="300"><div><h3>${esc(L(n))}</h3>${newsMeta(n)}</div></a></li>`).join("");
    const me = slide = { timer: 0, busy: false, stop: slide?.stop ?? matchMedia("(prefers-reduced-motion:reduce)").matches };
    const seen = () => Math.round(win.clientHeight / ul.firstElementChild.offsetHeight) || list.length;
    const clip = () => [...ul.children].forEach((li, i) => li.inert = i >= seen());
    const plan = () => { clearTimeout(me.timer); me.timer = setTimeout(() => go(1), (ul.firstElementChild.dataset.i === "0" ? S.newsFirst : S.newsNext) * 1000) };
    const label = () => { btn.setAttribute("aria-pressed", me.stop); btn.setAttribute("aria-label", t(me.stop ? "run" : "pause")) };
    async function go(dir, byHand) {
      if (me !== slide) return;
      if (!byHand && (me.stop || document.hidden || !win.offsetParent || win.matches(":hover") || win.contains(document.activeElement))) return plan();
      if (me.busy) return;
      me.busy = true;
      const h = ul.firstElementChild.offsetHeight, opt = { duration: matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 650, easing: "cubic-bezier(.6,0,.2,1)" };
      if (dir < 0) ul.prepend(ul.lastElementChild);
      [...ul.children].forEach(li => li.inert = false);
      await ul.animate(dir > 0 ? [{ transform: "none" }, { transform: `translateY(${-h}px)` }] : [{ transform: `translateY(${-h}px)` }, { transform: "none" }], opt).finished;
      if (dir > 0) ul.append(ul.firstElementChild);
      me.busy = false; clip(); plan();
    }
    $("#news-ctl").hidden = list.length <= seen();
    if ($("#news-ctl").hidden) return;
    $("#news-up").onclick = () => go(-1, true);
    $("#news-down").onclick = () => go(1, true);
    btn.onclick = () => { me.stop = !me.stop; label() };
    clip(); label(); plan();
  }

  function episodes() {
    current = D.episodes.find(e => e.id === param("v")) || D.episodes[0];
    const e = current, box = $("#watch-video");
    const keep = $("iframe", box) && box.dataset.ep === e.id;
    if (!keep) {
      box.dataset.ep = e.id; playing = null;
      box.innerHTML = cover(e, "button", `type="button" aria-label="${esc(t("play") + ": " + L(e))}"`, true);
      $("button", box).onclick = () => { play(box, e.id, e.sq, true); mark() };
    }
    $("#watch-meta").innerHTML = epMeta(e);
    $("#watch-title").innerHTML = mix(name(e)[1] ? `${name(e)[0]} *${name(e)[1]}*` : name(e)[0]);
    $("#watch-sub").textContent = L(e);
    const seen = new Set(), nm = x => name(x).join(" ").trim(), panel = $("#guests");
    panel.innerHTML = D.episodes.filter(x => x === e || nm(x) !== nm(e)).filter(x => !seen.has(nm(x)) && seen.add(nm(x))).map(x => `<a href="${epLink(x)}"${x === e ? ' aria-current="true"' : ""}>${esc(nm(x))}</a>`).join("");
    const cur = $("[aria-current]", panel);
    panel.scrollTop = cur.offsetTop - panel.clientHeight / 2; panel.scrollLeft = cur.offsetLeft - 20;
    const list = [[e.id, e.length, null], ...(e.clips || [])];
    $("#watch-clips").innerHTML = list.map(c => `<button type="button" data-id="${c[0]}"><span>${c[1]}</span><span ${c[2] ? 'lang="sq"' : ""}>${esc(c[2] || t("full"))}</span></button>`).join("");
    const mark = () => $$("#watch-clips button").forEach(b => b.dataset.id === playing ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    $$("#watch-clips button").forEach(b => b.onclick = () => { if (play(box, b.dataset.id, b.innerText)) { mark(); box.scrollIntoView({ block: "center" }) } });
    $("#watch-clips").hidden = !e.clips?.length;
    mark(); grid();
  }
  const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’]/g, "'");
  let shown = 12;
  function grid() {
    const raw = $(".sfield input").value.trim(), q = plain(raw);
    $(".watch").hidden = $("#guests").hidden = !!q;
    $("#eps-h").innerHTML = q ? `${t("found")} <span class="out">${esc(raw)}</span>` : mix(t("alleps"));
    const hit = D.episodes.filter(e => plain([e.sq, e.en, e.role?.sq, e.role?.en, ...(e.guest || []), ...(e.name?.sq || []), ...(e.name?.en || []), ...(e.clips || []).map(c => c[2])].join(" ")).includes(q));
    $("#more").hidden = hit.length <= shown;
    $("#cards").innerHTML = hit.slice(0, shown).map(e => `<li><a class="card" href="${epLink(e)}">${cover(e)}<h3>${esc(name(e).join(" ").trim())}</h3><p>${esc(L(e))}</p>${epMeta(e)}</a></li>`).join("");
    $("#none").textContent = hit.length ? "" : t("empty");
  }

  function news() {
    const a = D.news.find(n => (n.body || !n.link) && n.slug === param("a"));
    const row = n => `<a class="story" ${newsLink(n)}>${newsMeta(n)}<h2>${esc(L(n))}</h2>${pho(n) ? `<picture class="th">${n.crop ? `<source media="(max-width:760px)" srcset="${esc(n.crop)}">` : ""}<img src="${esc(pho(n))}" style="--px:${+(n.focus ?? 50)}%" alt="" width="404" height="227"></picture>` : ""}</a>`;
    const out = $("#stories");
    if (!a) {
      const top = D.news.find(n => n.lead) || byDate[0];
      out.innerHTML = `<a class="first" ${newsLink(top)}><span class="th"><img src="${esc(pho(top))}" alt="" width="1280" height="720">${top.episode ? tri : ""}</span><div><h2>${esc(L(top))}</h2>${newsMeta(top)}</div></a>` + byDate.filter(n => n !== top).map(row).join("");
      return;
    }
    const e = epOf(a), title = esc(L(a));
    out.innerHTML = `<article class="article"><h2>${title}</h2>${newsMeta(a)}<div id="art-video">${a.clip ? `<button type="button" class="pic" aria-label="${esc(t("play"))}: ${title}"><img src="${esc(pho(a))}" alt="" width="1280" height="720">${tri}</button>` : pho(a) ? `<img src="${esc(pho(a))}" alt="">` : ""}</div>${[].concat(L(a.body)).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("")}${e ? `<a class="go" href="${epLink(e)}">${t("whole")}: ${esc(name(e).join(" "))}</a>` : ""}</article>
      <h2 class="h more-h">${mix(t("other"))}</h2>` + byDate.filter(n => n !== a).slice(0, 3).map(row).join("");
    const box = $("#art-video"), btn = $("button", box);
    if (btn) btn.onclick = () => play(box, a.clip, L(a), true, a.start);
  }
  function about() {}

  // guests: one entry per person, taken from the episodes, newest first
  function guests() {
    const all = new Map();
    D.episodes.forEach(e => {
      if (e.guest === false) return;
      const n = Array.isArray(e.guest) ? e.guest.join(" ") : name(e).join(" ").trim();
      all.has(n) ? all.get(n).eps.push(e) : all.set(n, { n, eps: [e] });
    });
    $("#people").innerHTML = [...all.values()].map(g => {
      const e = g.eps[0], w = g.n.split(" "), ini = (w[0][0] + (w[1]?.[0] || "")).toUpperCase();
      return `<li><a href="${epLink(e)}"><span class="face${e.portrait ? "" : " none"}">${e.portrait ? `<img src="${esc(e.portrait)}" alt="" width="420" height="420" loading="lazy">` : `<span class="out" aria-hidden="true">${esc(ini)}</span>`}<span class="pb">${tri}</span></span><h2>${esc(g.n)}</h2><span class="meta">${e.role ? esc(L(e.role)) + "<br>" : ""}${g.eps.map(x => day(x.date)).join("<br>")}</span><span class="vh"> ${t("watch")}</span></a></li>`;
    }).join("");
  }

  // date of the next Sunday episode, in Tirana time whatever the visitor's own time zone
  function tick() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tirane", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, +x.value]));
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
    let add = (7 - d.getUTCDay()) % 7;
    if (!add && p.hour > S.showHour) add = 7;
    d.setUTCDate(d.getUTCDate() + add);
    $("#next").textContent = `${t("next")} ${d.getUTCDate()} ${t("mon")[d.getUTCMonth()]}, ${t("at")} ${S.showHour}:00`;
  }

  let route = null;
  const param = k => new URLSearchParams(single ? (route || "").split("?")[1] || "" : location.search).get(k);
  const pageName = () => single ? (route || "index.html").split(/[?#]/)[0].replace(".html", "") : document.body.dataset.page;
  const draw = { index: home, episodet: episodes, lajme: news, rreth: about, "te-ftuarit": guests };
  function render() {
    root.lang = lang;
    $$("[data-en]").forEach(el => { el.dataset.sq ??= el.innerHTML; el.innerHTML = lang === "en" ? mix(el.dataset.en) : el.dataset.sq });
    $$("[data-en-label]").forEach(el => { el.dataset.sqLabel ??= el.getAttribute("aria-label"); el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.sqLabel) });
    $$("[data-en-ph]").forEach(el => { el.dataset.sqPh ??= el.placeholder; el.placeholder = lang === "en" ? el.dataset.enPh : el.dataset.sqPh });
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    const pg = pageName();
    if (single) $$("main").forEach(m => m.hidden = m.dataset.page !== pg);
    document.body.dataset.page = pg; $$(".title").forEach(x => x.hidden = x.dataset.for !== pg);
    $$("nav a").forEach(a => { const h = a.getAttribute("href"); h === pg + ".html" ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current") });
    document.title = lang === "en" ? { index: "Grida Duma Podcast", episodet: "Episodes | Grida Duma Podcast", lajme: "News | Grida Duma Podcast", rreth: "About | Grida Duma Podcast", "te-ftuarit": "Our guests | Grida Duma Podcast" }[pg] : { index: "Grida Duma Podcast", episodet: "Episodet | Grida Duma Podcast", lajme: "Lajme | Grida Duma Podcast", rreth: "Rreth nesh | Grida Duma Podcast", "te-ftuarit": "Të ftuarit tanë | Grida Duma Podcast" }[pg];
    if (pg !== "episodet" && document.body.classList.contains("srch")) search(false);
    draw[pg]();
    const art = pg === "lajme" && D.news.find(n => (n.body || !n.link) && n.slug === param("a"));
    if (art) document.title = L(art) + " | Grida Duma Podcast";
    if (pg === "episodet" && param("v")) document.title = name(current).join(" ").trim() + " | Grida Duma Podcast";
    $$('a[target="_blank"]:not([aria-label])').forEach(a => { let s = $(".vh", a); if (!s) { s = document.createElement("span"); s.className = "vh"; a.append(s) } s.textContent = ` (${t("nt")})` });
  }
  $$(".lang button").forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set("lang", lang); render() });
  $$("[data-set]").forEach(a => a.href = a.dataset.set === "whatsapp" ? "https://wa.me/" + S.whatsapp : S[a.dataset.set]);
  const menu = $("#menu");
  $$(".burger").forEach(b => b.onclick = () => menu.showModal());
  $(".close").onclick = () => menu.close();
  menu.addEventListener("click", e => { if (e.target === menu || e.target.closest("nav a")) menu.close() });
  // search lives in the header, on the episodes page only
  const fields = $$(".sfield input");
  const search = (on, from) => {
    document.body.classList.toggle("srch", on);
    $$(".sbtn").forEach(b => { b.setAttribute("aria-expanded", on); b.setAttribute("aria-label", t(on ? "sclose" : "sopen")) });
    if (on) $(".sfield input", from.closest(".wrap")).focus();
    else if (fields[0]?.value) { fields.forEach(f => f.value = ""); shown = 12; if (pageName() === "episodet") grid() }
  };
  $$(".sbtn").forEach(b => b.onclick = () => search(!document.body.classList.contains("srch"), b));
  fields.forEach(f => {
    f.addEventListener("input", () => {
      const first = !fields.some(x => x !== f && x.value);
      fields.forEach(x => x.value = f.value); shown = 12; grid();
      if (f.closest("#bar") && first) scrollTo({ top: $(".top").offsetHeight - 40, behavior: "instant" });
    });
    f.addEventListener("keydown", e => { if (e.key === "Escape") { search(false); $(".sbtn", f.closest(".wrap")).focus() } });
  });
  $("#more")?.addEventListener("click", () => { const at = shown; shown += 12; grid(); $$("#cards a")[at]?.focus() });
  const hashPage = () => { const h = decodeURIComponent(location.hash.slice(1)); return /^(index|episodet|lajme|rreth|te-ftuarit)\.html/.test(h) ? h : null };
  function show(h, y) {
    route = h; menu.close(); render();
    const id = h?.split("#")[1];
    id && !y ? document.getElementById(id).scrollIntoView() : scrollTo({ top: y, behavior: "instant" });
  }
  if (single) {
    route = hashPage();
    try { history.scrollRestoration = "manual" } catch {}
    addEventListener("popstate", e => show(hashPage(), e.state?.y || 0));
  }
  if (single) document.addEventListener("click", e => {
    const a = e.target.closest("a"), h = a?.getAttribute("href");
    if (!h || !/^(index|episodet|lajme|rreth|te-ftuarit)\.html/.test(h)) return;
    e.preventDefault();
    try { history.replaceState({ y: scrollY }, ""); history.pushState({ y: 0 }, "", "#" + h) } catch {}
    show(h, 0);
  });
  // small header: comes back as soon as you scroll up, leaves when you scroll down
  const bar = $("#bar"); let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = Math.max(0, scrollY), d = y - lastY;
    if (bar.contains(document.activeElement) && document.body.classList.contains("srch")) { lastY = y; return }
    if (Math.abs(d) < 6 && y > 240) return;
    const on = y > 240 && d < 0;
    bar.classList.toggle("on", on); bar.inert = !on; lastY = y;
  }, { passive: true });
  addEventListener("pageshow", e => { if (e.persisted) { lang = store.get("lang") === "en" ? "en" : "sq"; render() } });
  render();
})();
