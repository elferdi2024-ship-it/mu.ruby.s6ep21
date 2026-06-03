const { Marked } = require('marked');

const customMarked = new Marked({
  gfm: true,
  breaks: true,
});

customMarked.use({
  renderer: {
    heading({ text, depth }) {
      console.log('Heading text:', JSON.stringify(text));
      return `<h${depth}>${text}</h${depth}>`;
    }
  }
});

async function run() {
  const md = '## ![](/images/efd56a351d87a95da60342b2d171a75d.png) Pumpkin of Luck Collection!';
  
  const testInstance = new Marked();
  testInstance.use({
    renderer: {
      heading({ text, depth, tokens }) {
        const compiled = this.parser.parseInline(tokens);
        console.log('Compiled heading text:', JSON.stringify(compiled));
        return `<h${depth}>${compiled}</h${depth}>`;
      }
    }
  });

  const html = await testInstance.parse(md);
  console.log('testInstance HTML result:', html);
}
run();
