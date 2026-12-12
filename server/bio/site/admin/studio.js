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
      <div class="panel-head"><div><h1>${t("Image Studio","Bildstudio")}</h1>
      <p class="sub">${t("Local generation · 2 CPU cores · 8 GiB limit","Lokale Bilderzeugung · 2 CPU-Kerne · 8 GiB Limit")}</p></div>
      <span class="pill" id="is-free"></span></div>
      <details class="card is-guide"><summary>${t("Quick start & model guide","Schnellstart & Modellanleitung")}</summary>
      <ol>
      <li>${t("Search by keyword or open owner/model. Check the model card and license. Use trusted sources only.","Suche nach Stichwort oder öffne Anbieter/Modell. Prüfe Modellkarte und Lizenz. Verwende nur vertrauenswürdige Quellen.")}</li>
      <li>${t("Example: open stabilityai/sd-turbo and install sd_turbo.safetensors. Choose Full model, 512 × 512, 2 steps, CFG 1, euler_a.","Beispiel: Öffne stabilityai/sd-turbo und installiere sd_turbo.safetensors. Wähle Komplettmodell, 512 × 512, 2 Schritte, CFG 1, euler_a.")}</li>
      <li>${t("Install a LoRA, select it below and open the suggested base. Install a matching checkpoint and set the strength. Use Identify for older downloads.","Installiere eine LoRA, wähle sie unten und öffne die vorgeschlagene Basis. Installiere ein passendes Modell und stelle die Stärke ein. Für ältere Dateien nutze Erkennen.")}</li>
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
      ${field("model",t("Base model","Basismodell"),"")}
      ${field("lora","LoRA","")}
      ${num("strength",t("LoRA strength","LoRA-Stärke"),0.01,2,0.8,0.01)}
      <div id="is-base" aria-live="polite"></div>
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
    let localFiles=[], wanted="", autoBase="", jobActive=false, checking=0;
    const labelKind=k=>({lora:"LoRA",vae:"VAE",encoder:"Encoder",tokenizer:"Tokenizer",diffusion:t("Diffusion only","Diffusionsmodell"),other:t("Component / shard","Komponente / Teil")})[k]||t("Model file","Modelldatei");
    const options=files=>files.map(m=>`<option value="${esc(m.id)}">${esc(m.repo+" / "+m.file)}</option>`).join("");
    const current=id=>localFiles.find(x=>x.id===id);
    const bases=m=>m?.bases||[];
    const moss=m=>bases(m).find(x=>/\/moss-image-sft-gguf$/i.test(x));
    const selectedAdapter=()=>current(q("lora").value);
    const auxiliary=["vae","encoder","tokenizer","other"];
    function configureParts(){
      const main=current(q("model").value);
      if(!main)return;
      q("type").value=main.kind==="diffusion"?"diffusion-model":"model";
      for(const role of roles) q(role).value="";
      if(/\/moss-image-sft-gguf$/i.test(main.repo)){
        q("sampler").value="euler";
        q("steps").value=30;
        q("cfg").value=3;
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
      q("strength").disabled=!adapter;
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
      for(const k of ["model","lora",...roles]){
        const el=q(k),prev=el.value;
        const items=k==="model"?usable:k==="lora"?adapters:k==="tokenizer"?models.filter(m=>m.kind==="tokenizer"):models.filter(m=>!["tokenizer","lora","other"].includes(m.kind));
        el.innerHTML=(k==="model"&&items.length?"":`<option value="">${k==="model"?t("Install a base model","Basismodell installieren"):"—"}</option>`)+options(items);
        if(items.some(m=>m.id===prev))el.value=prev;
      }
      if(oldBase!==q("model").value)configureParts();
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
      q("models").innerHTML=models.map(m=>`<div class="is-row"><span>${esc(m.repo+" / "+m.file)} · ${bytes(m.size)} · ${labelKind(m.kind)}</span>
        ${m.kind==="lora"?`<button type="button" class="btn sm" data-use="${m.id}">${t("Use LoRA","LoRA verwenden")}</button>`:""}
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
      setHTML(q("preview"),id ? `<img src="/api/studio/${id}" alt="PNG"><div class="is-row"><small>Seed ${id.split("-")[1].split(".")[0]}</small><a class="btn sm" href="/api/studio/${id}" download="${id}">PNG ↓</a><button type="button" class="btn sm ghost" data-erase="${id}">${t("Delete","Löschen")}</button></div>` : `<p class="muted">${t("Your image will appear here.","Hier erscheint dein Bild.")}</p>`);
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
          if(autoOpen && !models.length) q("library").open=true;
          autoOpen=false;
          renderFiles(models);
        }
        jobActive=job.busy;
        if(!job.busy&&autoBase){dependencies(true);autoBase="";}
        q("go").disabled=job.busy||!q("model").value;
        q("stop").hidden=!job.busy;
        q("stop").disabled=job.phase==="stopping";
        q("phase").textContent=(job.busy&&job.total?job.part+"/"+job.total+" · ":"")+(labels[job.phase]||job.phase)+(job.busy?" · "+Math.max(0,Math.floor(Date.now()/1000)-job.started)+" s":"")+(job.busy&&job.progress?" · "+job.progress+"%":"");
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
    q("example").onclick=()=>search(q("query").value="stabilityai/sd-turbo");
    view.addEventListener("click",async e=>{
      const btn=e.target.closest("button");if(!btn)return;
      const d=btn.dataset;
      if(d.image){show(d.image);q("preview").scrollIntoView({block:"nearest"});}
      if(d.repo)search(q("query").value=d.repo);
      if(d.use){q("lora").value=d.use;q("library").open=false;await selectAdapter();}
      if(d.inspect){try{await post({action:"inspect",id:d.inspect});wanted=d.inspect;signature=null;await view.refreshStudio();}catch(e){report(e);}}
      if(d.base){q("library").open=true;q("query").value=d.base;search(d.base);q("library").scrollIntoView({block:"start"});}
      if(d.bundle)await packageMoss();
      if(d.match)dependencies(true);
      if(d.install!==undefined){
        const {repo,revision,files}=list,f=files[+d.install];
        if(await modal({title:t("Install model file?","Modelldatei installieren?"),text:repo+" / "+f.file+" · "+bytes(f.size),ok:t("Install","Installieren")})){
          q("library").open=false;
          wanted=f.digest;
          change({action:"install",repo,revision,file:f.file});
        }
      }
      if((d.erase||d.remove)&&await modal({title:t("Delete permanently?","Endgültig löschen?"),text:d.erase?"PNG":t("Local model file","Lokale Modelldatei"),ok:t("Delete","Löschen"),danger:true}))
        change({action:d.erase?"erase":"remove",id:d.erase||d.remove});
    });
  }
  every(2000,view.refreshStudio);
}
