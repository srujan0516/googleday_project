// Apply saved theme immediately and listen for cross-tab changes
(function(){
  try{
    function apply(mode){
      const html = document.documentElement;

      const applyToBody = (fn)=>{
        if(document.body) fn(document.body);
        else document.addEventListener('DOMContentLoaded', ()=> fn(document.body), { once: true });
      };

      if(mode === 'dark'){
        html.classList.add('dark');
        applyToBody(b => b && b.classList.add('dark'));
      } else {
        html.classList.remove('dark');
        applyToBody(b => b && b.classList.remove('dark'));
      }
    }

    // initial apply from localStorage
    const saved = localStorage.getItem('theme') || 'light';
    apply(saved);

    // listen to storage events so other tabs/windows sync theme
    window.addEventListener('storage', e=>{
      if(e.key === 'theme') apply(e.newValue || 'light');
    });
  }catch(e){
    console.warn('theme init failed', e);
  }
})();

