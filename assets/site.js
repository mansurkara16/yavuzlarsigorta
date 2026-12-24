'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav');
 if(menu&&nav){const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Menüyü aç');};menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç');});document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});nav.addEventListener('click',e=>{if(e.target.closest('a'))close();});}
 document.querySelectorAll('[data-filter-group]').forEach(group=>{const list=document.querySelector('[data-filter-list="'+group.dataset.filterGroup+'"]');if(!list)return;group.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{group.querySelectorAll('button').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});list.querySelectorAll('[data-category]').forEach(card=>card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter);}));});
 let timer;function notify(message){let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.append(el);}el.textContent=message;clearTimeout(timer);timer=setTimeout(()=>el.remove(),2800);}
 async function copy(value){try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(value);}else{const ta=document.createElement('textarea');ta.value=value;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();if(!ok)throw Error('copy failed');}notify('Panoya kopyalandı.');}catch{notify('Kopyalama başarısız. Metni elle seçebilirsiniz.');}}
 document.querySelectorAll('.copy-address').forEach(btn=>btn.addEventListener('click',()=>copy(btn.dataset.address)));

 const gallery=document.querySelectorAll('.gallery-link');
 if(gallery.length&&typeof HTMLDialogElement!=='undefined'){
  const box=document.createElement('dialog');box.className='photo-dialog';box.setAttribute('aria-label','Fotoğraf önizlemesi');
  box.innerHTML='<div class="photo-dialog-bar"><span></span><button type="button">Kapat ✕</button></div><img alt="">';
  document.body.append(box);const big=box.querySelector('img'),caption=box.querySelector('span'),close=box.querySelector('button');
  close.addEventListener('click',()=>box.close());box.addEventListener('click',e=>{if(e.target===box)box.close();});
  let previous;box.addEventListener('close',()=>previous?.focus());
  gallery.forEach(link=>link.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();previous=link;big.src=link.href;big.alt=link.querySelector('img').alt;caption.textContent=big.alt;box.showModal();close.focus();}));
 }

 const waPicker=document.querySelector('.wa-picker');
 if(waPicker){const trigger=waPicker.querySelector('summary');document.addEventListener('click',e=>{if(waPicker.open&&!waPicker.contains(e.target))waPicker.open=false;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&waPicker.open){waPicker.open=false;trigger.focus();}});waPicker.querySelectorAll('.wa-panel a').forEach(a=>a.addEventListener('click',()=>{waPicker.open=false;trigger.focus();}));}
 const form=document.querySelector('#quote-form');if(!form)return;const service=document.querySelector('#service'),partner=document.querySelector('#partner'),branch=document.querySelector('#branch'),name=document.querySelector('#name'),note=document.querySelector('#note'),result=document.querySelector('#quote-result'),preview=document.querySelector('#quote-preview'),send=document.querySelector('#send-wa');
 const params=new URLSearchParams(location.search);for(const [field,key] of [[service,'brans'],[partner,'sirket']]){const val=params.get(key);if(val&&Array.from(field.options).some(o=>o.value===val))field.value=val;}
 form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;const text=['Merhaba, Yavuzlar Sigorta’dan teklif almak istiyorum.','Branş: '+service.selectedOptions[0].text,'İletişim noktası: '+branch.selectedOptions[0].text,partner.value?'Şirket tercihi: '+partner.value:'',name.value.trim()?'Ad soyad: '+name.value.trim():'',note.value.trim()?'Not: '+note.value.trim():''].filter(Boolean).join('\n');preview.textContent=text;const number=branch.value==='sube'?'905541835525':'905436480025';send.href='https://wa.me/'+number+'?text='+encodeURIComponent(text);form.hidden=true;result.hidden=false;result.querySelector('h3').setAttribute('tabindex','-1');result.querySelector('h3').focus();});
 document.querySelector('#copy-quote').addEventListener('click',()=>copy(preview.textContent));document.querySelector('#edit-quote').addEventListener('click',()=>{result.hidden=true;form.hidden=false;service.focus();});
});

// Common WhatsApp quote/support flow. Existing FAQ-only popovers remain independent.
document.addEventListener('DOMContentLoaded',()=>{
  const floatingWa = document.querySelector('.wa-picker[data-wa-common]');
  if (floatingWa) {
    const purposeStep = floatingWa.querySelector('[data-wa-purpose-step]');
    const branchStep = floatingWa.querySelector('[data-wa-branch-step]');
    const branchHeading = floatingWa.querySelector('[data-wa-branch-heading]');
    const branchLinks = Array.from(floatingWa.querySelectorAll('[data-branch-link]'));
    let lastPurpose = null;
    function resetPurpose() {
      purposeStep.hidden = false;
      branchStep.hidden = true;
    }
    floatingWa.querySelectorAll('[data-wa-purpose]').forEach(button => {
      button.addEventListener('click', () => {
        lastPurpose = button;
        const quote = button.dataset.waPurpose === 'teklif';
        const message = quote ? 'Merhaba, sigorta teklifi almak istiyorum.' : 'Merhaba, sigorta konusunda destek almak veya soru sormak istiyorum.';
        branchHeading.textContent = (quote ? 'Teklif için' : 'Destek için') + ' ofis seçin';
        branchLinks.forEach(link => {
          const url = new URL(link.href);
          url.searchParams.set('text', message);
          link.href = url.toString();
        });
        purposeStep.hidden = true;
        branchStep.hidden = false;
        branchLinks[0]?.focus();
      });
    });
    floatingWa.querySelector('[data-wa-back]').addEventListener('click', () => {
      resetPurpose();
      lastPurpose?.focus();
    });
    floatingWa.addEventListener('toggle', () => {
      if (!floatingWa.open) resetPurpose();
    });
  }
});
