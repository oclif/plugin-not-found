import {runHook} from '@oclif/test'
import {expect} from 'chai'
import sinon from 'sinon'

import utils from '../../src/utils.js'

describe('command_not_found', () => {
  const isTTYval = process.stdin.isTTY

  beforeEach(() => {
    // stub if isTTY isn't undefined, otherwise set it to true (process.stdiin.isTTY is `undefined` in CI so mocha fails to stub it)
    if (process.stdin.isTTY) {
      sinon.stub(process.stdin, 'isTTY').value(true)
    } else {
      process.stdin.isTTY = true
    }
  })

  afterEach(() => {
    sinon.restore()
  })

  after(() => {
    // restore original isTTY value after all tests are done
    process.stdin.isTTY = isTTYval
  })

  it('should run hook with suggested command on yes', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(true)
    sinon.stub(process, 'argv').returns([])

    const {stderr, stdout} = await runHook('command_not_found', {id: 'commans'})
    expect(stderr).to.contain('Warning: commans is not a @oclif/plugin-not-found command.\n')
    expect(stdout).to.match(/commands.+?\n.*?help/v)
  })

  it('should run hook with suggested command on yes with varargs passed', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(true)
    sinon.stub(process, 'argv').returns(['username'])

    const {stderr, stdout} = await runHook('command_not_found', {id: 'commans get'})
    expect(stderr).to.contain('Warning: commans get is not a @oclif/plugin-not-found command.\n')
    expect(stdout).to.match(/commands.+?\n.*?help/v)
  })

  it('should run hook with suggested command and provided args on yes', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(true)
    sinon.stub(process, 'argv').value(['node', 'cli', 'commans', 'foo', '--bar', 'baz'])

    const {error, stderr} = await runHook('command_not_found', {argv: ['foo', '--bar', 'baz'], id: 'commans'})

    expect(stderr).to.contain('Warning: commans is not a @oclif/plugin-not-found command.\n')
    expect(error?.message).to.include('Nonexistent flag: --bar')
  })

  it('should update process.argv for help when the suggested command has a parse error', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(true)
    sinon.stub(process, 'argv').value(['node', 'cli', 'commans'])

    const {error, stderr} = await runHook('command_not_found', {argv: ['foo', '--bar', 'baz'], id: 'commans'})

    expect(stderr).to.contain('Warning: commans is not a @oclif/plugin-not-found command.\n')
    expect(error?.message).to.include('Nonexistent flag: --bar')
    expect(process.argv).to.deep.equal(['node', 'cli', 'commands', 'foo', '--bar', 'baz'])
  })

  it('should leave process.argv untouched when the suggested command fails without requesting help', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(true)
    const originalArgv = ['node', 'cli', 'commans', '--output', 'bogus']
    sinon.stub(process, 'argv').value([...originalArgv])

    const {error} = await runHook('command_not_found', {argv: ['--output', 'bogus'], id: 'commans'})

    expect(error?.message).to.include('Expected --output=bogus to be one of')
    expect(error).to.have.property('showHelp', false)
    expect(process.argv).to.deep.equal(originalArgv)
  })

  it('should run hook with not found error on no', async () => {
    sinon.stub(utils, 'getConfirmation').resolves(false)

    const {error, stderr} = await runHook('command_not_found', {id: 'commans'})
    expect(stderr).to.contain('Warning: commans is not a @oclif/plugin-not-found command.\n')
    expect(error?.message).to.contain('Run @oclif/plugin-not-found help for a list of available commands.')
  })
})
