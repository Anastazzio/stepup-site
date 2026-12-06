/*
  STEP UP — Pricing page renderer
  Reads /content/pricing-en.json or /content/pricing-el.json (edited via the
  /admin CMS panel) and renders the pricing-specific discount notice plus the
  drop-in box and price-block tier groups into the placeholders left in
  pricing/index.html and el/pricing/index.html.
*/
(function () {
  var lang = window.STEPUP_LANG === "el" ? "el" : "en";
  var jsonUrl = "/content/pricing-" + lang + ".json";

  var noticeHost = document.getElementById("pricing-discount-notice");
  var listHost = document.getElementById("pricing-list");
  if (!noticeHost && !listHost) return;

  fetch(jsonUrl, { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("pricing json not found");
      return r.json();
    })
    .then(function (data) {
      renderDiscountNotice(data.discount_notice || {});
      renderGroups(Array.isArray(data.groups) ? data.groups : [], data);
      renderPayOnline("pricing-pay-top", data);
      renderPayOnline("pricing-pay-bottom", data);
    })
    .catch(function () {
      /* leave whatever static markup (if any) was already in the page */
    });

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function renderDiscountNotice(notice) {
    if (!noticeHost) return;
    noticeHost.innerHTML = "";
    noticeHost.appendChild(el("div", "badge", notice.badge || "%"));

    var text = document.createElement("div");
    var h3 = document.createElement("h3");
    h3.textContent = notice.title || "";
    text.appendChild(h3);
    if (notice.text) {
      var p = document.createElement("p");
      p.textContent = notice.text;
      text.appendChild(p);
    }
    noticeHost.appendChild(text);
  }

  function renderRow(row) {
    row = row || {};
    var rowEl = el("div", "price-row" + (row.tbd ? " tbd" : "") +
      (row.badge_tone === "deal" ? " price-row--deal" : ""));
    var qNum = el("span", "q-num", row.qty || "");
    qNum.setAttribute("aria-hidden", "true");
    rowEl.appendChild(qNum);

    var nameSpan = el("span", "p-name");
    nameSpan.appendChild(document.createTextNode(row.name || ""));
    if (row.badge) {
      nameSpan.appendChild(el("span",
        "pricing-label pricing-label--" + (row.badge_tone === "deal" ? "deal" : "flexible"),
        row.badge));
    }
    if (row.rule) {
      nameSpan.appendChild(el("span",
        "pricing-label pricing-label--" + (row.rule_tone === "with" ? "with" : "none"),
        row.rule));
    }
    if (row.note) {
      var small = document.createElement("small");
      small.textContent = row.note;
      nameSpan.appendChild(small);
    }
    rowEl.appendChild(nameSpan);

    rowEl.appendChild(el("span", "p-amt", row.amount || ""));
    return rowEl;
  }

  function renderGroups(groups, data) {
    if (!listHost) return;
    listHost.innerHTML = "";
    /* A div, not <nav>: the site styles every <nav> as the sticky header. */
    var jump = el("div", "pricing-jump");
    jump.setAttribute("role", "navigation");
    jump.setAttribute("aria-label", lang === "el" ? "Μετάβαση σε κατηγορία" : "Jump to category");
    groups.forEach(function (group, i) {
      var node = group.type === "dropin" ? renderDropin(group) : renderRegular(group, data);
      node.id = "price-" + (i + 1);
      node.setAttribute("tabindex", "-1");
      listHost.appendChild(node);
      if (group.name) {
        var link = el("a", null, group.name);
        link.href = "#" + node.id;
        jump.appendChild(link);
      }
    });
    if (jump.children.length > 2) listHost.parentNode.insertBefore(jump, listHost);
    /* The list is rendered after load, so a shared link like /pricing/#price-3
       needs scrolling once the target exists. */
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && /^price-/.test(target.id)) target.scrollIntoView();
  }

  function renderHead(group) {
    var head = el("div", "price-block-head");

    var h3 = document.createElement("h3");
    h3.appendChild(document.createTextNode((group.name || "") + (group.name_tag ? " " : "")));
    if (group.name_tag) h3.appendChild(el("span", "tbc-tag", group.name_tag));
    head.appendChild(h3);

    head.appendChild(el("span", "tier-label", group.tier_label || ""));
    return head;
  }

  function renderDropin(group) {
    var box = el("div", "dropin-box");
    box.appendChild(renderHead(group));
    if (group.lead) box.appendChild(el("p", "lead", group.lead));
    (group.sections || []).forEach(function (section) {
      (section.rows || []).forEach(function (row) {
        box.appendChild(renderRow(row));
      });
    });
    return box;
  }

  function renderRegular(group, data) {
    var block = el("div", "price-block");
    block.appendChild(renderHead(group));

    (group.sections || []).forEach(function (section) {
      /* An empty label means this section's rows belong under the block's
         main head (already rendered above). A non-empty label starts a new
         mini tier header inside the same block, e.g. "3-month package". */
      if (section.label) {
        var subHead = el("div", "price-block-head");
        subHead.style.marginTop = "14px";
        subHead.appendChild(el("span", null, ""));

        var tierSpan = el("span", "tier-label");
        tierSpan.setAttribute("role", "heading");
        tierSpan.setAttribute("aria-level", "4");
        tierSpan.appendChild(document.createTextNode(section.label));
        if (section.tag) tierSpan.appendChild(el("span", "tbc-tag", section.tag));
        subHead.appendChild(tierSpan);

        block.appendChild(subHead);
      }
      (section.rows || []).forEach(function (row) {
        block.appendChild(renderRow(row));
      });
    });

    if (group.valid_note) {
      var validP = el("p", "valid-tag");
      validP.appendChild(document.createTextNode(group.valid_note));
      if (group.valid_note_link_text) {
        validP.appendChild(document.createTextNode(" — "));
        var validBtn = document.createElement("button");
        validBtn.type = "button";
        validBtn.className = "valid-tag-link";
        validBtn.textContent = group.valid_note_link_text;
        validBtn.addEventListener("click", function () {
          if (window.stepupOpenPricingModal) {
            window.stepupOpenPricingModal(
              group.valid_note_modal_title || "",
              group.valid_note_modal_paragraphs || []
            );
          }
        });
        validP.appendChild(validBtn);
      }
      block.appendChild(validP);
    }

    (group.extra_rows || []).forEach(function (row) {
      block.appendChild(renderRow(row));
    });

    return block;
  }

  /* Two fixed "Pay Online" entry points (top, near the page header, and
     bottom, right after the last price block) replace the old per-group
     buttons that used to appear scattered mid-page. */
  function renderPayOnline(hostId, data) {
    var host = document.getElementById(hostId);
    if (!host || !data.pay_online_url) return;
    host.innerHTML = "";
    var a = document.createElement("a");
    a.className = "online-pay";
    a.href = data.pay_online_url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = data.pay_online_label || "Pay Online";
    host.appendChild(a);
  }
})();
