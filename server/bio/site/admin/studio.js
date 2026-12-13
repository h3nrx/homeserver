/* Loaded before the admin router. All network calls use the signed-in panel session. */
function mountStudio() {
  const view = $("#v-studio");
  const t = (en, de) => UI_LANG === "de" ? de : en;
  const q = id => view.querySelector("#is-" + id);
  const bytes = n => (n / 1073741824).toFixed(2) + " GiB";
  const labels = {
    adapted:t("LoRA applied","LoRA angewendet"),notApplied:t("LoRA not confirmed. Check the base model and adapter.","LoRA nicht bestätigt. Prüfe Basismodell und Adapter."),
    adapter:t("Select a base model and assign the LoRA separately.","Wähle ein Basismodell und die LoRA separat."),tag:t("Use the LoRA selector instead of prompt tags.","Verwende die LoRA-Auswahl statt Prompt-Tags."),
    arch:t("The CPU engine requires x86-64","Die CPU-Software benötigt x86-64"), stopping:t("Cancelling…","Breche ab…"),
    idle:t("Ready","Bereit"), starting:t("Starting","Startet"), checking:t("Checking revision","Prüfe Version"),
    installing:t("Receiving weights and verifying SHA-256","Empfange Gewichte und prüfe SHA-256"),
    engine:t("Preparing CPU engine","CPU-Software wird vorbereitet"), loading:t("Loading model","Lade Modell"),
    sampling:t("Generating","Erzeuge Bild"), decoding:t("Rendering final image","Berechne fertiges Bild"),
    done:t("Complete","Fertig"), cancelled:t("Cancelled","Abgebrochen"), busy:t("Another job is running","Ein Auftrag läuft bereits"),
    space:t("Free up disk space","Zu wenig freier Speicher"), restricted:t("Choose a public, ungated repository","Wähle ein öffentliches Modell ohne Zugangsbeschränkung"),
    repo:t("Enter owner/model or its Hugging Face URL","Gib Anbieter/Modell oder die Hugging-Face-URL ein"),
    changed:t("Reload the repository before installing","Lade das Repository erneut"), size:t("Maximum 8 GiB per file","Maximal 8 GiB pro Datei"),
    checksum:t("SHA-256 mismatch. File discarded.","SHA-256 stimmt nicht überein. Datei verworfen."),
    exists:t("Already installed","Bereits installiert"), missing:t("Select a local model","Wähle ein lokales Modell"),
    network:t("Source unreachable. Check the name, access and network.","Quelle nicht erreichbar. Prüfe Name, Zugriff und Verbindung."),
    incompatible:t("Engine failed. Check architecture, components and memory.","Fehler bei der Berechnung. Prüfe Architektur, Komponenten und Speicher."),
    offline:t("Studio unavailable. Check the Docker service.","Bildstudio nicht erreichbar. Prüfe den Docker-Dienst."),
    memory:t("Process stopped. Try a smaller model or resolution.","Prozess beendet. Versuche ein kleineres Modell oder eine niedrigere Auflösung."),
    timeout:t("Two-hour limit reached","Zwei-Stunden-Limit erreicht"), invalid:t("Check the inputs","Prüfe die Eingaben"),
    failed:t("Job failed. Check model and disk space.","Auftrag fehlgeschlagen. Prüfe Modell und Speicher.")
  };
  if (!view.children.length) {
    const field = (name,title,content) => `<label>${title}<select id="is-${name}">${content}</select></label>`;
    const num = (id,name,min,max,value,step=1) => `<label>${name}<input id="is-${id}" type="number" min="${min}" max="${max}" step="${step}" required value="${value}"></label>`;
    const roles = ["vae","clip_l","clip_g","t5xxl","llm","tokenizer"];
    const dims = [256,384,512,640,768,896,1024].map(x=>`<option ${x===512?"selected":""}>${x}</option>`).join("");
    view.innerHTML = `
      <div class="panel-head"><h1>${t("Image Studio","Bildstudio")}</h1>
        <div class="is-tabs"><button id="is-edit" aria-pressed="true">${icon("image")}${t("Create","Erstellen")}</button>
        <button id="is-manage" aria-pressed="false">${icon("folder")}${t("Models","Modelle")}</button></div>
      </div>
      <section id="is-library" hidden>
        <div class="card">
          <div class="is-row"><strong>${t("Find a model","Modell finden")}</strong><small id="is-free"></small></div>
          <form class="is-row" id="is-find"><input id="is-query" required maxlength="250" placeholder="${t("Name or Hugging Face link","Name oder Hugging-Face-Link")}" aria-label="Hugging Face">
            <button class="btn primary" type="submit">${t("Search","Suchen")}</button></form>
          <div class="is-row"><small>${t("Searches go to Hugging Face. Prompts stay local.","Die Suche läuft über Hugging Face. Prompts bleiben lokal.")}</small>
          <button type="button" class="btn sm" id="is-example">SD Turbo ↗</button></div>
          <div id="is-results"></div>
        </div>
        <div class="card mt"><strong>${t("Installed","Installiert")}</strong><div id="is-models"></div></div>
        <details class="card mt is-guide"><summary>${t("Quick start & model guide","Schnellstart & Modellanleitung")}</summary>
      <ol>
      <li>${t("Search by keyword or open owner/model. Check the model card and license. Use trusted sources only.","Suche nach Stichwort oder öffne Anbieter/Modell. Prüfe Modellkarte und Lizenz. Verwende nur vertrauenswürdige Quellen.")}</li>
      <li>${t("Example: open stabilityai/sd-turbo and install sd_turbo.safetensors. Choose Full model, 512 × 512, 2 steps, CFG 1, euler_a.","Beispiel: Öffne stabilityai/sd-turbo und installiere sd_turbo.safetensors. Wähle Komplettmodell, 512 × 512, 2 Schritte, CFG 1, euler_a.")}</li>
      <li>${t("Install a LoRA, select it below and open the suggested base. Install a matching checkpoint and set the strength. Use Identify for older downloads.","Installiere eine LoRA, wähle sie unten und öffne die vorgeschlagene Basis. Installiere ein passendes Modell und stelle die Stärke ein. Für ältere Dateien nutze Erkennen.")}</li>
      <li>${t("For standalone diffusion weights choose Split. Install the matching VAE and text encoders separately and assign them under Components.","Für separate Diffusionsgewichte wähle Geteilt. Installiere passende VAE und Text-Encoder einzeln und ordne sie unter Komponenten zu.")}</li>
      <li>${t("GGUF and Safetensors are file formats. Check architecture support before installing. Adapters and individual shards cannot generate on their own.","GGUF und Safetensors sind Dateiformate. Prüfe die Architektur vorab. Adapter und einzelne Teile mehrteiliger Modelle reichen allein nicht aus.")} <a href="https://github.com/leejet/stable-diffusion.cpp" target="_blank" rel="noreferrer">stable-diffusion.cpp ↗</a></li>
      <li>${t("Describe your image and generate. The first run fetches the engine. You can leave this page. The last 24 PNGs remain on your server.","Beschreibe dein Bild und starte. Beim ersten Mal lädt der Server die Software. Du kannst die Seite verlassen. Die letzten 24 PNGs bleiben auf deinem Server.")}</li>
      </ol></details>
      </section>
      <div id="is-editor" class="is-work">
        <form class="card" id="is-create">
          <label>${t("Describe your image","Bildbeschreibung")}<textarea id="is-prompt" rows="4" required maxlength="1500" placeholder="${t("A cabin on a lake, pine trees in the morning mist…","Eine Hütte am See, Kiefern im Morgennebel …")}"></textarea></label>
          <div id="is-source">${field("model",t("Model","Modell"),"")}<button class="btn" type="button" data-library title="${t("Add models","Modelle hinzufügen")}">${icon("plus")}</button></div>
          <div id="is-first" hidden><strong>${t("Choose your first model","Wähle dein erstes Modell")}</strong>
            <small>${t("SD Turbo works well with the default settings.","SD Turbo funktioniert mit den Voreinstellungen.")}</small>
            <div class="is-row"><button type="button" class="btn sm" data-turbo>SD Turbo · ${bytes(5214561328)}</button>
            <button class="btn ghost sm" type="button" data-library>${t("Browse all","Alle Modelle")} →</button></div>
          </div>
          <div id="is-adapter" hidden>${field("lora",t("Style · LoRA","Stil · LoRA"),"")}
            <label id="is-mix" hidden><span>${t("Strength","Stärke")} <output id="is-value">0.8</output></span>
            <input id="is-strength" type="range" min="0.01" max="2" step="0.01" value="0.8"></label>
            <div id="is-base" aria-live="polite"></div>
          </div>
          <div><div class="is-row"><span>Format</span><small id="is-dim"></small></div>
          <div id="is-ratios">${[[512,512,t("Square","Quadrat")],[384,512,t("Portrait","Hochformat")],[512,384,t("Landscape","Querformat")]].map(([w,h,name])=>
            `<button type="button" data-ratio="${w}x${h}"><i style="width:${w/32}px;height:${h/32}px"></i>${name}</button>`).join("")}</div></div>
          <details id="is-more"><summary>${t("Advanced","Erweitert")} <small id="is-summary"></small></summary>
            <div class="is-pair">${field("width",t("Width","Breite"),dims)}${field("height",t("Height","Höhe"),dims)}
            ${num("steps",t("Steps","Schritte"),1,60,20)}${num("cfg","CFG",0,25,7,.1)}
            ${field("sampler","Sampler","<option>euler_a</option><option>euler</option><option>dpm++2m</option>")}
            ${num("seed",t("Seed (−1 random)","Seed (−1 zufällig)"),-1,2147483647,-1)}</div>
            <label>${t("Negative prompt","Negativer Prompt")}<textarea id="is-negative" maxlength="1500" rows="2"></textarea></label>
            <details><summary>${t("Model components","Modellkomponenten")}</summary>
            ${field("type",t("Model type","Modelltyp"),`<option value="model">${t("Full model","Komplettmodell")}</option><option value="diffusion-model">${t("Split","Geteilt")}</option>`)}
            <div class="is-pair">${roles.map(k=>field(k,k.toUpperCase(),"")).join("")}</div></details>
          </details>
          <div id="is-low" hidden><small>${t("These settings can make LazyMix images blurry.","Mit diesen Werten können LazyMix-Bilder unscharf werden.")}</small>
            <button type="button" class="btn sm" id="is-reset-sampling">${t("Use 20 steps and CFG 7","20 Schritte und CFG 7 verwenden")}</button></div>
          <button class="btn primary" id="is-go" disabled><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 1 13Q9 12 10 3ZM19 1v7m-3.5-3.5h7"/></svg>${t("Generate image","Bild erzeugen")}</button>
        </form>
        <div id="is-output">
          <div id="is-preview" class="card"></div>
          <div id="is-gallery" class="is-gallery"></div>
        </div>
      </div>
      <div id="is-status" hidden>
        <div class="is-row"><strong id="is-phase" role="status"></strong><button class="btn sm" id="is-stop" hidden>${t("Cancel","Abbrechen")}</button></div>
        <progress id="is-progress" max="100"></progress><details><summary>Live-Log</summary><pre id="is-log"></pre></details>
      </div>`;
    function page(library){
      q("editor").hidden=library;
      q("library").hidden=!library;
      q("edit").setAttribute("aria-pressed",String(!library));
      q("manage").setAttribute("aria-pressed",String(library));
      if(library) q("query").focus({preventScroll:true});
      view.scrollIntoView({block:"start"});
    }
    q("edit").onclick=()=>page(false);
    q("manage").onclick=()=>page(true);
    function size(){
      const w=q("width").value,h=q("height").value;
      q("dim").textContent=w+" × "+h;
      for(const btn of q("ratios").children)btn.setAttribute("aria-pressed",String(btn.dataset.ratio===w+"x"+h));
    }
    q("width").onchange=q("height").onchange=size;
    size();
    q("strength").oninput=()=>q("value").textContent=q("strength").value;
    for(const input of q("more").querySelectorAll("input"))input.oninvalid=()=>q("more").open=true;
    view.insertBefore(q("status"),q("library"));
    function highlight(){
      for(const btn of q("gallery").children)btn.setAttribute("aria-pressed",String(btn.dataset.image===selected));
    }
    const post = body => api("/api/studio",{method:"POST",body});
    const report = e => toast(labels[e.message] || e.message,true);
    let list, selected, signature, pending=false, refreshing=false;
    let localFiles=[], wanted="", autoBase="", jobActive=false, checking=0;
    const labelKind=k=>({lora:"LoRA",vae:"VAE",encoder:"Encoder",tokenizer:"Tokenizer",diffusion:t("Diffusion only","Diffusionsmodell"),other:t("Component / shard","Komponente / Teil")})[k]||t("Model file","Modelldatei");
    const options=files=>files.map(m=>`<option value="${esc(m.id)}" title="${esc(m.repo+" / "+m.file)}">${esc(m.file.split("/").pop())}</option>`).join("");
    const current=id=>localFiles.find(x=>x.id===id);
    const bases=m=>m?.bases||[];
    const moss=m=>bases(m).find(x=>/\/moss-image-sft-gguf$/i.test(x));
    const selectedAdapter=()=>current(q("lora").value);
    const auxiliary=["vae","encoder","tokenizer","other"];
    function samplingDefaults(main){
      if(/^stabilityai\/sd-turbo$/i.test(main.repo))return [2,1,"euler_a"];
      if(/\/moss-image-sft-gguf$/i.test(main.repo))return [30,3,"euler"];
      return [20,7,"euler_a"];
    }
    function samplingSummary(){
      const steps=q("steps").value,cfg=q("cfg").value;
      q("summary").textContent=steps+" "+t("steps","Schritte")+" · CFG "+cfg;
      const main=current(q("model").value);
      q("low").hidden=!main||!(/lazymix/i.test(main.repo+" "+main.file)&&(+steps<10||+cfg<=1));
    }
    function applyDefaults(main){
      if(!main)return;
      const [steps,cfg,sampler]=samplingDefaults(main);
      q("steps").value=steps;
      q("cfg").value=cfg;
      q("sampler").value=sampler;
      samplingSummary();
    }
    for(const key of ["steps","cfg"])q(key).oninput=samplingSummary;
    q("reset-sampling").onclick=()=>applyDefaults(current(q("model").value));
    let configuredId="";
    function configureParts(){
      const main=current(q("model").value);
      if(!main)return;
      if(configuredId!==main.id)applyDefaults(main);
      configuredId=main.id;
      q("type").value=main.kind==="diffusion"?"diffusion-model":"model";
      for(const role of roles) q(role).value="";
      if(/\/moss-image-sft-gguf$/i.test(main.repo)){
        for(const [role,repo,file] of requirements(main.repo).slice(1)){
          const part=localFiles.find(m=>m.repo.toLowerCase()===repo.toLowerCase()&&m.file===file);
          if(part) q(role).value=part.id;
        }
      }
    }
    function requirements(repo){
      return [
        ["model",repo,"MOSS-Image-SFT-Q4_K_S.gguf"],
        ["llm","unsloth/Qwen3.5-9B-GGUF","Qwen3.5-9B-Q3_K_S.gguf"],
        ["vae","Comfy-Org/MOSS-Image","vae/flux2-vae.safetensors"],
        ["tokenizer","OpenMOSS-Team/MOSS-Image-Base","tokenizer/tokenizer.json"]
      ];
    }
    function dependencies(prefer=false){
      const adapter=selectedAdapter(),refs=bases(adapter),mossRepo=moss(adapter);
      const matches=localFiles.filter(m=>refs.some(r=>r.toLowerCase()===m.repo.toLowerCase())&&m.kind!=="lora"&&!auxiliary.includes(m.kind));
      if(prefer&&matches.length){
        q("model").value=(matches.find(x=>x.file==="MOSS-Image-SFT-Q4_K_S.gguf")||matches[0]).id;
        configureParts();
      }
      q("strength").disabled=q("mix").hidden=!adapter;
      q("base").innerHTML=adapter ? (refs.length?
        `<small>${t("Declared base","Angegebene Basis")}</small>`+refs.map(repo=>`<button type="button" class="btn sm ghost" data-base="${esc(repo)}">${esc(repo)} ↗</button>`).join("") :
        `<small>${t("No base declared. Check the model card and select a matching base manually.","Keine Basis angegeben. Prüfe die Modellkarte und wähle eine passende Basis manuell.")}</small>`)+
        (mossRepo?`<p class="muted">${t("MOSS requires a VAE, Qwen and a tokenizer. The files alone approach 8 GiB. Generation can run out of memory.","MOSS braucht VAE, Qwen und Tokenizer. Allein die Dateien belegen fast 8 GiB. Beim Berechnen kann der RAM ausgehen.")}</p><button type="button" class="btn sm" data-bundle="1">${t("Check MOSS package","MOSS-Paket prüfen")}</button>`:"")+
        (matches.length&&!matches.some(x=>x.id===q("model").value)?`<button type="button" data-match="1" class="btn sm">${t("Use installed base","Installierte Basis verwenden")}</button>`:""):"";
    }
    async function selectAdapter(){
      const item=selectedAdapter(),request=++checking;
      if(item&&!item.bases){
        q("base").textContent=t("Checking model card…","Prüfe Modellkarte…");
        try{Object.assign(item,await post({action:"inspect",id:item.id}));}catch(e){report(e);}
      }
      if(request===checking)dependencies(true);
    }
    q("lora").onchange=selectAdapter;
    q("model").onchange=()=>{configureParts();dependencies();};
    function renderFiles(models){
      const oldBase=q("model").value;
      localFiles=models;
      const usable=models.filter(m=>m.kind!=="lora"&&!auxiliary.includes(m.kind));
      const adapters=models.filter(m=>m.kind==="lora");
      q("adapter").hidden=!adapters.length;
      q("source").hidden=!usable.length;
      q("first").hidden=!!usable.length;
      q("first").querySelector("strong").textContent=adapters.length?t("Your LoRA needs a base model","Deine LoRA braucht ein Basismodell"):t("Choose your first model","Wähle dein erstes Modell");
      q("first").querySelector("small").hidden=!!adapters.length;
      q("first").querySelector("[data-turbo]").hidden=!!adapters.length;
      for(const k of ["model","lora",...roles]){
        const el=q(k),prev=el.value;
        const items=k==="model"?usable:k==="lora"?adapters:k==="tokenizer"?models.filter(m=>m.kind==="tokenizer"):models.filter(m=>!["tokenizer","lora","other"].includes(m.kind));
        el.innerHTML=(k==="model"&&items.length?"":`<option value="">${k==="model"?t("Install a base model","Basismodell installieren"):"—"}</option>`)+options(items);
        if(items.some(m=>m.id===prev))el.value=prev;
      }
      if(!q("model").value)configuredId="";
      if(oldBase!==q("model").value)configureParts();
      samplingSummary();
      let suggest=false;
      if(current(wanted)){
        const item=current(wanted);
        if(item.kind==="lora"){q("lora").value=wanted;suggest=true;}
        else if(usable.includes(item)){q("model").value=wanted;configureParts();}
        wanted="";
      } else if(adapters.length===1&&!usable.length)q("lora").value=adapters[0].id;
      if(selectedAdapter()&&!selectedAdapter().bases&&!jobActive)selectAdapter();
      if(autoBase&&models.some(m=>m.repo===autoBase&&m.kind==="diffusion"))dependencies(true);
      else dependencies(suggest||!!selectedAdapter()&&!q("model").value);
      q("models").innerHTML=!models.length?'<p class="muted">'+t("No models installed yet.","Noch keine Modelle installiert.")+'</p>':models.map(m=>`<div class="is-row"><span>${esc(m.repo+" / "+m.file)} · ${bytes(m.size)} · ${labelKind(m.kind)}</span>
        ${m.kind==="lora"||usable.includes(m)?`<button type="button" class="btn sm" data-use="${m.id}">${t("Use","Verwenden")}</button>`:""}
        ${!m.bases?`<button type="button" class="btn sm" data-inspect="${m.id}">${t("Identify","Erkennen")}</button>`:""}
        <button class="btn sm ghost" data-remove="${m.id}">${t("Remove","Entfernen")}</button></div>`).join("");
    }
    async function packageMoss(){
      const repo=moss(selectedAdapter());if(!repo||jobActive)return;
      q("base").textContent=t("Checking files…","Prüfe Dateien…");
      try{
        const plan=await Promise.all(requirements(repo).map(async([role,repo,file])=>{
          const {files,revision}=await post({action:"files",repo});
          const f=files.find(x=>x.file===file);
          if(!f)throw Error("changed");
          return {repo,file,revision,size:f.size,digest:f.digest};
        }));
        if(moss(selectedAdapter())!==repo)return;
        const missing=plan.filter(p=>!current(p.digest));
        if(!missing.length){dependencies(true);toast(t("Already installed","Bereits installiert"));return;}
        const text=missing.map(m=>m.repo+" / "+m.file+" ("+bytes(m.size)+")").join(" · ")+t(". Check licenses before installing. 8 GiB may be insufficient.",". Prüfe vorher die Lizenzen. 8 GiB RAM könnten zu wenig sein.");
        if(await modal({title:t("Install package","Paket installieren")+" · "+bytes(missing.reduce((a,m)=>a+m.size,0)),text,ok:t("Install","Installieren")})){
          autoBase=repo;
          await change({action:"bundle",requests:missing.map(({repo,file,revision})=>({repo,file,revision}))});
        }
      }catch(e){report(e);}finally{dependencies();}
    }
    const show = id => {
      selected=id;
      setHTML(q("preview"),id ? `<img src="/api/studio/${id}" alt="PNG"><div class="is-row"><small>Seed ${id.split("-")[1].split(".")[0]}</small><a class="btn sm" href="/api/studio/${id}" download="${id}">${icon("download")} PNG</a><button type="button" class="btn sm ghost" data-erase="${id}" title="${t("Delete","Löschen")}">${icon("trash")}</button></div>` : `<div class="is-empty">
  <svg viewBox="0 0 500 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="is-sky"><stop stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
    <circle cx="250" cy="170" r="220" fill="url(#is-sky)"/>
    <circle cx="250" cy="160" r="48" stroke="currentColor" fill="currentColor" fill-opacity=".12"/>
    <g stroke="currentColor" stroke-width=".8" fill="none">
      ${Array.from({length:25},(_,i)=>`<path opacity="${.7-i*.022}" d="M-20 ${185+i*6} Q80 ${115+i*7} 190 ${202+i*3} T370 ${172+i*5} T540 ${188+i*5}"/>`).join("")}
      ${Array.from({length:18},(_,i)=>`<path opacity="${.42-i*.019}" d="M-20 ${225+i*4} Q70 ${275+i*5} 185 ${204+i*4} T390 ${215+i*4} T540 ${200+i*5}"/>`).join("")}
      <path d="M131 95h12m-6-6v12m214 17h8m-4-4v8M303 61h6m-3-3v6"/>
    </g>
  </svg>
  <span>${t("Your image will appear here","Hier erscheint dein Bild")}</span>
</div>`);
    };
    view.refreshStudio = async () => {
      if(refreshing) return;
      refreshing=true;
      try {
        const {models,images,free,job} = await api("/api/studio");
        q("free").textContent=bytes(free)+t(" free"," frei");
        const sig=models.map(m=>m.id+m.kind+JSON.stringify(m.bases)).join();
        if(signature!==sig){
          signature=sig;

          renderFiles(models);
        }
        q("status").hidden=job.phase==="idle";
        q("progress").hidden=!job.busy;
        q("status").classList.toggle("is-failed",!job.busy&&!["idle","done","cancelled"].includes(job.phase));
        jobActive=job.busy;
        if(!job.busy&&autoBase){dependencies(true);autoBase="";}
        q("go").disabled=job.busy||!q("model").value;
        q("go").hidden=!q("model").value;
        q("stop").hidden=!job.busy;
        q("stop").disabled=job.phase==="stopping";
        q("phase").textContent=(job.busy&&job.total?job.part+"/"+job.total+" · ":"")+(labels[job.phase]||job.phase)+(job.busy?" · "+Math.max(0,Math.floor(Date.now()/1000)-job.started)+" s":"")+(job.busy&&job.progress?" · "+job.progress+"%":"");
        if(job.busy&&!job.progress) q("progress").removeAttribute("value"); else q("progress").value=job.progress;
        const log=q("log"),follow=log.scrollHeight-log.scrollTop-log.clientHeight<30;
        log.textContent=job.events.map(([at,key,pct])=>new Date(at*1000).toLocaleTimeString(UI_LOCALE)+"  "+(labels[key]||key)+(pct?" · "+pct+"%":"")).join("\n");
        if(follow)log.scrollTop=log.scrollHeight;
        if(view.latest!==images[0]||!q("preview").children.length||selected&&!images.includes(selected)) show(images[0]);
        view.latest=images[0];
        setHTML(q("gallery"),images.map(id=>`<button data-image="${id}" aria-label="Seed ${id.split("-")[1]}"><img loading="lazy" src="/api/studio/${id}" alt=""></button>`).join(""));
        highlight();
      } catch(e){q("status").hidden=false;q("phase").textContent=labels[e.message]||e.message;q("go").disabled=true;}
      finally{refreshing=false;}
    };
    async function change(body){
      if(pending)return;
      pending=true;
      try{await post(body);await view.refreshStudio();if(jobActive)q("status").scrollIntoView({block:"nearest"});}catch(e){report(e);}finally{pending=false;}
    }
    q("stop").onclick=()=>change({action:"cancel"});
    q("create").onsubmit=async e=>{
      e.preventDefault();
      const parts={[q("type").value]:q("model").value};
      for(const role of roles) if(q(role).value) parts[role]=q(role).value;
      const body={action:"generate",parts};
      for(const k of ["width","height","steps","cfg","seed"]) body[k]=Number(q(k).value);
      for(const k of ["prompt","negative","sampler"]) body[k]=q(k).value;
      if(!body.prompt.trim()){q("prompt").focus();return;}
      if(/\/moss-image-sft-gguf$/i.test(current(q("model").value)?.repo||"")&&(!parts.vae||!parts.llm||!parts.tokenizer||!parts["diffusion-model"])){
        toast(t("MOSS requires split weights, VAE, LLM and tokenizer.","MOSS benötigt getrennte Gewichte, VAE, LLM und Tokenizer."),true);return;
      }
      const adapter=selectedAdapter();
      if(adapter){
        const refs=bases(adapter),main=current(q("model").value);
        if(!main)return;
        if(refs.length&&!refs.some(ref=>ref.toLowerCase()===main.repo.toLowerCase())&&
          !await modal({title:t("Different base model","Anderes Basismodell"),text:t("The adapter specifies ","Die LoRA nennt ")+refs.join(", "),ok:t("Try anyway","Trotzdem versuchen")}))return;
        body.lora={id:adapter.id,strength:Number(q("strength").value)};
      }
      change(body);
    };
    let seq=0;
    async function search(query){
      const request=++seq, el=q("results");
      el.textContent=t("Searching…","Suche…");
      try{
        const result=await post(query.includes("/")?{action:"files",repo:query}:{action:"search",query});
        if(request!==seq)return;
        if(result.results){
          el.innerHTML=result.results.map(id=>`<button class="btn sm ghost" data-repo="${esc(id)}">${esc(id)}</button>`).join("")||t("No results","Keine Treffer");return;
        }
        list=result;
        el.innerHTML=`<a target="_blank" rel="noreferrer" href="https://huggingface.co/${esc(list.repo)}">${esc(list.repo)} ↗</a> · ${list.revision.slice(0,8)}`+
        (list.files.map((f,i)=>`<div class="is-row"><span>${esc(f.file)} · ${bytes(f.size)} · ${labelKind(f.kind)} ${f.bases?.length?" → "+esc(f.bases.join(", ")):""}</span><button class="btn sm" data-install="${i}" ${f.size>8*1024**3||f.kind==="other"?"disabled":""}>${f.size>8*1024**3?"> 8 GiB":t("Install","Installieren")}</button></div>`).join("")||t("No verifiable GGUF or Safetensors files.","Keine verifizierbaren GGUF- oder Safetensors-Dateien."));
      }catch(e){if(request===seq)el.textContent=labels[e.message]||e.message;}
    }
    q("find").onsubmit=e=>{e.preventDefault();search(q("query").value.trim());};
    async function installFile({repo,revision},file){
      if(jobActive||pending){toast(labels.busy,true);return;}
      if(current(file.digest)){toast(labels.exists);return;}
      if(await modal({title:t("Install model file?","Modelldatei installieren?"),text:repo+" / "+file.file+" · "+bytes(file.size),ok:t("Install","Installieren")})){
        page(false);
        wanted=file.digest;
        await change({action:"install",repo,revision,file:file.file});
      }
    }
    q("example").onclick=()=>search(q("query").value="stabilityai/sd-turbo");
    view.addEventListener("click",async e=>{
      const btn=e.target.closest("button");if(!btn)return;
      const d=btn.dataset;
      if(d.image){show(d.image);highlight();q("preview").scrollIntoView({block:"nearest"});}
      if(d.repo)search(q("query").value=d.repo);
      if(d.use){
        if(current(d.use)?.kind==="lora"){q("lora").value=d.use;await selectAdapter();}
        else {q("model").value=d.use;configureParts();dependencies();}
        page(false);
      }
      if(d.library!==undefined)page(true);
      if(d.turbo!==undefined){
        btn.disabled=true;
        const old=btn.textContent;
        btn.textContent=t("Checking…","Prüfe…");
        try{
          const info=await post({action:"files",repo:"stabilityai/sd-turbo"});
          const item=info.files.find(x=>x.file==="sd_turbo.safetensors");
          if(!item)throw Error("changed");
          await installFile(info,item);
        }catch(e){report(e);}finally{btn.textContent=old;btn.disabled=false;}
      }
      if(d.ratio){
        [q("width").value,q("height").value]=d.ratio.split("x");
        size();
      }
      if(d.inspect){try{await post({action:"inspect",id:d.inspect});wanted=d.inspect;signature=null;await view.refreshStudio();}catch(e){report(e);}}
      if(d.base){page(true);q("query").value=d.base;search(d.base);q("library").scrollIntoView({block:"start"});}
      if(d.bundle)await packageMoss();
      if(d.match)dependencies(true);
      if(d.install!==undefined)await installFile(list,list.files[+d.install]);
      if((d.erase||d.remove)&&await modal({title:t("Delete permanently?","Endgültig löschen?"),text:d.erase?"PNG":t("Local model file","Lokale Modelldatei"),ok:t("Delete","Löschen"),danger:true}))
        change({action:d.erase?"erase":"remove",id:d.erase||d.remove});
    });
  }
  every(2000,view.refreshStudio);
}
