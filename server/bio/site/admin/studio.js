/* Loaded before the admin router. All network calls use the signed-in panel session. */
function mountStudio() {
  const view = $("#v-studio");
  const t = (en, de) => UI_LANG === "de" ? de : en;
  const q = id => view.querySelector("#is-" + id);
  const bytes = n => (n / 1073741824).toFixed(2) + " GiB";
  const labels = {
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
    const roles = ["vae","clip_l","clip_g","t5xxl","llm"];
    const dims = [256,384,512,640,768,896,1024].map(x=>`<option ${x===512?"selected":""}>${x}</option>`).join("");
    view.innerHTML = `
      <div class="panel-head"><div><h1>${t("Image Studio","Bildstudio")}</h1>
      <p class="sub">${t("Local generation · 2 CPU cores · 8 GiB limit","Lokale Bilderzeugung · 2 CPU-Kerne · 8 GiB Limit")}</p></div>
      <span class="pill" id="is-free"></span></div>
      <details class="card is-guide"><summary>${t("Quick start & model guide","Schnellstart & Modellanleitung")}</summary>
      <ol>
      <li>${t("Search by keyword or open owner/model. Check the model card and license. Use trusted sources only.","Suche nach Stichwort oder öffne Anbieter/Modell. Prüfe Modellkarte und Lizenz. Verwende nur vertrauenswürdige Quellen.")}</li>
      <li>${t("Example: open stabilityai/sd-turbo and install sd_turbo.safetensors. Choose Full model, 512 × 512, 2 steps, CFG 1, euler_a.","Beispiel: Öffne stabilityai/sd-turbo und installiere sd_turbo.safetensors. Wähle Komplettmodell, 512 × 512, 2 Schritte, CFG 1, euler_a.")}</li>
      <li>${t("For standalone diffusion weights choose Split. Install the matching VAE and text encoders separately and assign them under Components.","Für separate Diffusionsgewichte wähle Geteilt. Installiere passende VAE und Text-Encoder einzeln und ordne sie unter Komponenten zu.")}</li>
      <li>${t("GGUF and Safetensors are file formats. Check architecture support before installing. Adapters and individual shards cannot generate on their own.","GGUF und Safetensors sind Dateiformate. Prüfe die Architektur vorab. Adapter und einzelne Teile mehrteiliger Modelle reichen allein nicht aus.")} <a href="https://github.com/leejet/stable-diffusion.cpp" target="_blank" rel="noreferrer">stable-diffusion.cpp ↗</a></li>
      <li>${t("Describe your image and generate. The first run fetches the engine. You can leave this page. The last 24 PNGs remain on your server.","Beschreibe dein Bild und starte. Beim ersten Mal lädt der Server die Software. Du kannst die Seite verlassen. Die letzten 24 PNGs bleiben auf deinem Server.")}</li>
      </ol></details>
      <details class="card mt" id="is-library"><summary>Hugging Face · ${t("Manage models","Modelle verwalten")}</summary>
      <form class="is-row mt" id="is-find"><input id="is-query" required maxlength="250" placeholder="stabilityai/sd-turbo" aria-label="Hugging Face">
      <button class="btn" type="submit">${t("Search / open","Suchen / öffnen")}</button>
      <button type="button" class="btn ghost" id="is-example">SD Turbo</button></form>
      <p class="muted">${t("Public models only. Searches and file requests go to Hugging Face. Prompts stay local.","Nur frei zugängliche Modelle. Suchbegriffe und Dateianfragen gehen an Hugging Face. Prompts bleiben lokal.")}</p>
      <div id="is-results"></div><div id="is-models"></div></details>
      <div class="is-work mt">
      <form class="card" id="is-create">
      ${field("model",t("Local model","Lokales Modell"),"")}
      <label>Prompt<textarea id="is-prompt" rows="4" required maxlength="1500" placeholder="${t("Describe your image…","Beschreibe dein Bild…")}"></textarea></label>
      <div class="is-pair">${field("width",t("Width","Breite"),dims)}${field("height",t("Height","Höhe"),dims)}
      ${num("steps",t("Steps","Schritte"),1,60,2)}${num("cfg","CFG",0,25,1,.1)}</div>
      <details><summary>${t("Components & settings","Komponenten & Einstellungen")}</summary>
      ${field("type",t("Model type","Modelltyp"),`<option value="model">${t("Full model","Komplettmodell")}</option><option value="diffusion-model">${t("Split","Geteilt")}</option>`)}
      ${roles.map(k=>field(k,k.toUpperCase(),"")).join("")}
      <label>${t("Negative prompt","Negativer Prompt")}<textarea id="is-negative" maxlength="1500" rows="2"></textarea></label>
      ${field("sampler","Sampler","<option>euler_a</option><option>euler</option><option>dpm++2m</option>")}
      ${num("seed",t("Seed (−1 random)","Seed (−1 zufällig)"),-1,2147483647,-1)}</details>
      <button class="btn primary" id="is-go" disabled>${t("Generate image","Bild erzeugen")}</button></form>
      <div><div class="card"><div class="is-row"><strong id="is-phase" role="status"></strong><button class="btn sm" id="is-stop" hidden>${t("Cancel","Abbrechen")}</button></div>
      <progress id="is-progress" max="100"></progress><details open><summary>Live-Log</summary><pre id="is-log"></pre></details></div>
      <div id="is-preview" class="card mt"></div></div></div>
      <div class="is-gallery mt" id="is-gallery"></div>`;
    const post = body => api("/api/studio",{method:"POST",body});
    const report = e => toast(labels[e.message] || e.message,true);
    let list, selected, signature, autoOpen=true, pending=false, refreshing=false;
    const show = id => {
      selected=id;
      setHTML(q("preview"),id ? `<img src="/api/studio/${id}" alt="PNG"><div class="is-row"><small>Seed ${id.split("-")[1].split(".")[0]}</small><a class="btn sm" href="/api/studio/${id}" download="${id}">PNG ↓</a><button type="button" class="btn sm ghost" data-erase="${id}">${t("Delete","Löschen")}</button></div>` : `<p class="muted">${t("Your image will appear here.","Hier erscheint dein Bild.")}</p>`);
    };
    view.refreshStudio = async () => {
      if(refreshing) return;
      refreshing=true;
      try {
        const {models,images,free,job} = await api("/api/studio");
        q("free").textContent=bytes(free)+t(" free"," frei");
        const sig=models.map(m=>m.id).join();
        if(signature!==sig){
          signature=sig;
          if(autoOpen && !models.length) q("library").open=true;
          autoOpen=false;
          const options=models.map(m=>`<option value="${m.id}">${esc(m.repo+" / "+m.file)}</option>`).join("");
          for(const k of ["model",...roles]){
            const el=q(k),prev=el.value;
            el.innerHTML=(k==="model" && models.length?"":`<option value="">${k==="model"?t("Install a model first","Zuerst ein Modell installieren"):"—"}</option>`)+options;
            if(models.some(m=>m.id===prev)) el.value=prev;
          }
          q("models").innerHTML=models.map(m=>`<div class="is-row"><span>${esc(m.repo+" / "+m.file)} · ${bytes(m.size)}</span><button class="btn sm ghost" data-remove="${m.id}">${t("Remove","Entfernen")}</button></div>`).join("");
        }
        q("go").disabled=job.busy||!models.length;
        q("stop").hidden=!job.busy;
        q("stop").disabled=job.phase==="stopping";
        q("phase").textContent=(labels[job.phase]||job.phase)+(job.busy?" · "+Math.max(0,Math.floor(Date.now()/1000)-job.started)+" s":"")+(job.busy&&job.progress?" · "+job.progress+"%":"");
        if(job.busy&&!job.progress) q("progress").removeAttribute("value"); else q("progress").value=job.progress;
        const log=q("log"),follow=log.scrollHeight-log.scrollTop-log.clientHeight<30;
        log.textContent=job.events.map(([at,key,pct])=>new Date(at*1000).toLocaleTimeString(UI_LOCALE)+"  "+(labels[key]||key)+(pct?" · "+pct+"%":"")).join("\n");
        if(follow)log.scrollTop=log.scrollHeight;
        if(!images.includes(selected)||view.latest!==images[0]) show(images[0]);
        view.latest=images[0];
        setHTML(q("gallery"),images.map(id=>`<button data-image="${id}" aria-label="Seed ${id.split("-")[1]}"><img loading="lazy" src="/api/studio/${id}" alt=""></button>`).join(""));
      } catch(e){q("phase").textContent=labels[e.message]||e.message;q("go").disabled=true;}
      finally{refreshing=false;}
    };
    async function change(body){
      if(pending)return;
      pending=true;
      try{await post(body);await view.refreshStudio();}catch(e){report(e);}finally{pending=false;}
    }
    q("stop").onclick=()=>change({action:"cancel"});
    q("create").onsubmit=e=>{
      e.preventDefault();
      const parts={[q("type").value]:q("model").value};
      for(const role of roles) if(q(role).value) parts[role]=q(role).value;
      const body={action:"generate",parts};
      for(const k of ["width","height","steps","cfg","seed"]) body[k]=Number(q(k).value);
      for(const k of ["prompt","negative","sampler"]) body[k]=q(k).value;
      if(!body.prompt.trim()){q("prompt").focus();return;}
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
        (list.files.map((f,i)=>`<div class="is-row"><span>${esc(f.file)} · ${bytes(f.size)}</span><button class="btn sm" data-install="${i}" ${f.size>8*1024**3?"disabled":""}>${f.size>8*1024**3?"> 8 GiB":t("Install","Installieren")}</button></div>`).join("")||t("No verifiable GGUF or Safetensors files.","Keine verifizierbaren GGUF- oder Safetensors-Dateien."));
      }catch(e){if(request===seq)el.textContent=labels[e.message]||e.message;}
    }
    q("find").onsubmit=e=>{e.preventDefault();search(q("query").value.trim());};
    q("example").onclick=()=>search(q("query").value="stabilityai/sd-turbo");
    view.addEventListener("click",async e=>{
      const btn=e.target.closest("button");if(!btn)return;
      const d=btn.dataset;
      if(d.image){show(d.image);q("preview").scrollIntoView({block:"nearest"});}
      if(d.repo)search(q("query").value=d.repo);
      if(d.install!==undefined){
        const {repo,revision,files}=list,f=files[+d.install];
        if(await modal({title:t("Install model file?","Modelldatei installieren?"),text:repo+" / "+f.file+" · "+bytes(f.size),ok:t("Install","Installieren")})){
          q("library").open=false;
          change({action:"install",repo,revision,file:f.file});
        }
      }
      if((d.erase||d.remove)&&await modal({title:t("Delete permanently?","Endgültig löschen?"),text:d.erase?"PNG":t("Local model file","Lokale Modelldatei"),ok:t("Delete","Löschen"),danger:true}))
        change({action:d.erase?"erase":"remove",id:d.erase||d.remove});
    });
  }
  every(2000,view.refreshStudio);
}
