#!/bin/zsh
# Junta o caderno (../notes) com a biblioteca e os modelos da IA: o app sai completo, sem buscar nada na internet.
set -e; cd "$(dirname "$0")"; M=${SCOPO_MODELOS:-$HOME/FelyxApp/scopo}
rm -rf web; mkdir web; cp -R ../notes/{index.html,estilo.css,icone.png,js,fontes,vendor} web/; cp "$M/transformers.min.js" web/vendor/; cp -R "$M/modelos" web/modelos
# os aplicativos chamam o domínio da Vinci; o endereço antigo continua valendo só para as versões antigas
perl -pi -e 's#https://scopo-login\.leandropor\.workers\.dev#https://www.vinciautomacao.com/scopo/api#' web/index.html; grep -q 'vinciautomacao.com/scopo/api' web/index.html
[ -d android ] && { rm -rf android/app/src/main/assets; mkdir -p android/app/src/main/assets; cp -R web/. android/app/src/main/assets/; }; du -sh web
