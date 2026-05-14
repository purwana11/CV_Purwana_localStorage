(function () {
  "use strict";

  var CV_DATA_URL = "cvdata.json";
  var THEME_KEY = "cv-theme";
  var APP_STATE_KEY = "cv-app-state-json";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function segmentHtml(seg) {
    if (!seg || typeof seg !== "object") return "";
    if (seg.type === "time") {
      return (
        '<time datetime="' +
        escapeHtml(seg.datetime || "") +
        '">' +
        escapeHtml(seg.label || "") +
        "</time>"
      );
    }
    if (seg.type === "text") return escapeHtml(seg.value || "");
    return "";
  }

  function renderPeriodeSegments(segments) {
    if (!Array.isArray(segments)) return "";
    return segments.map(segmentHtml).join("");
  }

  function loadThemePreference() {
    var t = localStorage.getItem(THEME_KEY);
    if (t === "dark" || t === "light") return t;
    try {
      var raw = localStorage.getItem(APP_STATE_KEY);
      if (!raw) return "light";
      var o = JSON.parse(raw);
      if (o && o.theme === "dark") return "dark";
      if (o && o.theme === "light") return "light";
    } catch (e) {}
    return "light";
  }

  function saveThemePreference(theme) {
    localStorage.setItem(THEME_KEY, theme === "dark" ? "dark" : "light");
  }

  var revealObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18 }
  );

  function wireReveal(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".reveal").forEach(function (el) {
      if (el.dataset.revealWired) return;
      el.dataset.revealWired = "1";
      revealObserver.observe(el);
    });
  }

  function renderNav(cv) {
    var ul = document.getElementById("mainNav");
    if (!ul || !cv.navItems) return;
    ul.innerHTML = cv.navItems
      .map(function (n) {
        return (
          '<li><a href="#' +
          escapeHtml(n.hash) +
          '">' +
          escapeHtml(n.label) +
          "</a></li>"
        );
      })
      .join("");
  }

  function renderHero(cv) {
    var p = cv.person || {};
    var tagline = document.getElementById("tagline");
    var list = document.getElementById("contactList");
    var img = document.getElementById("profilePhoto");
    var typingName = document.getElementById("typingName");

    if (typingName) {
      typingName.dataset.text = p.name || "";
    }
    if (tagline) tagline.textContent = p.role || "";

    if (img) {
      if (p.profileImage) img.src = p.profileImage;
      img.alt = p.profileImageAlt || p.name || "Foto profil";
    }

    if (!list) return;
    var chips = [];
    if (p.email) {
      chips.push(
        '<li><a class="chip" href="mailto:' + escapeHtml(p.email) + '">Email</a></li>'
      );
    }
    if (p.phoneE164) {
      chips.push(
        '<li><a class="chip" href="tel:' + escapeHtml(p.phoneE164) + '">Telepon</a></li>'
      );
    }
    if (p.location) {
      chips.push('<li><span class="chip">' + escapeHtml(p.location) + "</span></li>");
    }
    if (p.website) {
      var webLabel = /linkedin\.com/i.test(String(p.website)) ? "LinkedIn" : "Situs web";
      chips.push(
        '<li><a class="chip" href="' +
          escapeHtml(p.website) +
          '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(webLabel) +
          "</a></li>"
      );
    }
    list.innerHTML = chips.join("");
  }

  function renderMain(cv) {
    var main = document.getElementById("cvMain");
    if (!main) return;

    var html = [];

    html.push(
      '<section id="ringkasan" class="section card full reveal">' +
        "<h2>" +
        escapeHtml(cv.ringkasan && cv.ringkasan.heading ? cv.ringkasan.heading : "Ringkasan") +
        "</h2>" +
        '<p class="ringkasan-text">' +
        escapeHtml(cv.ringkasan && cv.ringkasan.text ? cv.ringkasan.text : "") +
        "</p>" +
        "</section>"
    );

    var pend = cv.pendidikan || { heading: "Pendidikan", caption: "", rows: [] };
    html.push(
      '<section id="pendidikan" class="section card reveal">' +
        "<h2>" +
        escapeHtml(pend.heading || "Pendidikan") +
        "</h2>" +
        (pend.caption ? '<p class="meta section-caption">' + escapeHtml(pend.caption) + "</p>" : "") +
        '<div class="timeline">' +
        (Array.isArray(pend.rows)
          ? pend.rows
              .map(function (row) {
                var periode = renderPeriodeSegments(row.periodeSegments);
                return (
                  '<article class="item"><h3>' +
                  escapeHtml(row.institusi) +
                  '</h3><p class="meta">' +
                  escapeHtml(row.jenjang || "") +
                  (periode ? " · " + periode : "") +
                  '</p><p class="item-text">' +
                  escapeHtml(row.program || "") +
                  "</p></article>"
                );
              })
              .join("")
          : "") +
        "</div></section>"
    );

    var peng = cv.pengalaman || { heading: "Pengalaman Kerja", items: [] };
    var pengBody =
      '<section id="pengalaman" class="section card reveal">' +
      "<h2>" +
      escapeHtml(peng.heading || "Pengalaman Kerja") +
      "</h2>";
    (Array.isArray(peng.items) ? peng.items : []).forEach(function (item) {
      var mulai = item.mulai && item.mulai.label ? item.mulai.label : "";
      var selesai = item.selesai && item.selesai.label ? item.selesai.label : "";
      var range = mulai && selesai ? mulai + " – " + selesai : mulai || selesai;
      var poinHtml = "";
      if (Array.isArray(item.poin) && item.poin.length) {
        poinHtml =
          '<ul class="pengalaman-list">' +
          item.poin
            .map(function (po) {
              return "<li>" + escapeHtml(po) + "</li>";
            })
            .join("") +
          "</ul>";
      }
      pengBody +=
        '<article class="item"><h3>' +
        escapeHtml(item.judul) +
        '</h3><p class="meta">' +
        escapeHtml(range) +
        "</p>" +
        poinHtml +
        "</article>";
    });
    pengBody += "</section>";
    html.push(pengBody);

    var port = cv.portofolio || { heading: "Proyek", items: [] };
    html.push(
      '<section id="portofolio" class="section card full reveal">' +
        "<h2>" +
        escapeHtml(port.heading || "Proyek") +
        "</h2>" +
        '<div class="timeline">' +
        (Array.isArray(port.items)
          ? port.items
              .map(function (it) {
                var desc =
                  typeof it.deskripsi === "string" && it.deskripsi
                    ? '<p class="item-text">' + escapeHtml(it.deskripsi) + "</p>"
                    : "";
                var href = it.linkHref ? String(it.linkHref) : "";
                var trivial = !href || href === "#" || href === "#portofolio";
                var link =
                  !trivial && it.linkText
                    ? '<p class="item-link"><a href="' +
                      escapeHtml(href) +
                      '" target="_blank" rel="noopener noreferrer">' +
                      escapeHtml(it.linkText) +
                      "</a></p>"
                    : "";
                return (
                  '<article class="item"><h3>' + escapeHtml(it.judul) + "</h3>" + desc + link + "</article>"
                );
              })
              .join("")
          : "") +
        "</div></section>"
    );

    var ket = cv.keterampilan || { heading: "Kemampuan", items: [] };
    var ketBody =
      '<section id="keterampilan" class="section card reveal">' +
      "<h2>" +
      escapeHtml(ket.heading || "Kemampuan") +
      "</h2>";
    (Array.isArray(ket.items) ? ket.items : []).forEach(function (it) {
      ketBody += '<div class="skill-block">';
      ketBody += '<p class="skill-block-label">' + escapeHtml(it.judul || "") + "</p>";
      if (Array.isArray(it.tags) && it.tags.length) {
        ketBody +=
          '<ul class="skills">' +
          it.tags
            .map(function (t) {
              return "<li>" + escapeHtml(t) + "</li>";
            })
            .join("") +
          "</ul>";
      } else if (it.deskripsi) {
        ketBody += '<p class="item-text">' + escapeHtml(it.deskripsi) + "</p>";
      }
      ketBody += "</div>";
    });
    ketBody += "</section>";
    html.push(ketBody);

    var ser = cv.sertifikasi || { heading: "Pelatihan & Sertifikasi", items: [] };
    html.push(
      '<section id="sertifikasi" class="section card reveal">' +
        "<h2>" +
        escapeHtml(ser.heading || "Pelatihan & Sertifikasi") +
        "</h2>" +
        '<div class="timeline">' +
        (Array.isArray(ser.items)
          ? ser.items
              .map(function (it) {
                var meta =
                  it.tahun || it.datetime
                    ? '<p class="meta">' + escapeHtml(it.tahun || it.datetime) + "</p>"
                    : "";
                return (
                  '<article class="item item--cert"><p class="cert-title">' +
                  escapeHtml(it.nama) +
                  "</p>" +
                  meta +
                  "</article>"
                );
              })
              .join("")
          : "") +
        "</div></section>"
    );

    var kon = cv.kontak || { heading: "Kontak", intro: "" };
    html.push(
      '<section id="kontak" class="section card full reveal">' +
        "<h2>" +
        escapeHtml(kon.heading || "Kontak") +
        "</h2>" +
        (kon.intro ? '<p class="item-text kontak-intro">' + escapeHtml(kon.intro) + "</p>" : "") +
        '<ul id="kontakList" class="contact-list contact-list--kontak"></ul>' +
        "</section>"
    );

    main.innerHTML = html.join("");

    var kontakList = document.getElementById("kontakList");
    var person = cv.person || {};
    if (kontakList) {
      var kChips = [];
      if (person.email) {
        kChips.push(
          '<li><a class="chip" href="mailto:' + escapeHtml(person.email) + '">' + escapeHtml(person.email) + "</a></li>"
        );
      }
      if (person.phoneDisplay || person.phoneE164) {
        var label = person.phoneDisplay || person.phoneE164;
        kChips.push(
          '<li><a class="chip" href="tel:' +
            escapeHtml(person.phoneE164 || "") +
            '">' +
            escapeHtml(label) +
            "</a></li>"
        );
      }
      if (person.address) {
        kChips.push('<li><span class="chip">' + escapeHtml(person.address) + "</span></li>");
      }
      kontakList.innerHTML = kChips.join("");
    }
  }

  function renderMetaAndFooter(cv) {
    if (cv.documentTitle) document.title = cv.documentTitle;
    var meta = document.getElementById("metaDescription");
    if (meta && cv.metaDescription) meta.setAttribute("content", cv.metaDescription);

    var foot = document.getElementById("footerLine");
    if (foot && cv.footer) {
      var y = typeof cv.footer.year === "number" ? cv.footer.year : new Date().getFullYear();
      foot.innerHTML =
        "&copy; " +
        escapeHtml(String(y)) +
        " " +
        escapeHtml(cv.footer.text || "") +
        "";
    }
  }

  function showCvError(message) {
    var err = document.getElementById("cvLoadError");
    var main = document.getElementById("cvMain");
    if (err) {
      err.textContent = message;
      err.hidden = false;
    }
    if (main) {
      main.innerHTML =
        '<p class="cv-loading">Gagal memuat <code>cvdata.json</code>. Pastikan halaman dibuka lewat server lokal (misalnya Live Server), bukan skema <code>file://</code>, agar <code>fetch</code> berjalan.</p>';
    }
  }

  function initTyping() {
    var typingName = document.getElementById("typingName");
    if (!typingName) return;
    var fullText = typingName.dataset.text || "";
    if (!fullText) return;

    var charIndex = 0;
    var isDeleting = false;
    var typeSpeed = 95;
    var deleteSpeed = 60;
    var pauseAfterType = 1200;
    var pauseAfterDelete = 400;

    function typingLoop() {
      typingName.textContent = fullText.slice(0, charIndex);

      if (!isDeleting && charIndex < fullText.length) {
        charIndex += 1;
        setTimeout(typingLoop, typeSpeed);
        return;
      }

      if (!isDeleting && charIndex === fullText.length) {
        isDeleting = true;
        setTimeout(typingLoop, pauseAfterType);
        return;
      }

      if (isDeleting && charIndex > 0) {
        charIndex -= 1;
        setTimeout(typingLoop, deleteSpeed);
        return;
      }

      isDeleting = false;
      setTimeout(typingLoop, pauseAfterDelete);
    }

    typingName.textContent = "";
    setTimeout(typingLoop, 350);
  }

  var body = document.body;
  var themeToggle = document.getElementById("themeToggle");
  var savedTheme = loadThemePreference();

  if (savedTheme === "dark") {
    body.classList.add("dark");
    if (themeToggle) themeToggle.textContent = "Mode Terang";
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      body.classList.toggle("dark");
      var isDark = body.classList.contains("dark");
      themeToggle.textContent = isDark ? "Mode Terang" : "Mode Gelap";
      saveThemePreference(isDark ? "dark" : "light");
    });
  }

  wireReveal(document);

  fetch(CV_DATA_URL)
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (cv) {
      renderMetaAndFooter(cv);
      renderNav(cv);
      renderHero(cv);
      renderMain(cv);
      initTyping();
      var cvMain = document.getElementById("cvMain");
      wireReveal(cvMain || document);
    })
    .catch(function () {
      showCvError(
        "Tidak dapat memuat berkas cvdata.json. Gunakan server HTTP (bukan membuka file langsung dari disk) lalu muat ulang halaman."
      );
    });
})();
